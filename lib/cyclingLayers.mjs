/**
 * Shared server-side + snapshot fetcher & normalizer for Glasgow Cycling Map layers.
 *
 * Used by both:
 *  - `api/cycling-layer.ts` (Vercel 24h edge-cached proxy)
 *  - `scripts/update-snapshots.mjs` (weekly bundled fallback snapshot refresher)
 *
 * Every fetcher returns a clean, normalized GeoJSON FeatureCollection in WGS84
 * with rounded coordinates (5 decimals ≈ 1.1m) and human-readable properties.
 */

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FALLBACK_DIR = resolve(__dirname, '..', 'public', 'data', 'fallback');

const USER_AGENT = 'GlasgowCyclingMap/1.0 (+https://glasgowcyclingmap.boag.online)';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const GLASGOW_OVERPASS_BBOX = '55.77,-4.45,55.94,-4.05';

/** Curated 15 SPT Glasgow Subway stations (static, 100% stable WGS84 coordinates). */
const GLASGOW_SUBWAY_STATIONS = [
  { id: 'buchanan-street', name: 'Buchanan Street', lat: 55.8623, lng: -4.2535 },
  { id: 'st-enoch', name: 'St Enoch', lat: 55.8573, lng: -4.2554 },
  { id: 'bridge-street', name: 'Bridge Street', lat: 55.8529, lng: -4.2584 },
  { id: 'west-street', name: 'West Street', lat: 55.8526, lng: -4.2672 },
  { id: 'shields-road', name: 'Shields Road', lat: 55.8505, lng: -4.2747 },
  { id: 'kinning-park', name: 'Kinning Park', lat: 55.8529, lng: -4.2877 },
  { id: 'cessnock', name: 'Cessnock', lat: 55.8519, lng: -4.2943 },
  { id: 'ibrox', name: 'Ibrox', lat: 55.8548, lng: -4.3042 },
  { id: 'govan', name: 'Govan', lat: 55.8626, lng: -4.3106 },
  { id: 'partick', name: 'Partick', lat: 55.8698, lng: -4.3088 },
  { id: 'kelvinhall', name: 'Kelvinhall', lat: 55.8712, lng: -4.2995 },
  { id: 'hillhead', name: 'Hillhead', lat: 55.8755, lng: -4.2932 },
  { id: 'kelvinbridge', name: 'Kelvinbridge', lat: 55.8744, lng: -4.2793 },
  { id: 'st-georges-cross', name: "St George's Cross", lat: 55.8714, lng: -4.2692 },
  { id: 'cowcaddens', name: 'Cowcaddens', lat: 55.8682, lng: -4.2602 },
];

export const STATIC_LAYER_IDS = [
  'gcc-cycle-routes',
  'sustrans-ncn',
  'city-ways',
  'core-paths',
  'gritted-cycleways',
  'streets-20mph',
  'bike-parking',
  'bike-hangars',
  'rail-stations',
  'subway-stations',
  'repair-stations',
  'bike-shops',
  'drinking-water',
  'public-toilets',
  'mural-trail',
];

export const OVERPASS_LAYER_IDS = new Set([
  'city-ways',
  'bike-parking',
  'bike-hangars',
  'rail-stations',
  'subway-stations',
  'repair-stations',
  'bike-shops',
  'drinking-water',
]);

const METERS_PER_DEG_LAT = 111_320;
const METERS_PER_DEG_LNG = METERS_PER_DEG_LAT * Math.cos((55.86 * Math.PI) / 180);
const HEAVY_LINE_SIMPLIFY_TOLERANCE_M = 1.5;

function roundCoord(n) {
  return Math.round(n * 1e5) / 1e5;
}

function roundCoords(coords) {
  if (typeof coords[0] === 'number') {
    return [roundCoord(coords[0]), roundCoord(coords[1])];
  }
  return coords.map(roundCoords);
}

function pointToSegmentDistanceSqMeters(pt, a, b) {
  const px = pt[0] * METERS_PER_DEG_LNG;
  const py = pt[1] * METERS_PER_DEG_LAT;
  const ax = a[0] * METERS_PER_DEG_LNG;
  const ay = a[1] * METERS_PER_DEG_LAT;
  const bx = b[0] * METERS_PER_DEG_LNG;
  const by = b[1] * METERS_PER_DEG_LAT;

  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }

  let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
  if (t < 0) t = 0;
  else if (t > 1) t = 1;

  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

/**
 * Iterative Douglas-Peucker polyline simplifier in metres (equirectangular at Glasgow latitude).
 * Preserves endpoints and removes redundant collinear/micro-step vertices.
 */
