import type {
  GccRouteTier,
  GccRouteTierConfig,
  LayerCategory,
  LayerConfig,
  LayerId,
} from '../types/cycling';
import { PALETTE } from './palette';

/**
 * Default Glasgow cycling viewport - slightly wider than city-centre parking so
 * cross-city corridors (West End, South City Way, Clyde, Forth & Clyde Canal) are visible.
 */
export const GLASGOW_CENTER: [number, number] = [-4.2588, 55.8627];
export const GLASGOW_DEFAULT_ZOOM = 13.2;
export const GLASGOW_MOBILE_CENTER: [number, number] = [-4.2551, 55.863];
export const GLASGOW_MOBILE_DEFAULT_ZOOM = 12.5;
export const GLASGOW_MIN_ZOOM = 11.5;
export const GLASGOW_MOBILE_MIN_ZOOM = 11;
export const GLASGOW_MAX_ZOOM = 18;
export const MOBILE_VIEWPORT_MEDIA_QUERY = '(max-width: 767px)';

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia(MOBILE_VIEWPORT_MEDIA_QUERY).matches;
  }
  return window.innerWidth < 768;
}

export function getDefaultViewport(mobile = isMobileViewport()): {
  center: [number, number];
  zoom: number;
} {
  return mobile
    ? { center: GLASGOW_MOBILE_CENTER, zoom: GLASGOW_MOBILE_DEFAULT_ZOOM }
    : { center: GLASGOW_CENTER, zoom: GLASGOW_DEFAULT_ZOOM };
}

/**
 * Maximum pannable map bounds [[west, south], [east, north]] covering Greater Glasgow
 * and surrounding cycle corridors (Clyde Valley, Loch Lomond NCN 7 start, Kirkintilloch canal).
 */
export const GLASGOW_MAX_BOUNDS: [[number, number], [number, number]] = [
  [-4.65, 55.68],
  [-3.85, 56.04],
];

export const LAYER_CATEGORIES: Array<{ id: LayerCategory; label: string }> = [
  { id: 'routes', label: 'Routes & Network' },
  { id: 'parking-storage', label: 'Parking & Storage' },
  { id: 'rail-subway', label: 'Rail & Subway' },
  { id: 'support-leisure', label: 'Rider Support & Leisure' },
  { id: 'misc', label: 'Misc' },
];

export const GCC_ROUTE_TIERS: readonly GccRouteTierConfig[] = [
  { id: 'segregated', label: 'Segregated', color: PALETTE.cycleSegregated },
  { id: 'traffic-free', label: 'Traffic-free', color: PALETTE.cycleTrafficFree },
  { id: 'on-road', label: 'On-road', color: PALETTE.cycleOnRoad },
  { id: 'quietway', label: 'Mixed', color: PALETTE.cycleQuietway },
];

export const ALL_GCC_ROUTE_TIERS: readonly GccRouteTier[] = GCC_ROUTE_TIERS.map((t) => t.id);

export const SEGREGATED_GCC_ROUTE_TIERS: readonly GccRouteTier[] = ['segregated', 'traffic-free'];

/**
 * Declarative registry of all V1 Glasgow Cycling Map layers.
 */
