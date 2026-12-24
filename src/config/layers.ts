import type { LayerConfig, LayerId } from '../types/cycling';

/**
 * Default Glasgow cycling viewport — slightly wider than city-centre parking so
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

/**
 * Declarative registry of cycling data layers.
 * Populate with verified endpoints & fallback snapshots after completing Phase 1 (DATA_SOURCES.md).
 */
export const CYCLING_LAYERS: LayerConfig[] = [];

export const LAYER_BY_ID = Object.fromEntries(
  CYCLING_LAYERS.map((layer) => [layer.id, layer]),
) as Partial<Record<LayerId, LayerConfig>>;
