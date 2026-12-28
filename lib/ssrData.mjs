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
const snapshotCache = new Map();
const snapshotInFlight = new Map();
const guideDatasetCache = new Map();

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
  if (snapshotCache.has(filename)) {
    return snapshotCache.get(filename);
  }
  if (snapshotInFlight.has(filename)) {
    return snapshotInFlight.get(filename);
  }

  const promise = (async () => {
    try {
      const raw = await readFile(resolve(FALLBACK_DIR, filename), 'utf8');
      const parsed = JSON.parse(raw);
      const features = Array.isArray(parsed?.features) ? parsed.features : [];
      snapshotCache.set(filename, features);
      return features;
    } catch {
      return [];
    } finally {
      snapshotInFlight.delete(filename);
    }
  })();

  snapshotInFlight.set(filename, promise);
  return promise;
}

const NCN_DESCRIPTIONS = {
  'NCN 7': 'Ayrshire & Paisley ↔ Glasgow ↔ Loch Lomond & Inverness',
  'NCN 74': 'Glasgow ↔ Lanarkshire & Carlisle corridor',
  'NCN 75': 'Gourock & Clyde Waterfront ↔ Glasgow ↔ Edinburgh',
  'NCN 754': 'Forth & Clyde Canal Towpath (Bowling ↔ Glasgow ↔ Falkirk)',
  'NCN 756': 'East Kilbride & South Lanarkshire ↔ Rutherglen / Glasgow',
};

const GLASGOW_AREA_ANCHORS = [
  { name: 'City Centre', coords: [-4.2518, 55.8611] },
  { name: 'Merchant City', coords: [-4.2445, 55.8582] },
  { name: 'Finnieston', coords: [-4.2865, 55.8645] },
  { name: 'Kelvingrove', coords: [-4.286, 55.869] },
  { name: 'Partick', coords: [-4.3075, 55.8705] },
  { name: 'Hyndland', coords: [-4.312, 55.8825] },
  { name: 'Maryhill', coords: [-4.285, 55.888] },
  { name: 'Gorbals', coords: [-4.252, 55.8475] },
  { name: 'Govanhill / Queen\'s Park', coords: [-4.264, 55.833] },
  { name: 'Shawlands', coords: [-4.282, 55.828] },
  { name: 'Govan', coords: [-4.314, 55.863] },
  { name: 'Dennistoun', coords: [-4.219, 55.859] },
  { name: 'Bridgeton', coords: [-4.222, 55.85] },
  { name: 'Scotstoun', coords: [-4.345, 55.877] },
  { name: 'Knightswood', coords: [-4.365, 55.881] },
  { name: 'Cathcart / Muirend', coords: [-4.267, 55.814] },
  { name: 'Clarkston', coords: [-4.273, 55.792] },
  { name: 'Rutherglen', coords: [-4.22, 55.827] },
  { name: 'Easterhouse', coords: [-4.127, 55.868] },
  { name: 'Barrhead', coords: [-4.388, 55.801] },
  { name: 'Bearsden', coords: [-4.331, 55.92] },
  { name: 'Milngavie', coords: [-4.32, 55.942] },
  { name: 'Kirkintilloch', coords: [-4.155, 55.938] },
  { name: 'Clydebank', coords: [-4.405, 55.899] },
  { name: 'Paisley', coords: [-4.423, 55.845] },
  { name: 'Hamilton', coords: [-4.045, 55.777] },
  { name: 'Braehead / Shieldhall', coords: [-4.354, 55.869] },
];

const REPAIR_STAND_HARDWARE_BRANDS = new Set(['benito', 'dero', 'cyclehoop', 'ibombo', 'sariz']);

function cleanStationLabel(rawName, isSubway) {
  const base = String(rawName ?? '')
    .replace(/\s+/g, ' ')
    .replace(/(\s+(Station|Subway))+$/i, '')
    .trim();
  if (!base) return null;
  return isSubway ? `${base} Subway` : `${base} Station`;
}