export function simplifyLineCoords(coords, toleranceMeters = HEAVY_LINE_SIMPLIFY_TOLERANCE_M) {
  if (!Array.isArray(coords) || coords.length <= 2 || toleranceMeters <= 0) {
    return coords;
  }

  // Deduplicate consecutive identical points first
  const deduped = [coords[0]];
  for (let i = 1; i < coords.length; i++) {
    const prev = deduped[deduped.length - 1];
    const curr = coords[i];
    if (curr[0] !== prev[0] || curr[1] !== prev[1]) {
      deduped.push(curr);
    }
  }
  if (deduped.length <= 2) return deduped;

  const tolSq = toleranceMeters * toleranceMeters;
  const keep = new Uint8Array(deduped.length);
  keep[0] = 1;
  keep[deduped.length - 1] = 1;

  const stack = [[0, deduped.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop();
    let maxDistSq = -1;
    let maxIdx = -1;
    const a = deduped[start];
    const b = deduped[end];

    for (let i = start + 1; i < end; i++) {
      const distSq = pointToSegmentDistanceSqMeters(deduped[i], a, b);
      if (distSq > maxDistSq) {
        maxDistSq = distSq;
        maxIdx = i;
      }
    }

    if (maxDistSq > tolSq && maxIdx !== -1) {
      keep[maxIdx] = 1;
      if (maxIdx - start > 1) stack.push([start, maxIdx]);
      if (end - maxIdx > 1) stack.push([maxIdx, end]);
    }
  }

  const out = [];
  for (let i = 0; i < deduped.length; i++) {
    if (keep[i]) out.push(deduped[i]);
  }
  return out;
}

export function simplifyGeometry(geometry, toleranceMeters = HEAVY_LINE_SIMPLIFY_TOLERANCE_M) {
  if (!geometry || !geometry.coordinates || toleranceMeters <= 0) return geometry;
  if (geometry.type === 'LineString') {
    return {
      type: 'LineString',
      coordinates: simplifyLineCoords(geometry.coordinates, toleranceMeters),
    };
  }
  if (geometry.type === 'MultiLineString') {
    return {
      type: 'MultiLineString',
      coordinates: geometry.coordinates.map((line) => simplifyLineCoords(line, toleranceMeters)),
    };
  }
  return geometry;
}

function roundGeometry(geometry, simplifyToleranceMeters = 0) {
  if (!geometry || !geometry.coordinates) return geometry;
  const rounded = {
    type: geometry.type,
    coordinates: roundCoords(geometry.coordinates),
  };
  return simplifyToleranceMeters > 0
    ? simplifyGeometry(rounded, simplifyToleranceMeters)
    : rounded;
}

function cleanStr(value) {
  if (value === null || value === undefined) return undefined;
  const s = String(value).trim();
  return s.length > 0 ? s : undefined;
}

function cleanNumber(value) {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Fetches all pages of an ArcGIS FeatureServer /query endpoint as GeoJSON.
 * Handles `exceededTransferLimit` pagination automatically.
 */
async function fetchArcGisGeoJson(baseUrl, extraParams = {}) {
  const allFeatures = [];
  let offset = 0;
  const pageSize = 1000;

  for (let page = 0; page < 15; page++) {
    const params = new URLSearchParams({
      where: '1=1',
      outFields: '*',
      outSR: '4326',
      f: 'geojson',
      resultOffset: String(offset),
      resultRecordCount: String(pageSize),
      ...extraParams,
    });

    const queryUrl = `${baseUrl}/query?${params.toString()}`;
    let data;
    let lastErr;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(queryUrl, {
          headers: {
            Accept: 'application/json',
            'User-Agent': USER_AGENT,
          },
          signal: AbortSignal.timeout(25_000),
        });

        if (!res.ok) {
          throw new Error(`ArcGIS HTTP ${res.status} for ${baseUrl}`);
        }

        data = await res.json();
        break;
      } catch (err) {
        lastErr = err;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        }
      }
    }

    if (!data) {
      throw lastErr ?? new Error(`ArcGIS request failed for ${baseUrl}`);
    }

    if (data.error) {
      throw new Error(`ArcGIS error ${data.error.code}: ${data.error.message}`);
    }

    const features = Array.isArray(data.features) ? data.features : [];
    allFeatures.push(...features);

    const exceeded = Boolean(data.exceededTransferLimit || data.properties?.exceededTransferLimit);
    if (!exceeded || features.length < pageSize) {
      break;
    }
    offset += features.length;
  }

  return allFeatures;
}

/**
 * Queries Overpass API with polite User-Agent and automatic fallback mirror.
 */