export const CYCLING_LAYERS: LayerConfig[] = [
  // 1. Routes & Network
  {
    id: 'gcc-cycle-routes',
    name: 'Official Cycle Routes',
    shortName: 'Cycle Routes',
    description: 'Glasgow City Council cycle network classified by segregation quality (Cycling by Design 2021).',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=gcc-cycle-routes',
    fallbackUrl: '/data/fallback/gcc-cycle-routes.geojson',
    geometryType: 'line',
    color: PALETTE.cycleSegregated,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: true,
    sourceLabel: 'Glasgow City Council Open Data',
    licenseLabel: 'Open Government Licence v3.0',
  },
  {
    id: 'sustrans-ncn',
    name: 'National Cycle Network (NCN)',
    shortName: 'NCN Routes',
    description: 'Sustrans National Cycle Network routes through Greater Glasgow (NCN 7, 74, 75, 754, 756).',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=sustrans-ncn',
    fallbackUrl: '/data/fallback/sustrans-ncn.geojson',
    geometryType: 'line',
    color: PALETTE.ncnRoute,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: true,
    sourceLabel: 'Walk Wheel Cycle Trust (Sustrans)',
    licenseLabel: 'Sustrans Open Data',
  },
  {
    id: 'city-ways',
    name: 'Named City Ways & Quietways',
    shortName: 'City Ways',
    description: 'Named Glasgow cycle corridors including South, West & East City Ways, Kelvin Cycleway, and Bears Way.',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=city-ways',
    fallbackUrl: '/data/fallback/city-ways.geojson',
    geometryType: 'line',
    color: PALETTE.cityWay,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: true,
    sourceLabel: 'OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },
  {
    id: 'core-paths',
    name: 'Glasgow Core Paths',
    shortName: 'Core Paths',
    description: 'Official Glasgow Core Paths network with width, surface, lighting, and gate survey details.',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=core-paths',
    fallbackUrl: '/data/fallback/core-paths.geojson',
    geometryType: 'line',
    color: PALETTE.corePath,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: false,
    sourceLabel: 'GlasgowGIS',
    licenseLabel: 'Open Government Licence v3.0',
  },
  {
    id: 'gritted-cycleways',
    name: 'Winter Gritted Cycleways',
    shortName: 'Gritted Routes',
    description: 'Priority cycleways receiving Glasgow City Council Multihog winter de-icing treatment.',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=gritted-cycleways',
    fallbackUrl: '/data/fallback/gritted-cycleways.geojson',
    geometryType: 'line',
    color: PALETTE.grittedCycleway,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: false,
    sourceLabel: 'Glasgow City Council (LES)',
    licenseLabel: 'Open Government Licence v3.0',
  },
  {
    id: 'streets-20mph',
    name: '20mph Streets',
    shortName: '20mph Streets',
    description: 'Glasgow 20mph street network rollout - slower, quieter roads for cycling.',
    category: 'routes',
    proxyUrl: '/api/cycling-layer?id=streets-20mph',
    fallbackUrl: '/data/fallback/streets-20mph.geojson',
    geometryType: 'line',
    color: PALETTE.streets20mph,
    strokeColor: PALETTE.lineCasing,
    defaultVisible: false,
    sourceLabel: 'GlasgowGIS',
    licenseLabel: 'Open Government Licence v3.0',
  },

  // 2. Parking & Storage
  {
    id: 'bike-parking',
    name: 'Public Bike Racks & Stands',
    shortName: 'Bike Racks',
    description: 'Free public Sheffield stands, racks, and open covered cycle parking mapped across Greater Glasgow.',
    category: 'parking-storage',
    proxyUrl: '/api/cycling-layer?id=bike-parking',
    fallbackUrl: '/data/fallback/bike-parking.geojson',
    clustered: true,
    geometryType: 'point',
    color: PALETTE.bikeParking,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },
  {
    id: 'bike-hangars',
    name: 'Bike Hangars & Lockers',
    shortName: 'Bike Hangars',
    description: 'Paid short-stay Cyclehoop Trips hangars (app-unlocked), residential rental hangars, and bike lockers.',
    category: 'parking-storage',
    proxyUrl: '/api/cycling-layer?id=bike-hangars',
    fallbackUrl: '/data/fallback/bike-hangars.geojson',
    clustered: true,
    geometryType: 'point',
    color: PALETTE.bikeHangar,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'Cyclehoop / GlasgowGIS / OpenStreetMap',
    licenseLabel: 'OGL v3.0 / ODbL',
  },

  // 4. Rail & Subway
  {
    id: 'rail-stations',
    name: 'Railway Stations',
    shortName: 'Railway Stations',
    description: 'Greater Glasgow ScotRail stations enriched with nearby mapped cycle parking.',
    category: 'rail-subway',
    proxyUrl: '/api/cycling-layer?id=rail-stations',
    fallbackUrl: '/data/fallback/rail-stations.geojson',
    geometryType: 'point',
    color: PALETTE.railStation,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'GlasgowGIS / OpenStreetMap',
    licenseLabel: 'OGL v3.0 / ODbL',
  },
  {
    id: 'subway-stations',
    name: 'Subway Stations',
    shortName: 'Subway',
    description: 'All 15 SPT Glasgow Subway stations with nearby cycle parking (folding bikes only on trains).',
    category: 'rail-subway',
    proxyUrl: '/api/cycling-layer?id=subway-stations',
    fallbackUrl: '/data/fallback/subway-stations.geojson',
    geometryType: 'point',
    color: PALETTE.subwayStation,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'SPT / OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },

  // 5. Rider Support & Leisure
  {
    id: 'repair-stations',
    name: 'Public Repair Stands & Pumps',
    shortName: 'Repair Stands',
    description: 'Free public bike pumps, tool stations, and repair stands across Greater Glasgow.',
    category: 'support-leisure',
    proxyUrl: '/api/cycling-layer?id=repair-stations',
    fallbackUrl: '/data/fallback/repair-stations.geojson',
    geometryType: 'point',
    color: PALETTE.repairStation,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },
  {
    id: 'bike-shops',
    name: 'Bike Shops & Workshops',
    shortName: 'Bike Shops',
    description: 'Local bicycle shops, workshops, and parts/repair specialists.',
    category: 'support-leisure',
    proxyUrl: '/api/cycling-layer?id=bike-shops',
    fallbackUrl: '/data/fallback/bike-shops.geojson',
    geometryType: 'point',
    color: PALETTE.bikeShop,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },
  // 6. Misc
  {
    id: 'landmarks',
    name: 'Reference Landmarks',
    shortName: 'Landmarks',
    description: 'Key Glasgow stations, parks, hospitals, universities, and venues for easy orientation.',
    category: 'misc',
    isLocalOnly: true,
    geometryType: 'point',
    color: PALETTE.landmarkDot,
    strokeColor: '#FFFFFF',
    defaultVisible: true,
    sourceLabel: 'Glasgow Cycling Map',
  },
  {
    id: 'drinking-water',
    name: 'Drinking Water Refills',
    shortName: 'Water Refills',
    description: 'Free public drinking water fountains and bottle refill points.',
    category: 'misc',
    proxyUrl: '/api/cycling-layer?id=drinking-water',
    fallbackUrl: '/data/fallback/drinking-water.geojson',
    geometryType: 'point',
    color: PALETTE.drinkingWater,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'OpenStreetMap',
    licenseLabel: '© OpenStreetMap contributors (ODbL)',
  },
  {
    id: 'public-toilets',
    name: 'Public Toilets',
    shortName: 'Public Toilets',
    description: 'Publicly accessible toilets across Glasgow with accessibility and payment info.',
    category: 'misc',
    proxyUrl: '/api/cycling-layer?id=public-toilets',
    fallbackUrl: '/data/fallback/public-toilets.geojson',
    clustered: true,
    geometryType: 'point',
    color: PALETTE.publicToilet,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'Great British Toilet Map',
    licenseLabel: 'Toilet Map © 2025 (CC BY 4.0)',
  },
  {
    id: 'mural-trail',
    name: 'Glasgow Mural Trail',
    shortName: 'Mural Trail',
    description: 'Glasgow City Centre Mural Trail stops.',
    category: 'misc',
    proxyUrl: '/api/cycling-layer?id=mural-trail',
    fallbackUrl: '/data/fallback/mural-trail.geojson',
    geometryType: 'point',
    color: PALETTE.muralTrail,
    strokeColor: '#FFFFFF',
    defaultVisible: false,
    sourceLabel: 'GlasgowGIS / City Centre Mural Trail',
    licenseLabel: 'Open Government Licence v3.0',
  },
];

export const LAYER_BY_ID = Object.fromEntries(
  CYCLING_LAYERS.map((layer) => [layer.id, layer]),
) as Record<LayerId, LayerConfig>;
