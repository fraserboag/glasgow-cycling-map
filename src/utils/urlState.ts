import type { LayerId } from '../types/cycling';

const FEATURE_ID_PREFIX_TO_LAYER: Array<[prefix: string, layerId: LayerId]> = [
  ['cycleway-', 'cycle-network'],
  ['ncn-', 'ncn-routes'],
  ['ovo-', 'ovo-bikes'],
  ['rack-', 'bike-parking'],
  ['hangar-', 'bike-hangars'],
  ['repair-', 'repair-stations'],
  ['hub-', 'rail-cycle-hubs'],
];

const VALID_LAYER_IDS = new Set<LayerId>([
  'cycle-network',
  'ncn-routes',
  'ovo-bikes',
  'bike-parking',
  'bike-hangars',
  'repair-stations',
  'rail-cycle-hubs',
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

export function readInitialMapParams(): {
  featureId: string | null;
  layers: LayerId[];
  viewport: InitialViewport | null;
  landmarkId: string | null;
} {
  if (typeof window === 'undefined') {
    return { featureId: null, layers: [], viewport: null, landmarkId: null };
  }
  const search = window.location.search;
  return {
    featureId: parseSharedFeatureId(search),
    layers: parseInitialLayers(search),
    viewport: parseInitialViewport(search),
    landmarkId: parseInitialLandmarkId(search),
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