function findNearestAreaLabel(coords) {
  if (!coords) return 'Greater Glasgow';
  let bestArea = null;
  for (const area of GLASGOW_AREA_ANCHORS) {
    const d = haversineMeters(coords, area.coords);
    if (!bestArea || d < bestArea.d) {
      bestArea = { name: area.name, d };
    }
  }
  return bestArea && bestArea.d <= 6000 ? bestArea.name : 'Greater Glasgow';
}

function findNearestLocationLabel(coords, stationPool) {
  if (!coords) return 'Greater Glasgow';

  let bestStation = null;
  for (const st of stationPool) {
    const d = haversineMeters(coords, st.coords);
    if (!bestStation || d < bestStation.d) {
      bestStation = { name: st.name, d };
    }
  }
  if (bestStation && bestStation.d <= 600) {
    return `Near ${bestStation.name}`;
  }

  let bestArea = null;
  for (const area of GLASGOW_AREA_ANCHORS) {
    const d = haversineMeters(coords, area.coords);
    if (!bestArea || d < bestArea.d) {
      bestArea = { name: area.name, d };
    }
  }
  if (bestArea && bestArea.d <= 3500) {
    return bestArea.name;
  }
  if (bestStation && bestStation.d <= 2500) {
    return `Near ${bestStation.name}`;
  }
  return bestArea ? bestArea.name : 'Greater Glasgow';
}