async function fetchOverpass(query) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const body = new URLSearchParams({ data: query });
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            Accept: 'application/json',
            'User-Agent': USER_AGENT,
          },
          body: body.toString(),
          signal: AbortSignal.timeout(30_000),
        });

        if (!res.ok) {
          throw new Error(`Overpass HTTP ${res.status} from ${endpoint}`);
        }
        return await res.json();
      } catch (err) {
        lastErr = err;
      }
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw lastErr ?? new Error('Overpass request failed');
}

function osmElementPoint(el) {
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  return [roundCoord(lon), roundCoord(lat)];
}

function normalizeGccCycleTier(pubClass, cat1, cat3) {
  const pc = (pubClass || '').toLowerCase();
  if (pc.includes('segregated')) return 'segregated';
  if (pc.includes('shared path') || pc.includes('shared footway')) return 'traffic-free';
  if (pc.includes('mixed traffic')) return 'quietway';
  if (pc.includes('cycle lane')) return 'on-road';

  const c1 = (cat1 || '').toLowerCase();
  const c3 = (cat3 || '').toLowerCase();
  if (c3.includes('segregated')) return 'segregated';
  if (c1.includes('track')) return 'traffic-free';
  if (c1.includes('mixed')) return 'quietway';
  return 'on-road';
}

