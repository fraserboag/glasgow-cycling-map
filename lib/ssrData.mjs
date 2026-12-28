/**
 * Server-side data loader & listing builder for SSR cycling guide pages.
 *
 * Reads bundled normalized GeoJSON snapshots from `public/data/fallback/`
 * (refreshed weekly by `.github/workflows/update-snapshots.yml`) and caches
 * the parsed dataset in memory for fast, reliable, zero-rate-limit SSR.
 *
 * Every listing item preserves the exact feature `id` used by the interactive
 * map so deep links (`/?id=...`) always select the matching feature.
 */

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FALLBACK_DIR = resolve(__dirname, '..', 'public', 'data', 'fallback');
const EARTH_RADIUS_M = 6_371_000;
const GEORGE_SQUARE_COORDS = [-4.25, 55.8611];

let cachedDataset = null;
let inFlightPromise = null;

function extractAnchor(geometry) {
  if (!geometry) return null;
  const { type, coordinates } = geometry;
  if (!coordinates) return null;

  if (type === 'Point' && Array.isArray(coordinates) && coordinates.length >= 2) {
    return [coordinates[0], coordinates[1]];
  }
  if (type === 'LineString' && coordinates.length > 0) {
    const mid = coordinates[Math.floor(coordinates.length / 2)];
    return Array.isArray(mid) && mid.length >= 2 ? [mid[0], mid[1]] : null;
  }
  if (type === 'MultiLineString' && coordinates.length > 0) {
    const longest = coordinates.reduce(
      (best, line) => (line.length > best.length ? line : best),
      coordinates[0],
    );
    if (!longest?.length) return null;
    const mid = longest[Math.floor(longest.length / 2)];
    return Array.isArray(mid) && mid.length >= 2 ? [mid[0], mid[1]] : null;
  }
  if (type === 'Polygon' && coordinates[0]?.length) {
    const ring = coordinates[0];
    const sum = ring.reduce((acc, pt) => [acc[0] + pt[0], acc[1] + pt[1]], [0, 0]);
    return [sum[0] / ring.length, sum[1] / ring.length];
  }
  if (type === 'MultiPolygon' && coordinates[0]?.[0]?.length) {
    const ring = coordinates[0][0];
    const sum = ring.reduce((acc, pt) => [acc[0] + pt[0], acc[1] + pt[1]], [0, 0]);
    return [sum[0] / ring.length, sum[1] / ring.length];
  }
  return null;
}

