import { parseNcnRouteFilterId, type NcnRouteFilterId } from '../config/routeFilters';
import type { LayerId } from '../types/cycling';

const FEATURE_ID_PREFIX_TO_LAYER: Array<[prefix: string, layerId: LayerId]> = [
  ['gcc-route-', 'gcc-cycle-routes'],
  ['ncn-', 'sustrans-ncn'],
  ['cityway-', 'city-ways'],
  ['corepath-', 'core-paths'],
  ['gritted-', 'gritted-cycleways'],
  ['mph20-', 'streets-20mph'],
  ['rack-', 'bike-parking'],
  ['hangar-', 'bike-hangars'],
  ['rail-', 'rail-stations'],
  ['subway-', 'subway-stations'],
  ['repair-', 'repair-stations'],
  ['shop-', 'bike-shops'],
  ['water-', 'drinking-water'],
  ['toilet-', 'public-toilets'],
  ['mural-', 'mural-trail'],
];

const VALID_LAYER_IDS = new Set<LayerId>([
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
  'landmarks',
]);

export interface InitialViewport {
  lng: number;
  lat: number;
  zoom?: number;
}

export function inferLayerIdFromFeatureId(featureId: string): LayerId | null {
  for (const [prefix, layerId] of FEATURE_ID_PREFIX_TO_LAYER) {
    if (featureId.startsWith(prefix)) {
      return layerId;
    }
  }
  return null;
}

export function parseSharedFeatureId(search: string): string | null {
  const params = new URLSearchParams(search);
  const raw = params.get('id')?.trim() || params.get('selected')?.trim();
  return raw || null;
}

export function parseInitialLayers(search: string): LayerId[] {
  const params = new URLSearchParams(search);
  const raw = params.get('layers')?.trim();
  if (!raw) return [];
  const unique = new Set<LayerId>();
  for (const part of raw.split(',')) {
    const id = part.trim() as LayerId;
    if (VALID_LAYER_IDS.has(id)) {
      unique.add(id);
    }
  }
  return Array.from(unique);
}

export function parseInitialViewport(search: string): InitialViewport | null {
  const params = new URLSearchParams(search);
  const latRaw = params.get('lat');
  const lngRaw = params.get('lng');
  if (!latRaw || !lngRaw) return null;

  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 55.65 || lat > 56.08 || lng < -4.7 || lng > -3.8) return null;

  const zRaw = params.get('z');
  const z = zRaw ? Number(zRaw) : NaN;
  const zoom = Number.isFinite(z) ? Math.min(18, Math.max(11, z)) : undefined;

  return { lng, lat, zoom };
}

export function parseInitialLandmarkId(search: string): string | null {
  const params = new URLSearchParams(search);
  const raw = params.get('landmark')?.trim();
  return raw || null;
}

export function parseInitialNcnRoute(search: string): NcnRouteFilterId | null {
  const params = new URLSearchParams(search);
  const raw = params.get('route') ?? params.get('ncn');
  return parseNcnRouteFilterId(raw);
}

export function readInitialMapParams(): {
  featureId: string | null;
  layers: LayerId[];
  viewport: InitialViewport | null;
  landmarkId: string | null;
  ncnRoute: NcnRouteFilterId | null;
} {
  if (typeof window === 'undefined') {
    return { featureId: null, layers: [], viewport: null, landmarkId: null, ncnRoute: null };
  }
  const search = window.location.search;
  return {
    featureId: parseSharedFeatureId(search),
    layers: parseInitialLayers(search),
    viewport: parseInitialViewport(search),
    landmarkId: parseInitialLandmarkId(search),
    ncnRoute: parseInitialNcnRoute(search),
  };
}

export function buildShareQuery(featureId: string): string {
  const params = new URLSearchParams();
  params.set('id', featureId);
  return params.toString();
}

export function buildShareUrl(featureId: string): string {
  if (typeof window === 'undefined') return '';
  const query = buildShareQuery(featureId);
  return `${window.location.origin}${window.location.pathname}?${query}`;
}
