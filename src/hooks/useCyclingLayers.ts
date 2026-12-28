import { useCallback, useEffect, useRef, useState } from 'react';
import type { FeatureCollection } from 'geojson';
import { GLASGOW_LANDMARKS_GEOJSON } from '../config/landmarks';
import { CYCLING_LAYERS, LAYER_BY_ID } from '../config/layers';
import {
  computeCollectionSignature,
  fetchFallbackLayer,
  fetchProxyLayer,
  isCacheFresh,
  isEdgeProxyEnabled,
  isTimestampFresh,
  readCachedLayer,
  writeCachedLayer,
} from '../services/cyclingProvider';
import type { LayerId, LayerLoadState } from '../types/cycling';

export const DEFAULT_VISIBLE_LAYERS: readonly LayerId[] = CYCLING_LAYERS.filter(
  (l) => l.defaultVisible,
).map((l) => l.id);

function buildInitialStates(): Record<LayerId, LayerLoadState> {
  const states = {} as Record<LayerId, LayerLoadState>;
  for (const layer of CYCLING_LAYERS) {
    if (layer.id === 'landmarks') {
      states[layer.id] = {
        status: 'ready',
        featureCount: GLASGOW_LANDMARKS_GEOJSON.features.length,
        fromFallback: false,
      };
    } else {
      states[layer.id] = { status: 'idle', featureCount: 0 };
    }
  }
  return states;
}

export interface UseCyclingLayersOptions {
  initialLayers?: LayerId[];
}

export function useCyclingLayers(options: UseCyclingLayersOptions = {}) {
  const [visibleLayers, setVisibleLayers] = useState<Set<LayerId>>(() => {
    if (options.initialLayers && options.initialLayers.length > 0) {
      return new Set<LayerId>(options.initialLayers);
    }
    return new Set<LayerId>(DEFAULT_VISIBLE_LAYERS);
  });

  const [layerData, setLayerData] = useState<Partial<Record<LayerId, FeatureCollection>>>(() => ({
    landmarks: GLASGOW_LANDMARKS_GEOJSON,
  }));

  const [layerStates, setLayerStates] = useState<Record<LayerId, LayerLoadState>>(buildInitialStates);

  const inFlightRef = useRef<Set<LayerId>>(new Set());
  const signaturesRef = useRef<Partial<Record<LayerId, string>>>({});
  const layerStatesRef = useRef(layerStates);
  layerStatesRef.current = layerStates;

  const loadStaticLayer = useCallback(async (layerId: LayerId) => {
    if (layerId === 'landmarks' || inFlightRef.current.has(layerId)) return;
    inFlightRef.current.add(layerId);

    setLayerStates((prev) => ({
      ...prev,
      [layerId]: { ...prev[layerId], status: 'loading', error: undefined },
    }));

    try {
      // 1. Instant paint from async Cache API or bundled fallback snapshot
      const cached = await readCachedLayer(layerId);
      let initialData: FeatureCollection | null = null;
      let initialTs: number | null = null;
      let fromFallback = false;
      let needsProxyRevalidation = false;

      if (cached && isCacheFresh(cached)) {
        initialData = cached.data;
        initialTs = cached.ts;
      } else if (cached) {
        // Stale cache: paint immediately, then revalidate in the background
        initialData = cached.data;
        initialTs = cached.ts;
        needsProxyRevalidation = true;
      } else {
        // Cold first visit: load bundled snapshot once and seed the Cache API.
        // Only revalidate against the edge proxy if the snapshot is older than the TTL.
        try {
          const fallback = await fetchFallbackLayer(layerId);
          initialData = fallback.data;
          initialTs = fallback.lastModifiedMs ?? Date.now();
          fromFallback = true;
          void writeCachedLayer(layerId, fallback.data, initialTs);
          needsProxyRevalidation = !isTimestampFresh(fallback.lastModifiedMs);
        } catch {
          needsProxyRevalidation = true;
        }
      }

      if (initialData) {
        signaturesRef.current[layerId] = computeCollectionSignature(initialData);
        setLayerData((prev) => ({ ...prev, [layerId]: initialData! }));
        setLayerStates((prev) => ({
          ...prev,
          [layerId]: {
            status: 'ready',
            featureCount: initialData!.features.length,
            fromFallback,
            lastUpdated: initialTs ?? Date.now(),
          },
        }));
      }

      // 2. Background revalidation against 24h Vercel edge proxy when stale or fallback unavailable
      if (isEdgeProxyEnabled() && (needsProxyRevalidation || !initialData)) {
        try {
          const fresh = await fetchProxyLayer(layerId);
          const now = Date.now();
          void writeCachedLayer(layerId, fresh, now);
          const nextSig = computeCollectionSignature(fresh);
          if (nextSig !== signaturesRef.current[layerId]) {
            signaturesRef.current[layerId] = nextSig;
            setLayerData((prev) => ({ ...prev, [layerId]: fresh }));
          }
          setLayerStates((prev) => ({
            ...prev,
            [layerId]: {
              status: 'ready',
              featureCount: fresh.features.length,
              fromFallback: false,
              lastUpdated: now,
            },
          }));
        } catch (proxyErr) {
          if (!initialData) {
            throw proxyErr;
          }
          // Keep cached/fallback data silently when proxy fails
        }
      } else if (!initialData) {
        throw new Error(`Unable to load snapshot for "${layerId}"`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load layer';
      setLayerStates((prev) => ({
        ...prev,
        [layerId]: {
          ...prev[layerId],
          status: 'error',
          error: message,
        },
      }));
    } finally {
      inFlightRef.current.delete(layerId);
    }
  }, []);

  // Automatically load any visible layer that hasn't loaded yet
  useEffect(() => {
    for (const id of visibleLayers) {
      const state = layerStates[id];
      const config = LAYER_BY_ID[id];
      if (!config || config.isLocalOnly) continue;
      if (state?.status === 'idle') {
        void loadStaticLayer(id);
      }
    }
  }, [visibleLayers, layerStates, loadStaticLayer]);

  const toggleLayer = useCallback((layerId: LayerId) => {
    setVisibleLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layerId)) {
        next.delete(layerId);
      } else {
        next.add(layerId);
      }
      return next;
    });
  }, []);

  const enableLayer = useCallback((layerId: LayerId) => {
    setVisibleLayers((prev) => {
      if (prev.has(layerId)) return prev;
      const next = new Set(prev);
      next.add(layerId);
      return next;
    });
  }, []);

  const retryLayer = useCallback(
    (layerId: LayerId) => {
      const config = LAYER_BY_ID[layerId];
      if (!config || config.isLocalOnly) return;
      void loadStaticLayer(layerId);
    },
    [loadStaticLayer],
  );

  const resetLayers = useCallback(() => {
    setVisibleLayers(new Set<LayerId>(DEFAULT_VISIBLE_LAYERS));
  }, []);

  /**
   * Loads one or more layers into `layerData` in the background without toggling
   * them visible on the map (e.g. so NearestCard can compute distances on default settings).
   */
  const ensureLayersLoaded = useCallback(
    (layerIds: readonly LayerId[]) => {
      for (const id of layerIds) {
        const config = LAYER_BY_ID[id];
        if (!config || config.isLocalOnly) continue;
        if (layerStatesRef.current[id]?.status === 'idle') {
          void loadStaticLayer(id);
        }
      }
    },
    [loadStaticLayer],
  );

  return {
    visibleLayers,
    layerData,
    layerStates,
    toggleLayer,
    enableLayer,
    retryLayer,
    resetLayers,
    ensureLayersLoaded,
    setVisibleLayers,
  };
}