export function haversineMeters(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '';
  if (meters < 1000) {
    return `${Math.round(meters / 10) * 10} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatLengthKm(meters) {
  if (!Number.isFinite(meters) || meters <= 0) return '-';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

async function readSnapshot(filename) {
  try {
    const raw = await readFile(resolve(FALLBACK_DIR, filename), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.features) ? parsed.features : [];
  } catch {
    return [];
  }
}

const NCN_DESCRIPTIONS = {
  'NCN 7': 'Ayrshire & Paisley ↔ Glasgow ↔ Loch Lomond & Inverness',
  'NCN 74': 'Glasgow ↔ Lanarkshire & Carlisle corridor',
  'NCN 75': 'Gourock & Clyde Waterfront ↔ Glasgow ↔ Edinburgh',
  'NCN 754': 'Forth & Clyde Canal Towpath (Bowling ↔ Glasgow ↔ Falkirk)',
  'NCN 756': 'East Kilbride & South Lanarkshire ↔ Rutherglen / Glasgow',
};

function buildDataset(raw) {
  // 0. Cycle Networks comparison (first 4 layers in Routes & Network)
  const gccRoutesCount = raw.gccCycleRoutes.length;
  const ncnSegmentCount = raw.sustransNcn.length;
  const corePathsCount = raw.corePaths.length;

  // 1. Named City Ways
  const cityWays = raw.cityWays
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      return {
        id: String(p.id ?? f.id),
        name: String(p.name ?? 'Local Cycle Route'),
        routeRef: p.routeRef ? String(p.routeRef) : null,
        operator: p.operator ? String(p.operator) : null,
        surface: p.surface ? String(p.surface) : null,
        coordinates: coords,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  // 2. Sustrans NCN aggregated by routeRef
  const ncnMap = new Map();
  for (const f of raw.sustransNcn) {
    const p = f.properties ?? {};
    const ref = p.routeRef ? String(p.routeRef) : null;
    if (!ref || ref === 'NCN 0') continue;
    const len = Number(p.lengthMeters ?? 0) || 0;
    const isTrafficFree = p.tier === 'traffic-free';
    const existing = ncnMap.get(ref);
    if (!existing) {
      ncnMap.set(ref, {
        id: String(p.id ?? f.id),
        name: ref,
        description: NCN_DESCRIPTIONS[ref] ?? 'National Cycle Network route through Greater Glasgow',
        totalLengthMeters: len,
        trafficFreeMeters: isTrafficFree ? len : 0,
        segmentCount: 1,
        bestSegLen: len,
      });
    } else {
      existing.totalLengthMeters += len;
      if (isTrafficFree) existing.trafficFreeMeters += len;
      existing.segmentCount += 1;
      if (len > existing.bestSegLen) {
        existing.bestSegLen = len;
        existing.id = String(p.id ?? f.id);
      }
    }
  }
  const ncnRoutes = Array.from(ncnMap.values())
    .map((r) => ({
      ...r,
      trafficFreePct:
        r.totalLengthMeters > 0
          ? Math.round((r.trafficFreeMeters / r.totalLengthMeters) * 100)
          : 0,
    }))
    .sort((a, b) => b.totalLengthMeters - a.totalLengthMeters);

  // 3. Winter Gritted Cycleways grouped by corridor name
  const grittedMap = new Map();
  for (const f of raw.gritted) {
    const p = f.properties ?? {};
    const name = String(p.name ?? 'Gritted Cycleway').trim();
    const len = Number(p.lengthMeters ?? 0) || 0;
    const existing = grittedMap.get(name);
    if (!existing) {
      grittedMap.set(name, {
        id: String(p.id ?? f.id),
        name,
        routeClass: p.routeClass ? String(p.routeClass) : 'Priority Cycleway',
        treatment: p.treatment ? String(p.treatment) : 'Winter De-icing',
        totalLengthMeters: len,
        segmentCount: 1,
        bestSegLen: len,
      });
    } else {
      existing.totalLengthMeters += len;
      existing.segmentCount += 1;
      if (len > existing.bestSegLen) {
        existing.bestSegLen = len;
        existing.id = String(p.id ?? f.id);
      }
    }
  }
  const grittedCorridors = Array.from(grittedMap.values()).sort(
    (a, b) => b.totalLengthMeters - a.totalLengthMeters || a.name.localeCompare(b.name),
  );

  // 4. City Centre Bike Hangars (Cyclehoop Trips + deduplicated GCC city-centre hangars)
  const hangarsAndShelters = [];
  for (const f of raw.bikeHangars) {
    const p = f.properties ?? {};
    const id = String(p.id ?? f.id);
    if (!id.startsWith('hangar-od-') && !id.startsWith('hangar-gcc-')) continue;
    const isTrips = id.startsWith('hangar-od-');
    const coords = extractAnchor(f.geometry);
    hangarsAndShelters.push({
      id,
      kind: isTrips ? 'Cyclehoop Trips (Short-Stay)' : 'City Centre Hangar',
      name: String(p.name ?? (isTrips ? 'Cyclehoop Trips Hangar' : 'City Centre Cycle Hangar')),
      address: p.address ? String(p.address) : p.junction ? String(p.junction) : 'Glasgow City Centre',
      ref: p.ref ? String(p.ref) : null,
      capacity: p.capacity ? `${p.capacity} bikes` : '6 bikes',
      operator: isTrips ? 'Cyclehoop / GCC' : 'Glasgow City Council',
      coordinates: coords,
      distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
    });
  }
  hangarsAndShelters.sort((a, b) => a.distanceFromCentre - b.distanceFromCentre);

  // 5. Rail & Subway Stations with nearby bike parking
  const stations = [];
  for (const f of raw.subwayStations) {
    const p = f.properties ?? {};
    const coords = extractAnchor(f.geometry);
    stations.push({
      id: String(p.id ?? f.id),
      name: String(p.name ?? 'Subway Station'),
      network: 'SPT Subway',
      code: null,
      nearbyParkingSites: Number(p.nearbyParkingSites ?? 0) || 0,
      nearbyBikeSpaces: Number(p.nearbyBikeSpaces ?? 0) || 0,
      note: 'Folding bikes only on trains',
      coordinates: coords,
      distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
    });
  }
  for (const f of raw.railStations) {
    const p = f.properties ?? {};
    const sites = Number(p.nearbyParkingSites ?? 0) || 0;
    const spaces = Number(p.nearbyBikeSpaces ?? 0) || 0;
    if (sites === 0) continue;
    const coords = extractAnchor(f.geometry);
    stations.push({
      id: String(p.id ?? f.id),
      name: String(p.name ?? 'Railway Station'),
      network: 'ScotRail',
      code: p.stationCode ? String(p.stationCode) : null,
      nearbyParkingSites: sites,
      nearbyBikeSpaces: spaces,
      note: p.coveredParkingNearby === 'Yes' ? 'Covered racks nearby' : 'Public racks within 150m',
      coordinates: coords,
      distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
    });
  }

  // 6. Repair Stands & Bike Shops
  const repairStands = raw.repairStations
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      const features = [];
      if (p.hasPump === 'Yes') features.push('Pump');
      if (p.hasTools === 'Yes') features.push('Tools');
      if (p.hasStand === 'Yes') features.push('Workstand');
      return {
        id: String(p.id ?? f.id),
        name: String(p.name ?? 'Public Bike Repair Stand'),
        operator: p.operator ? String(p.operator) : p.brand ? String(p.brand) : 'Public',
        equipment: features.length > 0 ? features.join(' · ') : 'Repair stand',
        openingHours: p.openingHours ? String(p.openingHours) : null,
        coordinates: coords,
        distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
      };
    })
    .sort((a, b) => a.distanceFromCentre - b.distanceFromCentre);

  const bikeShops = raw.bikeShops
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      return {
        id: String(p.id ?? f.id),
        name: String(p.name ?? 'Bicycle Shop'),
        address: p.address ? String(p.address) : null,
        phone: p.phone ? String(p.phone) : null,
        website: p.website ? String(p.website) : null,
        openingHours: p.openingHours ? String(p.openingHours) : null,
        offersRepair: p.offersRepair === 'Yes',
        hasPump: p.hasPump === 'Yes',
        coordinates: coords,
        distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
      };
    })
    .sort((a, b) => a.distanceFromCentre - b.distanceFromCentre);

  // 7. Glasgow Mural Trail
  const murals = raw.muralTrail
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      const num = Number(p.muralNumber ?? 0) || 0;
      return {
        id: String(p.id ?? f.id),
        muralNumber: num,
        name: String(p.name ?? `Mural #${num}`),
        description: p.description ? String(p.description) : null,
        coordinates: coords,
      };
    })
    .sort((a, b) => (a.muralNumber || 999) - (b.muralNumber || 999));

  // Combined facility pool for destination guides
  const facilities = [
    ...hangarsAndShelters.map((h) => ({
      id: h.id,
      name: h.name,
      category: h.kind,
      detail: h.capacity,
      subtitle: h.address ?? h.operator,
      coordinates: h.coordinates,
    })),
    ...repairStands.map((r) => ({
      id: r.id,
      name: r.name,
      category: 'Repair Stand',
      detail: r.equipment,
      subtitle: r.openingHours ? `Hours: ${r.openingHours}` : r.operator,
      coordinates: r.coordinates,
    })),
    ...bikeShops.map((s) => ({
      id: s.id,
      name: s.name,
      category: 'Bike Shop',
      detail: s.offersRepair ? 'Sales & Repairs' : 'Bike Shop',
      subtitle: s.address ?? 'Glasgow',
      coordinates: s.coordinates,
    })),
    ...stations.map((st) => ({
      id: st.id,
      name: st.name,
      category: st.network,
      detail:
        st.nearbyBikeSpaces > 0
          ? `~${st.nearbyBikeSpaces} bike spaces`
          : `${st.nearbyParkingSites} rack site(s)`,
      subtitle: st.note,
      coordinates: st.coordinates,
    })),
  ];

  const cycleNetworks = [
    {
      id: 'layer-gcc-cycle-routes',
      layerId: 'gcc-cycle-routes',
      name: 'Official Cycle Routes',
      color: '#0D9488',
      countLabel: `${gccRoutesCount.toLocaleString('en-GB')} mapped segments`,
      source: 'Glasgow City Council Open Data (OGL v3.0)',
      bestFor: 'Checking lane quality & kerb segregation',
      expect:
        'Colour-coded by Cycling by Design tier: segregated tracks, shared paths, painted lanes, and mixed streets.',
      mapHref: '/?layers=gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=13',
    },
    {
      id: 'layer-sustrans-ncn',
      layerId: 'sustrans-ncn',
      name: 'National Cycle Network (NCN)',
      color: '#DC2626',
      countLabel: `${ncnRoutes.length} routes (${ncnSegmentCount.toLocaleString('en-GB')} segments)`,
      source: 'Walk Wheel Cycle Trust / Sustrans Open Data',
      bestFor: 'Long-distance, riverside & canal rides',
      expect:
        'Signposted Clyde, canal, and railway paths; mostly traffic-free tarmac or firm gravel, some unlit outer stretches.',
      mapHref: '/?layers=sustrans-ncn,landmarks&lat=55.8627&lng=-4.2588&z=12.2',
    },
    {
      id: 'layer-city-ways',
      layerId: 'city-ways',
      name: 'Named City Ways & Quietways',
      color: '#7C3AED',
      countLabel: `${cityWays.length.toLocaleString('en-GB')} named routes`,
      source: 'OpenStreetMap LCN (ODbL)',
      bestFor: 'Following named corridors end-to-end',
      expect:
        'Continuous local routes across Greater Glasgow; standard varies from kerb-separated tracks to quiet backstreets.',
      mapHref: '/?layers=city-ways,landmarks&lat=55.8627&lng=-4.2588&z=12.6',
    },
    {
      id: 'layer-core-paths',
      layerId: 'core-paths',
      name: 'Glasgow Core Paths',
      color: '#65A30D',
      countLabel: `${corePathsCount.toLocaleString('en-GB')} public paths`,
      source: 'GlasgowGIS / GCC (OGL v3.0)',
      bestFor: 'Park links, riverbanks & local shortcuts',
      expect:
        'Multi-use paths shared with pedestrians; ranges from wide tarmac avenues to narrow, gated, or gravel tracks.',
      mapHref: '/?layers=core-paths,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
    },
  ];

  return {
    cycleNetworks,
    cityWays,
    ncnRoutes,
    grittedCorridors,
    hangarsAndShelters,
    stations,
    repairStands,
    bikeShops,
    murals,
    facilities,
    fetchedAt: new Date().toISOString(),
  };
}