function cleanHangarAddress(raw) {
  if (!raw) return null;
  return String(raw)
    .replace(/^Bike Hangar\s*-\s*/i, '')
    .replace(/\bWelington\b/gi, 'Wellington')
    .replace(/^Opp\s+/i, 'Opposite ')
    .replace(/^Jct\s+/i, '')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\.\s+(G\d{1,2}\s*\d[A-Z]{2})\b/gi, ', $1')
    .replace(/([a-z0-9])(G\d{1,2}\s*\d[A-Z]{2})\b/g, '$1, $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanShopName(raw) {
  return String(raw ?? 'Bicycle Shop')
    .replace(/î+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatOsmOpeningHours(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^24\/7$/i.test(s)) return '24/7';
  const dayMap = {
    Mo: 'Mon',
    Tu: 'Tue',
    We: 'Wed',
    Th: 'Thu',
    Fr: 'Fri',
    Sa: 'Sat',
    Su: 'Sun',
  };
  return s
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (m) => dayMap[m] ?? m)
    .replace(/\boff\b/gi, 'closed')
    .replace(/;/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanMuralDescription(raw) {
  if (!raw) return null;
  let s = String(raw).trim();
  if (!s) return null;
  // Repair spaced-out PDF all-caps quote in Mural #13
  s = s.replace(
    /C A N [\u2019'] T B E L I E V E[\s\S]*?B R I C K WA L L ! [\u201D"]/i,
    '"I can\'t believe I painted a wall to look like a brick wall just because I wanted a brick wall!"',
  );
  return s
    .replace(/(\d+)-\s+([a-z])/gi, '$1-$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function findNearestStreetName(coords, streets) {
  if (!coords || !Array.isArray(streets) || streets.length === 0) return null;
  const [lng, lat] = coords;
  let bestName = null;
  let bestDist = 120; // metres

  for (const f of streets) {
    const rawName = f.properties?.name;
    if (!rawName) continue;
    const geom = f.geometry;
    if (!geom?.coordinates) continue;
    const lines =
      geom.type === 'MultiLineString'
        ? geom.coordinates
        : geom.type === 'LineString'
          ? [geom.coordinates]
          : [];

    for (const line of lines) {
      for (const pt of line) {
        if (!Array.isArray(pt) || pt.length < 2) continue;
        if (Math.abs(pt[1] - lat) > 0.0015 || Math.abs(pt[0] - lng) > 0.003) continue;
        const d = haversineMeters(coords, pt);
        if (d < bestDist) {
          bestDist = d;
          bestName = String(rawName)
            .replace(/\s+\d+$/, '')
            .replace(/\s+/g, ' ')
            .trim();
        }
      }
    }
  }

  return bestName;
}

function buildDataset(raw) {
  // 0. Cycle Networks comparison (first 4 layers in Routes & Network)
  const gccRoutesCount = raw.gccCycleRoutes.length;
  const ncnSegmentCount = raw.sustransNcn.length;
  const corePathsCount = raw.corePaths.length;

  // 1. Named City Ways
  const cityWays = raw.cityWays
    .map((f) => {
      const p = f.properties ?? {};
      const id = String(p.id ?? f.id);
      const coords = extractAnchor(f.geometry);
      return {
        id,
        name: String(p.name ?? 'Local Cycle Route'),
        routeRef: p.routeRef ? String(p.routeRef) : null,
        operator: p.operator ? String(p.operator) : null,
        surface: p.surface ? String(p.surface) : null,
        coordinates: coords,
        mapHref: `/?layers=city-ways&id=${encodeURIComponent(id)}`,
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
      mapHref: `/?layers=sustrans-ncn&route=${encodeURIComponent(r.name.toLowerCase().replace(/\s+/g, '-'))}`,
    }))
    .sort((a, b) => b.totalLengthMeters - a.totalLengthMeters);

function extendBounds(geometry, bounds) {
  if (!geometry?.coordinates) return;
  const visit = (coord) => {
    if (!Array.isArray(coord) || coord.length < 2) return;
    const [lng, lat] = coord;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    if (lng < bounds.minLng) bounds.minLng = lng;
    if (lng > bounds.maxLng) bounds.maxLng = lng;
    if (lat < bounds.minLat) bounds.minLat = lat;
    if (lat > bounds.maxLat) bounds.maxLat = lat;
  };
  if (geometry.type === 'Point') {
    visit(geometry.coordinates);
  } else if (geometry.type === 'LineString') {
    for (const c of geometry.coordinates) visit(c);
  } else if (geometry.type === 'MultiLineString') {
    for (const line of geometry.coordinates) {
      for (const c of line) visit(c);
    }
  }
}

function buildCorridorMapHref(bounds, featureId, segmentCount) {
  if (segmentCount <= 1 || !Number.isFinite(bounds.minLng)) {
    return `/?layers=gritted-cycleways,gcc-cycle-routes&id=${encodeURIComponent(featureId)}`;
  }
  const lat = ((bounds.minLat + bounds.maxLat) / 2).toFixed(4);
  const lng = ((bounds.minLng + bounds.maxLng) / 2).toFixed(4);
  const span = Math.max(bounds.maxLat - bounds.minLat, (bounds.maxLng - bounds.minLng) * 0.56);
  let z = 15;
  if (span > 0.06) z = 12;
  else if (span > 0.03) z = 13;
  else if (span > 0.014) z = 14;
  else if (span > 0.006) z = 14.5;
  return `/?layers=gritted-cycleways,gcc-cycle-routes&lat=${lat}&lng=${lng}&z=${z}`;
}

function normalizeGrittedCorridorName(rawName) {
  const cleaned = String(rawName ?? '')
    .split(/\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part, idx, arr) => arr.indexOf(part) === idx)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    !cleaned ||
    /^multihog$/i.test(cleaned) ||
    /^priority gritted cycleway$/i.test(cleaned) ||
    /^gritted cycleway(\s+\d+)?$/i.test(cleaned)
  ) {
    return { name: null, isUnnamed: true };
  }

  if (/^Victoria Rd-Pollokshaws Rd-(EAST|WEST)$/i.test(cleaned)) {
    return { name: 'South City Way (Victoria Rd & Pollokshaws Rd)', isUnnamed: false };
  }
  if (/^Waterloo St(?:reet)?(\s+and\s+Bridge)?$/i.test(cleaned)) {
    return { name: 'Waterloo Street & Bridge', isUnnamed: false };
  }
  if (/^Elderslie St-Berkeley St$/i.test(cleaned)) {
    return { name: 'Elderslie Street & Berkeley Street', isUnnamed: false };
  }
  if (/^St Andrews St-James Morrison St-London Rd$/i.test(cleaned)) {
    return { name: 'St Andrews St, James Morrison St & London Rd', isUnnamed: false };
  }
  if (/^SCSP$/i.test(cleaned)) {
    return { name: 'Glasgow Green to Dalmarnock Link (SCSP)', isUnnamed: false };
  }
  if (/^A804$/i.test(cleaned)) {
    return { name: 'Anderston / Kingston Bridge Link (A804)', isUnnamed: false };
  }
  if (/^Link\s*-\s*/i.test(cleaned)) {
    return { name: cleaned.replace(/^Link\s*-\s*/i, '').trim(), isUnnamed: false };
  }

  return { name: cleaned, isUnnamed: false };
}

function formatGrittedTreatment(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return 'Winter de-icing';
  if (/^seg\s*-\s*deicing$/i.test(s)) return 'Segregated cycleway de-icing';
  if (/^ncn\s+treated$/i.test(s)) return 'National Cycle Network de-icing';
  if (/^deicing\s+links$/i.test(s)) return 'Connecting link de-icing';
  return s;
}

function formatGrittedRouteClass(raw) {
  const s = String(raw ?? '').trim();
  if (!s || /^none$/i.test(s)) return 'Priority Cycleway';
  if (/^segrtegated$/i.test(s) || /^segregated$/i.test(s)) return 'Segregated Cycleway';
  if (/^shared-traffic free$/i.test(s)) return 'Traffic-Free Shared Path';
  if (/^shared$/i.test(s) || /^demarcation$/i.test(s)) return 'Shared Path';
  if (/^signed$/i.test(s)) return 'Signed On-Road Link';
  return s;
}

  // 3. Winter Gritted Cycleways grouped by normalized corridor name
  const grittedMap = new Map();
  let unnamedCount = 0;
  let unnamedLengthMeters = 0;

  for (const f of raw.gritted) {
    const p = f.properties ?? {};
    const { name, isUnnamed } = normalizeGrittedCorridorName(p.name);
    const len = Number(p.lengthMeters ?? 0) || 0;

    if (isUnnamed || !name) {
      unnamedCount += 1;
      unnamedLengthMeters += len;
      continue;
    }

    const treatment = formatGrittedTreatment(p.treatment);
    const routeClass = formatGrittedRouteClass(p.routeClass);
    const existing = grittedMap.get(name);
    if (!existing) {
      const bounds = { minLng: Infinity, maxLng: -Infinity, minLat: Infinity, maxLat: -Infinity };
      extendBounds(f.geometry, bounds);
      grittedMap.set(name, {
        id: String(p.id ?? f.id),
        name,
        routeClass,
        treatment,
        totalLengthMeters: len,
        segmentCount: 1,
        bestSegLen: len,
        bounds,
      });
    } else {
      existing.totalLengthMeters += len;
      existing.segmentCount += 1;
      extendBounds(f.geometry, existing.bounds);
      if (len > existing.bestSegLen) {
        existing.bestSegLen = len;
        existing.id = String(p.id ?? f.id);
        existing.routeClass = routeClass;
      }
    }
  }

  const grittedCorridors = Array.from(grittedMap.values())
    .map((c) => ({
      id: c.id,
      name: c.name,
      routeClass: c.routeClass,
      treatment: c.treatment,
      totalLengthMeters: c.totalLengthMeters,
      segmentCount: c.segmentCount,
      mapHref: buildCorridorMapHref(c.bounds, c.id, c.segmentCount),
      mapLinkLabel: 'View on map →',
      isSummaryRow: false,
    }))
    .sort((a, b) => b.totalLengthMeters - a.totalLengthMeters || a.name.localeCompare(b.name));

  if (unnamedCount > 0) {
    grittedCorridors.push({
      id: 'gritted-unnamed-sections',
      name: 'Other segregated cycleways (unnamed in council data)',
      routeClass: `${unnamedCount} shorter sections across Glasgow (City Centre, West End, Southside & North-East)`,
      treatment: 'Segregated cycleway de-icing',
      totalLengthMeters: unnamedLengthMeters,
      segmentCount: unnamedCount,
      mapHref: '/?layers=gritted-cycleways,gcc-cycle-routes&lat=55.8627&lng=-4.2588&z=12.5',
      mapLinkLabel: 'View all on map →',
      isSummaryRow: true,
    });
  }

  // Build station lookup pool for enriching unnamed hangars, repair stands, and shops
  const stationPool = [];
  for (const f of raw.subwayStations) {
    const coords = extractAnchor(f.geometry);
    const label = cleanStationLabel(f.properties?.name, true);
    if (coords && label) stationPool.push({ name: label, coords });
  }
  for (const f of raw.railStations) {
    const coords = extractAnchor(f.geometry);
    const label = cleanStationLabel(f.properties?.name, false);
    if (coords && label) stationPool.push({ name: label, coords });
  }

  // 4. City Centre Bike Hangars (Cyclehoop Trips + deduplicated GCC city-centre hangars)
  const hangarsAndShelters = [];
  for (const f of raw.bikeHangars) {
    const p = f.properties ?? {};
    const id = String(p.id ?? f.id);
    if (!id.startsWith('hangar-od-') && !id.startsWith('hangar-gcc-')) continue;
    const isTrips = id.startsWith('hangar-od-');
    const coords = extractAnchor(f.geometry);
    const ref = p.ref ? String(p.ref).trim() : null;
    const cleanedAddr = cleanHangarAddress(p.address ?? p.junction ?? (isTrips ? p.name : null));
    const locationHint = findNearestLocationLabel(coords, stationPool);

    const name = isTrips
      ? cleanedAddr || String(p.name ?? 'Cyclehoop Trips Hangar')
      : String(p.name ?? 'City Centre Cycle Hangar');
    const subtitle = isTrips
      ? ref
        ? `Ref ${ref} · Cyclehoop / GCC`
        : 'Cyclehoop / GCC'
      : locationHint;

    hangarsAndShelters.push({
      id,
      kind: isTrips ? 'Cyclehoop Trips (Short-Stay)' : 'City Centre Hangar',
      name,
      address: subtitle,
      ref,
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

      const rawName = String(p.name ?? '').trim();
      const rawOperator = p.operator ? String(p.operator).trim() : '';
      const locationLabel = findNearestLocationLabel(coords, stationPool);

      let note = null;
      let isGenericName = !rawName || /^public bike repair stand$/i.test(rawName);
      if (/pound coin/i.test(rawName)) {
        note = 'Returnable £1 coin required';
        isGenericName = true;
      }

      let operator = 'Public';
      if (rawOperator && !REPAIR_STAND_HARDWARE_BRANDS.has(rawOperator.toLowerCase())) {
        operator = /^scotrail$/i.test(rawOperator) ? 'ScotRail' : rawOperator;
      }

      let displayName = rawName;
      if (isGenericName) {
        if (operator !== 'Public' && operator !== 'ScotRail') {
          displayName = `${operator} Repair Stand`;
        } else {
          displayName = `Repair Stand (${locationLabel})`;
        }
      } else if (locationLabel && !displayName.toLowerCase().includes(locationLabel.toLowerCase())) {
        displayName = `${displayName} (${locationLabel})`;
      }

      const hours = formatOsmOpeningHours(p.openingHours);
      const metaParts = [];
      if (operator !== 'Public' && !displayName.includes(operator)) {
        metaParts.push(operator);
      }
      if (hours) {
        metaParts.push(`Hours: ${hours}`);
      }
      if (note) {
        metaParts.push(note);
      }
      if (metaParts.length === 0) {
        metaParts.push('Public access');
      }

      return {
        id: String(p.id ?? f.id),
        name: displayName,
        operator,
        subtitle: metaParts.join(' · '),
        equipment: features.length > 0 ? features.join(' · ') : 'Repair stand',
        openingHours: hours,
        coordinates: coords,
        distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
      };
    })
    .sort((a, b) => a.distanceFromCentre - b.distanceFromCentre);

  const bikeShops = raw.bikeShops
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      const rawAddress = p.address ? String(p.address).trim() : null;
      const locationFallback = findNearestLocationLabel(coords, stationPool);
      const isPostcodeOnly = rawAddress ? /^G\d{1,2}\s*\d[A-Z]{2}$/i.test(rawAddress) : false;
      const address = !rawAddress
        ? locationFallback
        : isPostcodeOnly
          ? `${locationFallback}, ${rawAddress}`
          : rawAddress;

      return {
        id: String(p.id ?? f.id),
        name: cleanShopName(p.name),
        area: findNearestAreaLabel(coords),
        address,
        phone: p.phone ? String(p.phone) : null,
        website: p.website ? String(p.website) : null,
        openingHours: formatOsmOpeningHours(p.openingHours),
        offersRepair: p.offersRepair === 'Yes',
        hasPump: p.hasPump === 'Yes',
        coordinates: coords,
        distanceFromCentre: coords ? haversineMeters(GEORGE_SQUARE_COORDS, coords) : Infinity,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.area.localeCompare(b.area));

  // 7. Glasgow Mural Trail
  const murals = raw.muralTrail
    .map((f) => {
      const p = f.properties ?? {};
      const coords = extractAnchor(f.geometry);
      const num = Number(p.muralNumber ?? 0) || 0;
      const street = (p.address ? String(p.address).trim() : null) || findNearestStreetName(coords, raw.streets20mph);
      return {
        id: String(p.id ?? f.id),
        muralNumber: num,
        name: String(p.name ?? `Mural #${num}`),
        street: street ?? 'City Centre',
        description: cleanMuralDescription(p.description),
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

const SNAPSHOT_KEY_TO_FILE = {
  gccCycleRoutes: 'gcc-cycle-routes.geojson',
  corePaths: 'core-paths.geojson',
  cityWays: 'city-ways.geojson',
  sustransNcn: 'sustrans-ncn.geojson',
  gritted: 'gritted-cycleways.geojson',
  bikeHangars: 'bike-hangars.geojson',
  railStations: 'rail-stations.geojson',
  subwayStations: 'subway-stations.geojson',
  repairStations: 'repair-stations.geojson',
  bikeShops: 'bike-shops.geojson',
  muralTrail: 'mural-trail.geojson',
  streets20mph: 'streets-20mph.geojson',
};

const DATA_KIND_SNAPSHOT_KEYS = {
  'cycle-networks': ['gccCycleRoutes', 'sustransNcn', 'cityWays', 'corePaths'],
  'city-ways': ['cityWays'],
  'sustrans-ncn': ['sustransNcn'],
  'gritted-cycleways': ['gritted'],
  'bike-hangars': ['bikeHangars'],
  'rail-subway': ['railStations', 'subwayStations'],
  'repair-stands': ['repairStations', 'railStations', 'subwayStations'],
  'bike-shops': ['bikeShops'],
  'mural-trail': ['muralTrail', 'streets20mph'],
  destination: ['bikeHangars', 'railStations', 'subwayStations', 'repairStations', 'bikeShops'],
};

async function loadPartialDatasetForKeys(keys) {
  const keySet = new Set(keys);
  const raw = {};
  await Promise.all(
    Object.entries(SNAPSHOT_KEY_TO_FILE).map(async ([key, filename]) => {
      raw[key] = keySet.has(key) ? await readSnapshot(filename) : [];
    }),
  );
  return buildDataset(raw);
}

/**
 * Lazily loads only the snapshot file(s) required for a single guide page,
 * avoiding parsing all 3+ MB of snapshots on serverless cold starts.
 */
export async function loadGuideListings(guide) {
  if (guide.hideTable) {
    return {
      listings: { kind: guide.dataKind, items: [] },
      fetchedAt: new Date().toISOString(),
    };
  }

  if (cachedDataset) {
    return {
      listings: getGuideListings(guide, cachedDataset),
      fetchedAt: cachedDataset.fetchedAt,
    };
  }

  const kind = guide.dataKind;
  let partialDataset = guideDatasetCache.get(kind);
  if (!partialDataset) {
    const keys = DATA_KIND_SNAPSHOT_KEYS[kind] ?? [];
    partialDataset = await loadPartialDatasetForKeys(keys);
    guideDatasetCache.set(kind, partialDataset);
  }

  return {
    listings: getGuideListings(guide, partialDataset),
    fetchedAt: partialDataset.fetchedAt,
  };
}

export async function loadSsrDataset() {
  if (cachedDataset) return cachedDataset;
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    try {
      cachedDataset = await loadPartialDatasetForKeys(Object.keys(SNAPSHOT_KEY_TO_FILE));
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
