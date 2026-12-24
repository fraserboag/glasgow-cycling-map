export type LayerId =
  | 'cycle-network'
  | 'ncn-routes'
  | 'ovo-bikes'
  | 'bike-parking'
  | 'bike-hangars'
  | 'repair-stations'
  | 'rail-cycle-hubs';

export type LayerCategory = 'routes' | 'bike-share' | 'parking-storage' | 'support';

export type LayerGeometryType = 'line' | 'point' | 'polygon';

export interface LayerConfig {
  id: LayerId;
  name: string;
  shortName: string;
  description: string;
  category: LayerCategory;
  url: string;
  /** When true, client always requests the Vercel edge proxy (never direct upstream). */
  proxyOnly?: boolean;
  /** Bundled GeoJSON snapshot served from `public/data/fallback/` for instant first paint. */
  fallbackUrl?: string;
  /** Short-TTL live feed (e.g. OVO Bikes GBFS status) rather than 7-day localStorage cache. */
  isLiveFeed?: boolean;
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
