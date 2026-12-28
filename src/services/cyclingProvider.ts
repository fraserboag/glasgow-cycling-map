import type { FeatureCollection } from 'geojson';
import { GLASGOW_LANDMARKS_GEOJSON } from '../config/landmarks';
import { LAYER_BY_ID } from '../config/layers';
import type { LayerId } from '../types/cycling';

const CACHE_NAME = 'gcm-layers-v2';
const LEGACY_STORAGE_PREFIX = 'gcm_layer_v1_';
const CACHED_AT_HEADER = 'X-GCM-Cached-At';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

let cleanedLegacyStorage = false;

export interface CachedLayerPayload {
  ts: number;
  data: FeatureCollection;
}

export interface FetchedFallbackLayer {
  data: FeatureCollection;
  lastModifiedMs: number | null;
}

export function isEdgeProxyEnabled(): boolean {
  const flag = import.meta.env.VITE_USE_EDGE_PROXY;
  if (flag === 'false') return false;
  if (flag === 'true') return true;
  return import.meta.env.PROD;
}

function getCacheRequestUrl(layerId: LayerId): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
  return `${origin}/_gcm_cache/layers/${encodeURIComponent(layerId)}.geojson`;
}

async function openLayerCache(): Promise<Cache | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    return await window.caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

/**
 * One-time cleanup of legacy `localStorage` layer entries from v1 so we free
 * up browser storage quota after migrating to the async Cache API.
 */
export function purgeLegacyLocalStorageCache(): void {
  if (cleanedLegacyStorage) return;
  cleanedLegacyStorage = true;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(LEGACY_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted/private browsing contexts
  }
}

export async function readCachedLayer(layerId: LayerId): Promise<CachedLayerPayload | null> {
  purgeLegacyLocalStorageCache();
  const cache = await openLayerCache();
  if (!cache) return null;

  try {
    const response = await cache.match(getCacheRequestUrl(layerId));
    if (!response) return null;
    const tsHeader = response.headers.get(CACHED_AT_HEADER);
    const ts = tsHeader ? Number(tsHeader) : NaN;
    if (!Number.isFinite(ts)) return null;

    const data = (await response.json()) as FeatureCollection;
    if (!Array.isArray(data?.features)) return null;
    return { ts, data };
  } catch {
    return null;
  }
}

export async function writeCachedLayer(
  layerId: LayerId,
  data: FeatureCollection,
  ts: number = Date.now(),
): Promise<void> {
  const cache = await openLayerCache();
  if (!cache) return;

  try {
    const response = new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/geo+json; charset=utf-8',
        [CACHED_AT_HEADER]: String(ts),
      },
    });
    await cache.put(getCacheRequestUrl(layerId), response);
  } catch {
    // Ignore quota or private-browsing cache write failures
  }
}

export function isCacheFresh(cached: CachedLayerPayload | null, now: number = Date.now()): boolean {
  if (!cached) return false;
  return now - cached.ts < CACHE_TTL_MS;
}

export function isTimestampFresh(ts: number | null, now: number = Date.now()): boolean {
  if (ts === null || !Number.isFinite(ts)) return true;
  return now - ts < CACHE_TTL_MS;
}

/**
 * Lightweight structural signature for diff-only updates so the map never
 * re-renders unnecessarily when a background proxy revalidation returns identical data.
 */
export function computeCollectionSignature(fc: FeatureCollection): string {
  const features = fc.features ?? [];
  const len = features.length;
  if (len === 0) return '0';

  const indices = Array.from(new Set([0, Math.floor(len / 2), len - 1]));
  const sample = indices
    .map((idx) => {
      const f = features[idx];
      const id = String(f?.properties?.id ?? f?.id ?? '');
      const propKeys = f?.properties ? Object.keys(f.properties).length : 0;
      const name = typeof f?.properties?.name === 'string' ? f.properties.name : '';
      return `${id}#${propKeys}#${name}`;
    })
    .join('|');

  return `${len}:${sample}`;
}

/**
 * Loads the bundled fallback GeoJSON snapshot from `public/data/fallback/<id>.geojson`.
 * Returns both the FeatureCollection and the HTTP `Last-Modified` timestamp (if present).
 */
export async function fetchFallbackLayer(
  layerId: LayerId,
  signal?: AbortSignal,
): Promise<FetchedFallbackLayer> {
  if (layerId === 'landmarks') {
    return { data: GLASGOW_LANDMARKS_GEOJSON, lastModifiedMs: Date.now() };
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

  const lastModifiedHeader = res.headers.get('Last-Modified');
  const parsedLastMod = lastModifiedHeader ? Date.parse(lastModifiedHeader) : NaN;
  const lastModifiedMs = Number.isFinite(parsedLastMod) ? parsedLastMod : null;

  const data = (await res.json()) as FeatureCollection;
  if (!Array.isArray(data?.features)) {
    throw new Error(`Invalid GeoJSON snapshot for ${layerId}`);
  }
  return { data, lastModifiedMs };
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
