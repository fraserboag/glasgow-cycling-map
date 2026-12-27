export type LayerId =
  | 'gcc-cycle-routes'
  | 'sustrans-ncn'
  | 'city-ways'
  | 'core-paths'
  | 'gritted-cycleways'
  | 'streets-20mph'
  | 'bike-parking'
  | 'bike-hangars'
  | 'rail-stations'
  | 'subway-stations'
  | 'repair-stations'
  | 'bike-shops'
  | 'drinking-water'
  | 'public-toilets'
  | 'mural-trail'
  | 'landmarks';

export type GccRouteTier = 'segregated' | 'traffic-free' | 'on-road' | 'quietway';

export interface GccRouteTierConfig {
  id: GccRouteTier;
  label: string;
  color: string;
}

export type LayerCategory =
  | 'routes'
  | 'parking-storage'
  | 'rail-subway'
  | 'support-leisure'
  | 'misc';

export type LayerGeometryType = 'line' | 'point' | 'polygon';

export interface LayerConfig {
  id: LayerId;
  name: string;
  shortName: string;
  description: string;
  category: LayerCategory;
  /** Edge proxy URL (e.g. `/api/cycling-layer?id=...`), empty for local layers. */
  proxyUrl?: string;
  /** Bundled GeoJSON snapshot served from `public/data/fallback/` for instant first paint. */
  fallbackUrl?: string;
  /** True for local static overlays bundled in code (e.g. Glasgow Landmarks). */
  isLocalOnly?: boolean;
  /** True for high-density point layers that should cluster up to z14. */
  clustered?: boolean;
  geometryType: LayerGeometryType;
  color: string;
  strokeColor: string;
  defaultVisible: boolean;
  sourceLabel: string;
  licenseLabel?: string;
}

export type LayerStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface LayerLoadState {
  status: LayerStatus;
  featureCount: number;
  error?: string;
  fromFallback?: boolean;
  message?: string;
  lastUpdated?: number;
}

export interface GeocodeResult {
  id: string;
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  type: string;
}