async function fetchGccCycleRoutes() {
  const raw = await fetchArcGisGeoJson(
    'https://www.mapping.glasgow.gov.uk/arcgis_web/rest/services/OPEN_DATA/Cycling_Routes_Open/FeatureServer/0',
  );

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID ?? f.id ?? idx + 1;
      const pubClass = cleanStr(p.PUB_CLASS) || cleanStr(p.CATEGORY_1) || 'Cycle Route';
      const tier = normalizeGccCycleTier(p.PUB_CLASS, p.CATEGORY_1, p.CATEGORY_3);
      const name = cleanStr(p.ROUTENAMEORLOCATION) || pubClass;

      return {
        type: 'Feature',
        id: `gcc-route-${oid}`,
        geometry: roundGeometry(f.geometry, HEAVY_LINE_SIMPLIFY_TOLERANCE_M),
        properties: stripUndefined({
          id: `gcc-route-${oid}`,
          layerId: 'gcc-cycle-routes',
          name,
          routeClass: pubClass,
          tier,
          routeType: cleanStr(p.CATEGORY_1),
          placement: cleanStr(p.CATEGORY_2_N),
          separation: cleanStr(p.CATEGORY_3),
          direction: cleanStr(p.CATEGORY_5),
          extraInfo: cleanStr(p.EXTRA_INFO_1) || cleanStr(p.EXTRA_INFO),
          localAuthority: cleanStr(p.LOC_AUTHORITY),
          url: cleanStr(p.HYPERLINK),
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

async function fetchSustransNcn() {
  const raw = await fetchArcGisGeoJson(
    'https://services5.arcgis.com/1ZHcUS1lwPTg4ms0/arcgis/rest/services/National_Cycle_Network_Public/FeatureServer/0',
    {
      geometry: '-4.42,55.78,-4.08,55.93',
      geometryType: 'esriGeometryEnvelope',
      inSR: '4326',
      spatialRel: 'esriSpatialRelIntersects',
    },
  );

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const fid = p.FID ?? p.SegmentID ?? f.id ?? idx + 1;
      const routeNo = cleanStr(p.RouteNo);
      const desc = cleanStr(p.Desc_) || '';
      const isTrafficFree = desc.toLowerCase().includes('trafficfree') || desc.toLowerCase().includes('traffic-free');
      const openStatus = cleanStr(p.OpenStatus) || 'Open';

      return {
        type: 'Feature',
        id: `ncn-${fid}`,
        geometry: roundGeometry(f.geometry),
        properties: stripUndefined({
          id: `ncn-${fid}`,
          layerId: 'sustrans-ncn',
          name: routeNo ? `NCN Route ${routeNo}` : 'National Cycle Network',
          routeRef: routeNo ? `NCN ${routeNo}` : undefined,
          tier: isTrafficFree ? 'traffic-free' : 'on-road',
          routeStyle: isTrafficFree ? 'Traffic-Free' : 'On-Road',
          greenway: cleanStr(p.Greenway) === 'Yes' ? 'Yes' : undefined,
          surface: cleanStr(p.Surface),
          quality: cleanStr(p.Quality),
          lighting: cleanStr(p.Lighting),
          openStatus,
          lengthMeters: cleanNumber(p.Shape__Length) ? Math.round(Number(p.Shape__Length)) : undefined,
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

async function fetchCityWays() {
  const query = `[out:json][timeout:30];
relation["type"="route"]["route"="bicycle"]["network"="lcn"](${GLASGOW_OVERPASS_BBOX});
out geom(${GLASGOW_OVERPASS_BBOX});`;

  const data = await fetchOverpass(query);
  const features = [];

  for (const el of data.elements || []) {
    if (el.type !== 'relation' || !Array.isArray(el.members)) continue;
    const t = el.tags || {};
    const lines = [];
    for (const m of el.members) {
      if (m.type === 'way' && Array.isArray(m.geometry)) {
        // `out geom(bbox)` emits `null` for nodes outside the bbox; split into contiguous valid runs.
        let run = [];
        for (const pt of m.geometry) {
          if (pt && typeof pt.lon === 'number' && typeof pt.lat === 'number') {
            run.push([roundCoord(pt.lon), roundCoord(pt.lat)]);
          } else if (run.length >= 2) {
            lines.push(run);
            run = [];
          } else {
            run = [];
          }
        }
        if (run.length >= 2) {
          lines.push(run);
        }
      }
    }
    if (lines.length === 0) continue;

    const id = `cityway-${el.id}`;
    features.push({
      type: 'Feature',
      id,
      geometry: lines.length === 1 ? { type: 'LineString', coordinates: lines[0] } : { type: 'MultiLineString', coordinates: lines },
      properties: stripUndefined({
        id,
        layerId: 'city-ways',
        name: cleanStr(t.name) || cleanStr(t.ref) || `Local Cycle Route ${el.id}`,
        routeRef: cleanStr(t.ref),
        operator: cleanStr(t.operator),
        description: cleanStr(t.description) || cleanStr(t.note),
        surface: cleanStr(t.surface),
      }),
    });
  }

  return { type: 'FeatureCollection', features };
}

async function fetchCorePaths() {
  const raw = await fetchArcGisGeoJson(
    'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/CorePaths23_Review/FeatureServer/13',
  );

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID_12_13 ?? p.OBJECTID ?? f.id ?? idx + 1;
      const ref = cleanStr(p.Core_Path_ID) || cleanStr(p.REF);

      return {
        type: 'Feature',
        id: `corepath-${oid}`,
        geometry: roundGeometry(f.geometry, HEAVY_LINE_SIMPLIFY_TOLERANCE_M),
        properties: stripUndefined({
          id: `corepath-${oid}`,
          layerId: 'core-paths',
          name: ref ? `Core Path ${ref}` : `Glasgow Core Path ${oid}`,
          routeRef: ref,
          pathWidth: cleanStr(p.Path_Width),
          surface: cleanStr(p.If_man_made__what_s_the_paving_),
          lighting: cleanStr(p.Is_there_adequate_lighting__If_),
          gated: cleanStr(p.Is_the_path_gated_),
          wideEnoughForCycles: cleanStr(p.Are_the_paths_wide_enough_for_c),
          lengthMeters: cleanNumber(p.Shape__Length) ? Math.round(Number(p.Shape__Length)) : undefined,
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

async function fetchGrittedCycleways() {
  const raw = await fetchArcGisGeoJson(
    'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Hosted_Gritting_Feature_Services/FeatureServer/4',
  );

  const normalizeTreatment = (val) => {
    const s = cleanStr(val);
    if (!s) return 'Winter de-icing';
    if (/^seg\s*-\s*deicing$/i.test(s)) return 'Segregated cycleway de-icing';
    if (/^ncn\s+treated$/i.test(s)) return 'National Cycle Network de-icing';
    if (/^deicing\s+links$/i.test(s)) return 'Connecting link de-icing';
    return s;
  };

  const normalizeCategory = (val) => {
    const s = cleanStr(val);
    if (!s || /^none$/i.test(s)) return undefined;
    if (/^segrtegated$/i.test(s)) return 'Segregated';
    return s;
  };

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID_1 ?? p.OBJECTID ?? f.id ?? idx + 1;
      const rawName = (cleanStr(p.NAME) || `Gritted Cycleway ${oid}`)
        .split(/\r?\n/)
        .map((part) => part.trim())
        .filter(Boolean)
        .filter((part, i, arr) => arr.indexOf(part) === i)
        .join(' ');
      const stripped = rawName.replace(/^Multihog\s*-\s*/i, '').trim() || rawName;
      const name = /^Multihog$/i.test(stripped) ? 'Priority Gritted Cycleway' : stripped;

      return {
        type: 'Feature',
        id: `gritted-${oid}`,
        geometry: roundGeometry(f.geometry),
        properties: stripUndefined({
          id: `gritted-${oid}`,
          layerId: 'gritted-cycleways',
          name,
          treatment: normalizeTreatment(p.GRIT),
          routeClass: normalizeCategory(p.CATEGORY),
          placement: cleanStr(p.CATEGORY_2),
          lengthMeters: cleanNumber(p.Shape__Length) ? Math.round(Number(p.Shape__Length)) : undefined,
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

async function fetchStreets20mph() {
  const raw = await fetchArcGisGeoJson(
    'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Updated_Proposed_20_mph_Streets/FeatureServer/0',
  );

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID ?? f.id ?? idx + 1;

      return {
        type: 'Feature',
        id: `mph20-${oid}`,
        geometry: roundGeometry(f.geometry, HEAVY_LINE_SIMPLIFY_TOLERANCE_M),
        properties: stripUndefined({
          id: `mph20-${oid}`,
          layerId: 'streets-20mph',
          name: cleanStr(p.Road_Name) || `20mph Street ${oid}`,
          ward: cleanStr(p.NewField),
          speedLimit: '20 mph',
          lengthMeters: cleanNumber(p.Shape__Length) ? Math.round(Number(p.Shape__Length)) : undefined,
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

/** Shared raw OSM bike parking query (reused for parking, hangars, and station enrichment). */
let osmParkingCache = null;
async function getOsmBikeParkingElements() {
  if (osmParkingCache && Date.now() - osmParkingCache.ts < 60_000) {
    return osmParkingCache.elements;
  }
  const query = `[out:json][timeout:25];
nwr["amenity"="bicycle_parking"](${GLASGOW_OVERPASS_BBOX});
out center tags;`;
  const data = await fetchOverpass(query);
  const elements = data.elements || [];
  osmParkingCache = { ts: Date.now(), elements };
  return elements;
}

function humanizeParkingType(raw) {
  const map = {
    stands: 'Sheffield Stands',
    rack: 'Cycle Rack',
    racks: 'Cycle Racks',
    shed: 'Bike Hangar / Shed',
    lockers: 'Bike Lockers',
    wall_loops: 'Wall Loops',
    wall_hoops: 'Wall Hoops',
    'two-tier': 'Two-Tier Racks',
    open_shelter: 'Open Shelter',
    covered_shelter: 'Covered Shelter',
    building: 'Indoor Cycle Hub',
    streetpod: 'Streetpod',
  };
  return map[raw] || (raw ? raw.replace(/_/g, ' ') : 'Cycle Parking');
}

async function fetchBikeParking() {
  const elements = await getOsmBikeParkingElements();
  const features = [];

  for (const el of elements) {
    const t = el.tags || {};
    if (t.bicycle_parking === 'shed' || t.bicycle_parking === 'lockers') continue;
    const coords = osmElementPoint(el);
    if (!coords) continue;

    const id = `rack-${el.type[0]}${el.id}`;
    const parkingType = humanizeParkingType(t.bicycle_parking);
    const name = cleanStr(t.name) || cleanStr(t.description) || parkingType;

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'bike-parking',
        name,
        parkingType,
        capacity: cleanNumber(t.capacity),
        covered: t.covered === 'yes' ? 'Yes' : t.covered === 'no' ? 'No' : undefined,
        access: cleanStr(t.access),
        operator: cleanStr(t.operator),
        fee: cleanStr(t.fee),
      }),
    });
  }

  return { type: 'FeatureCollection', features };
}

function humanizeHangarAccess(rawAccess, operator) {
  const acc = (rawAccess || '').toLowerCase();
  const op = (operator || '').toLowerCase();
  if (acc === 'permit' || acc === 'residents' || op.includes('cyclehoop')) {
    return 'Annual rental / permit (Cyclehoop / Hooplr)';
  }
  if (acc === 'private') return 'Private / residents only';
  if (acc === 'customers') return 'Customers / members';
  if (acc === 'yes' || acc === 'public') return 'Public';
  if (acc === 'permissive') return 'Permissive';
  return cleanStr(rawAccess);
}

async function fetchBikeHangars() {
  const features = [];
  const seenIds = new Set();
  const seenCoords = [];

  // 1. Official Cyclehoop / GCC City Centre Short-Stay "Trips" Bike Hangars (deduplicated by ref/id)
  const onDemand = await fetchArcGisGeoJson(
    'https://services8.arcgis.com/HUIGaGcv5saeGnYc/arcgis/rest/services/Glasgow_on_demand_locations/FeatureServer/0',
  );

  for (const f of onDemand) {
    if (!f.geometry?.coordinates?.length) continue;
    const p = f.properties || {};
    const fid = p.FID ?? f.id;
    const ref = cleanStr(p.Ref);
    const id = `hangar-od-${ref || fid}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const address = cleanStr(p.Address);
    const rawDesc = cleanStr(p.Description);
    const isCargo = Boolean(rawDesc && /cargo/i.test(rawDesc));
    const coords = [roundCoord(f.geometry.coordinates[0]), roundCoord(f.geometry.coordinates[1])];
    seenCoords.push(coords);

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'bike-hangars',
        name: address ? `Bike Hangar - ${address}` : `Cyclehoop Trips Hangar ${ref || fid}`,
        ref,
        address,
        junction: cleanStr(p.Further_info),
        capacity: isCargo ? 2 : 6,
        operator: 'Cyclehoop / Glasgow City Council',
        parkingType: isCargo ? 'Cyclehoop Trips (Short-Stay Cargo)' : 'Cyclehoop Trips (Short-Stay)',
        access: 'Pay-as-you-go (Hooplr / Cyclehoop app)',
        description:
          rawDesc ||
          'Short-stay pay-as-you-go Cyclehoop / Hooplr bike hangar unlocked via smartphone app.',
        url: 'https://www.cyclehoop.rentals/',
      }),
    });
  }

  // 2. OSM mapped residential hangars, sheds & bike lockers (deduplicated within 25m of Trips hangars)
  const elements = await getOsmBikeParkingElements();
  for (const el of elements) {
    const t = el.tags || {};
    if (t.bicycle_parking !== 'shed' && t.bicycle_parking !== 'lockers') continue;
    const coords = osmElementPoint(el);
    if (!coords) continue;

    const isDup = seenCoords.some(([lng, lat]) => haversineMeters(coords[1], coords[0], lat, lng) < 25);
    if (isDup) continue;
    seenCoords.push(coords);

    const id = `hangar-osm-${el.type[0]}${el.id}`;
    const rawOperator = cleanStr(t.operator);
    const isResidentialRental =
      t.bicycle_parking === 'shed' &&
      (t.access === 'permit' ||
        t.access === 'residents' ||
        (rawOperator && /cyclehoop/i.test(rawOperator)));

    const parkingType =
      t.bicycle_parking === 'lockers'
        ? 'Bike Lockers'
        : isResidentialRental
          ? 'Residential Hangar (Annual Rental)'
          : 'Enclosed Bike Hangar / Shed';

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'bike-hangars',
        name: cleanStr(t.name) || parkingType,
        parkingType,
        capacity: cleanNumber(t.capacity),
        access: humanizeHangarAccess(t.access, rawOperator),
        operator: rawOperator || 'OpenStreetMap',
      }),
    });
  }

  // 3. GCC City Centre Cycle Shelters / Hangars (only add locations not already covered within 25m)
  try {
    const gccShelters = await fetchArcGisGeoJson(
      'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/G_CityCentre_CycleShelter/FeatureServer/0',
    );
    for (let idx = 0; idx < gccShelters.length; idx += 1) {
      const f = gccShelters[idx];
      if (!f.geometry?.coordinates?.length) continue;
      const p = f.properties || {};
      const fid = p.FID ?? f.id ?? idx + 1;
      const coords = [roundCoord(f.geometry.coordinates[0]), roundCoord(f.geometry.coordinates[1])];

      const isDup = seenCoords.some(([lng, lat]) => haversineMeters(coords[1], coords[0], lat, lng) < 25);
      if (isDup) continue;
      seenCoords.push(coords);

      const id = `hangar-gcc-${fid}`;
      features.push({
        type: 'Feature',
        id,
        geometry: { type: 'Point', coordinates: coords },
        properties: stripUndefined({
          id,
          layerId: 'bike-hangars',
          name: `City Centre Cycle Hangar #${fid}`,
          parkingType: 'City Centre Hangar (GCC / Cyclehoop)',
          access: 'App-unlocked / check local signage',
          operator: 'Glasgow City Council',
          description:
            'City centre enclosed cycle shelter / hangar recorded by Glasgow City Council (most units are Cyclehoop / Hooplr short-stay hangars).',
          url: 'https://www.cyclehoop.rentals/',
        }),
      });
    }
  } catch {
    // Non-fatal if GCC shelter layer is temporarily unavailable
  }

  return { type: 'FeatureCollection', features };
}

function summarizeNearbyParking(lat, lng, osmParkingElements, radiusMeters = 150) {
  let siteCount = 0;
  let totalCapacity = 0;
  let hasCovered = false;

  for (const el of osmParkingElements) {
    const coords = osmElementPoint(el);
    if (!coords) continue;
    if (haversineMeters(lat, lng, coords[1], coords[0]) <= radiusMeters) {
      siteCount += 1;
      const cap = cleanNumber(el.tags?.capacity);
      if (cap) totalCapacity += cap;
      if (el.tags?.covered === 'yes' || el.tags?.bicycle_parking === 'shed' || el.tags?.bicycle_parking === 'building') {
        hasCovered = true;
      }
    }
  }

  return {
    nearbyParkingSites: siteCount > 0 ? siteCount : undefined,
    nearbyBikeSpaces: totalCapacity > 0 ? totalCapacity : undefined,
    coveredParkingNearby: hasCovered ? 'Yes' : undefined,
  };
}

async function fetchRailStations() {
  const [raw, osmParking] = await Promise.all([
    fetchArcGisGeoJson(
      'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Location_Rail_Stations/FeatureServer/0',
    ),
    getOsmBikeParkingElements().catch(() => []),
  ]);

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID ?? f.id ?? idx + 1;
      const code = cleanStr(p.STATIONCOD)?.toUpperCase();
      const [lng, lat] = f.geometry.coordinates;
      const nearby = summarizeNearbyParking(lat, lng, osmParking, 150);

      return {
        type: 'Feature',
        id: `rail-${code || oid}`,
        geometry: roundGeometry(f.geometry),
        properties: stripUndefined({
          id: `rail-${code || oid}`,
          layerId: 'rail-stations',
          name: cleanStr(p.AREANAME) ? `${cleanStr(p.AREANAME)} Station` : `Railway Station ${oid}`,
          stationCode: code,
          operator: 'ScotRail',
          ...nearby,
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

async function fetchSubwayStations() {
  const osmParking = await getOsmBikeParkingElements().catch(() => []);

  const features = GLASGOW_SUBWAY_STATIONS.map((s) => {
    const nearby = summarizeNearbyParking(s.lat, s.lng, osmParking, 150);
    return {
      type: 'Feature',
      id: `subway-${s.id}`,
      geometry: { type: 'Point', coordinates: [roundCoord(s.lng), roundCoord(s.lat)] },
      properties: stripUndefined({
        id: `subway-${s.id}`,
        layerId: 'subway-stations',
        name: `${s.name} Subway`,
        operator: 'SPT Glasgow Subway',
        bikeCarriageNote: 'Only folding bicycles are permitted on Glasgow Subway trains.',
        ...nearby,
      }),
    };
  });

  return { type: 'FeatureCollection', features };
}

async function fetchRepairStations() {
  const query = `[out:json][timeout:20];
nwr["amenity"="bicycle_repair_station"](${GLASGOW_OVERPASS_BBOX});
out center tags;`;
  const data = await fetchOverpass(query);
  const features = [];

  for (const el of data.elements || []) {
    const coords = osmElementPoint(el);
    if (!coords) continue;
    const t = el.tags || {};
    const id = `repair-${el.type[0]}${el.id}`;

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'repair-stations',
        name: cleanStr(t.name) || cleanStr(t.note) || 'Public Bike Repair Stand',
        hasPump: t['service:bicycle:pump'] === 'yes' ? 'Yes' : t['service:bicycle:pump'] === 'no' ? 'No' : undefined,
        hasTools: t['service:bicycle:tools'] === 'yes' ? 'Yes' : t['service:bicycle:tools'] === 'no' ? 'No' : undefined,
        hasStand: t['service:bicycle:stand'] === 'yes' ? 'Yes' : t['service:bicycle:stand'] === 'no' ? 'No' : undefined,
        openingHours: cleanStr(t.opening_hours),
        brand: cleanStr(t.brand),
        operator: cleanStr(t.operator),
      }),
    });
  }

  return { type: 'FeatureCollection', features };
}

async function fetchBikeShops() {
  const query = `[out:json][timeout:20];
nwr["shop"="bicycle"](${GLASGOW_OVERPASS_BBOX});
out center tags;`;
  const data = await fetchOverpass(query);
  const features = [];

  for (const el of data.elements || []) {
    const coords = osmElementPoint(el);
    if (!coords) continue;
    const t = el.tags || {};
    const id = `shop-${el.type[0]}${el.id}`;
    const address = [t['addr:housenumber'], t['addr:street'], t['addr:postcode']].filter(Boolean).join(' ');

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'bike-shops',
        name: cleanStr(t.name) || 'Bicycle Shop',
        address: cleanStr(address),
        phone: cleanStr(t.phone) || cleanStr(t['contact:phone']),
        website: cleanStr(t.website) || cleanStr(t['contact:website']),
        openingHours: cleanStr(t.opening_hours),
        offersRepair: t['service:bicycle:repair'] === 'yes' ? 'Yes' : undefined,
        hasPump: t['service:bicycle:pump'] === 'yes' ? 'Yes' : undefined,
      }),
    });
  }

  return { type: 'FeatureCollection', features };
}

async function fetchDrinkingWater() {
  const query = `[out:json][timeout:20];
nwr["amenity"="drinking_water"](${GLASGOW_OVERPASS_BBOX});
out center tags;`;
  const data = await fetchOverpass(query);
  const features = [];

  for (const el of data.elements || []) {
    const coords = osmElementPoint(el);
    if (!coords) continue;
    const t = el.tags || {};
    const id = `water-${el.type[0]}${el.id}`;

    features.push({
      type: 'Feature',
      id,
      geometry: { type: 'Point', coordinates: coords },
      properties: stripUndefined({
        id,
        layerId: 'drinking-water',
        name: cleanStr(t.name) || cleanStr(t.description) || 'Drinking Water Fountain',
        bottleRefill: t.bottle === 'yes' ? 'Yes' : undefined,
        seasonal: cleanStr(t.seasonal),
        operator: cleanStr(t.operator),
      }),
    });
  }

  return { type: 'FeatureCollection', features };
}

async function fetchPublicToilets() {
  const raw = await fetchArcGisGeoJson(
    'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Great_British_Toilet_Map_Glasgow_Download_Oct_26/FeatureServer/0',
  );

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length && f.properties?.active !== 0)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.OBJECTID ?? f.id ?? idx + 1;

      return {
        type: 'Feature',
        id: `toilet-${oid}`,
        geometry: roundGeometry(f.geometry),
        properties: stripUndefined({
          id: `toilet-${oid}`,
          layerId: 'public-toilets',
          name: cleanStr(p.name) || `Public Toilet #${oid}`,
          accessible: p.accessible === 1 ? 'Yes' : p.accessible === 0 ? 'No' : undefined,
          freeToUse: p.no_payment === 1 ? 'Free' : p.no_payment === 0 ? 'Paid' : undefined,
          radarKey: p.radar === 1 ? 'RADAR key required' : undefined,
          babyChange: p.baby_change === 1 ? 'Yes' : undefined,
          notes: cleanStr(p.notes),
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

let cachedFallbackStreets = null;

async function getFallbackStreets20mph() {
  if (cachedFallbackStreets) return cachedFallbackStreets;
  try {
    const raw = await readFile(resolve(FALLBACK_DIR, 'streets-20mph.geojson'), 'utf8');
    const parsed = JSON.parse(raw);
    cachedFallbackStreets = Array.isArray(parsed?.features) ? parsed.features : [];
  } catch {
    cachedFallbackStreets = [];
  }
  return cachedFallbackStreets;
}

function findNearestStreetName(lng, lat, streets) {
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || !streets.length) return undefined;
  let bestName = undefined;
  let bestDist = 120;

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
        const d = haversineMeters(lat, lng, pt[1], pt[0]);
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

async function fetchMuralTrail() {
  const [raw, streets] = await Promise.all([
    fetchArcGisGeoJson(
      'https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Mural_Trail/FeatureServer/0',
    ),
    getFallbackStreets20mph(),
  ]);

  const features = raw
    .filter((f) => f.geometry?.coordinates?.length)
    .map((f, idx) => {
      const p = f.properties || {};
      const oid = p.Mural_Number ?? p.OBJECTID ?? f.id ?? idx + 1;
      const [lng, lat] = f.geometry.coordinates;

      return {
        type: 'Feature',
        id: `mural-${oid}`,
        geometry: roundGeometry(f.geometry),
        properties: stripUndefined({
          id: `mural-${oid}`,
          layerId: 'mural-trail',
          name: cleanStr(p.Title) || `Glasgow Mural #${oid}`,
          muralNumber: cleanNumber(p.Mural_Number),
          address: findNearestStreetName(lng, lat, streets),
          description: cleanStr(p.Description),
          url: cleanStr(p.Mural_Page_url),
        }),
      };
    });

  return { type: 'FeatureCollection', features };
}

const LAYER_FETCHERS = {
  'gcc-cycle-routes': fetchGccCycleRoutes,
  'sustrans-ncn': fetchSustransNcn,
  'city-ways': fetchCityWays,
  'core-paths': fetchCorePaths,
  'gritted-cycleways': fetchGrittedCycleways,
  'streets-20mph': fetchStreets20mph,
  'bike-parking': fetchBikeParking,
  'bike-hangars': fetchBikeHangars,
  'rail-stations': fetchRailStations,
  'subway-stations': fetchSubwayStations,
  'repair-stations': fetchRepairStations,
  'bike-shops': fetchBikeShops,
  'drinking-water': fetchDrinkingWater,
  'public-toilets': fetchPublicToilets,
  'mural-trail': fetchMuralTrail,
};

export function isValidStaticLayerId(id) {
  return Object.prototype.hasOwnProperty.call(LAYER_FETCHERS, id);
}

export async function fetchCyclingLayerGeoJson(layerId) {
  const fetcher = LAYER_FETCHERS[layerId];
  if (!fetcher) {
    throw new Error(`Unknown cycling layer ID: ${layerId}`);
  }
  return await fetcher();
}