export async function loadSsrDataset() {
  if (cachedDataset) return cachedDataset;
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    try {
      const [
        gccCycleRoutes,
        corePaths,
        cityWays,
        sustransNcn,
        gritted,
        bikeHangars,
        railStations,
        subwayStations,
        repairStations,
        bikeShops,
        muralTrail,
      ] = await Promise.all([
        readSnapshot('gcc-cycle-routes.geojson'),
        readSnapshot('core-paths.geojson'),
        readSnapshot('city-ways.geojson'),
        readSnapshot('sustrans-ncn.geojson'),
        readSnapshot('gritted-cycleways.geojson'),
        readSnapshot('bike-hangars.geojson'),
        readSnapshot('rail-stations.geojson'),
        readSnapshot('subway-stations.geojson'),
        readSnapshot('repair-stations.geojson'),
        readSnapshot('bike-shops.geojson'),
        readSnapshot('mural-trail.geojson'),
      ]);

      cachedDataset = buildDataset({
        gccCycleRoutes,
        corePaths,
        cityWays,
        sustransNcn,
        gritted,
        bikeHangars,
        railStations,
        subwayStations,
        repairStations,
        bikeShops,
        muralTrail,
      });
      return cachedDataset;
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

/**
 * Computes the listing rows for a specific cycling guide definition.
 */
export function getGuideListings(guide, dataset) {
  switch (guide.dataKind) {
    case 'cycle-networks':
      return {
        kind: 'cycle-networks',
        items: dataset.cycleNetworks,
      };

    case 'city-ways':
      return {
        kind: 'city-ways',
        items: dataset.cityWays,
      };

    case 'sustrans-ncn':
      return {
        kind: 'sustrans-ncn',
        items: dataset.ncnRoutes,
      };

    case 'gritted-cycleways':
      return {
        kind: 'gritted-cycleways',
        items: dataset.grittedCorridors,
      };

    case 'bike-hangars':
      return {
        kind: 'bike-hangars',
        items: dataset.hangarsAndShelters,
      };

    case 'rail-subway': {
      // All 15 Subway stations + top 25 ScotRail stations by mapped spaces/proximity
      const subway = dataset.stations
        .filter((s) => s.network === 'SPT Subway')
        .sort((a, b) => a.name.localeCompare(b.name));
      const rail = dataset.stations
        .filter((s) => s.network === 'ScotRail')
        .sort(
          (a, b) =>
            b.nearbyBikeSpaces - a.nearbyBikeSpaces ||
            b.nearbyParkingSites - a.nearbyParkingSites ||
            a.distanceFromCentre - b.distanceFromCentre,
        )
        .slice(0, 25);
      return {
        kind: 'rail-subway',
        items: [...subway, ...rail],
      };
    }

    case 'repair-stands':
      return {
        kind: 'repair-stands',
        items: dataset.repairStands,
      };

    case 'bike-shops':
      return {
        kind: 'bike-shops',
        items: dataset.bikeShops,
      };

    case 'mural-trail':
      return {
        kind: 'mural-trail',
        items: dataset.murals,
      };

    case 'destination': {
      const dest = guide.destination;
      const items = dataset.facilities
        .filter((item) => Boolean(item.coordinates))
        .map((item) => ({
          ...item,
          distanceMeters: haversineMeters(dest.coordinates, item.coordinates),
        }))
        .filter((item) => item.distanceMeters <= dest.radiusMeters)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, dest.maxResults ?? 14);

      return {
        kind: 'destination',
        items,
      };
    }

    default:
      return { kind: 'destination', items: [] };
  }
}
