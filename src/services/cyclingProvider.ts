import type { FeatureCollection } from 'geojson';
import { GLASGOW_LANDMARKS_GEOJSON } from '../config/landmarks';
import { LAYER_BY_ID } from '../config/layers';
import type { LayerId } from '../types/cycling';

const CACHE_PREFIX = 'gcm_layer_v1_';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface CachedLayerPayload {
  ts: number;
  data: FeatureCollection;
}

export function isEdgeProxyEnabled(): boolean {
  const flag = import.meta.env.VITE_USE_EDGE_PROXY;
  if (flag === 'false') return false;
  if (flag === 'true') return true;
  return import.meta.env.PROD;
}

export function readCachedLayer(layerId: LayerId): CachedLayerPayload | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${layerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLayerPayload;
    if (!parsed || typeof parsed.ts !== 'number' || !Array.isArray(parsed.data?.features)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedLayer(layerId: LayerId, data: FeatureCollection): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload: CachedLayerPayload = { ts: Date.now(), data };
    window.localStorage.setItem(`${CACHE_PREFIX}${layerId}`, JSON.stringify(payload));
  } catch {
    // Ignore QuotaExceededError on mobile/private browsing
  }
}

export function isCacheFresh(cached: CachedLayerPayload | null): boolean {
  if (!cached) return false;
  return Date.now() - cached.ts < CACHE_TTL_MS;
}

/**
 * Lightweight structural signature for diff-only updates so the map never
 * re-renders unnecessarily when a background proxy revalidation returns identical data.
 */
export function computeCollectionSignature(fc: FeatureCollection): string {
  const features = fc.features ?? [];
  const firstId = features[0]?.id ?? '';
  const lastId = features[features.length - 1]?.id ?? '';
  return `${features.length}:${String(firstId)}:${String(lastId)}`;
}

/**
 * Loads the bundled fallback GeoJSON snapshot from `public/data/fallback/<id>.geojson`.
 */
export async function fetchFallbackLayer(
  layerId: LayerId,
  signal?: AbortSignal,
): Promise<FeatureCollection> {
  if (layerId === 'landmarks') {
    return GLASGOW_LANDMARKS_GEOJSON;
  }

  const config = LAYER_BY_ID[layerId];
  if (!config?.fallbackUrl) {
    throw new Error(`No fallback snapshot configured for layer "${layerId}"`);
  }

  const res = await fetch(config.fallbackUrl, {
    headers: { Accept: 'application/geo+json, application/json' },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Fallback snapshot HTTP ${res.status} for ${layerId}`);
  }

  const data = (await res.json()) as FeatureCollection;
  if (!Array.isArray(data?.features)) {
    throw new Error(`Invalid GeoJSON snapshot for ${layerId}`);
  }
  return data;
}

/**
 * Fetches fresh normalized GeoJSON from the 24h Vercel edge-cached proxy (`/api/cycling-layer?id=...`).
 */
export async function fetchProxyLayer(
  layerId: LayerId,
  signal?: AbortSignal,
): Promise<FeatureCollection> {
  const config = LAYER_BY_ID[layerId];
  if (!config?.proxyUrl) {
    throw new Error(`No edge proxy configured for layer "${layerId}"`);
  }

  const res = await fetch(config.proxyUrl, {
    headers: { Accept: 'application/geo+json, application/json' },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Edge proxy HTTP ${res.status} for ${layerId}`);
  }

  const data = (await res.json()) as FeatureCollection;
  if (!Array.isArray(data?.features)) {
    throw new Error(`Invalid GeoJSON from proxy for ${layerId}`);
  }
  return data;
}
