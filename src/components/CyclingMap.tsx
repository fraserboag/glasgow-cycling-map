import { useEffect, useRef, useState } from 'react';
import type { FeatureCollection } from 'geojson';
import { AlertTriangle } from 'lucide-react';
import maplibregl from 'maplibre-gl';
import { GLASGOW_LANDMARKS_GEOJSON } from '../config/landmarks';
import {
  CYCLING_LAYERS,
  GLASGOW_MAX_BOUNDS,
  GLASGOW_MAX_ZOOM,
  GLASGOW_MIN_ZOOM,
  GLASGOW_MOBILE_MIN_ZOOM,
  LAYER_BY_ID,
  MOBILE_VIEWPORT_MEDIA_QUERY,
  getDefaultViewport,
  isMobileViewport,
} from '../config/layers';
import {
  LINE_LAYER_ORDER,
  POINT_LAYER_ORDER,
  SEGREGATED_ONLY_FILTER_NCN,
  applyCyclingFocusedBasemapStyle,
  buildGccSubLayerFilter,
  buildOrderedLineLayerSpecs,
  buildPointLayerSpecs,
  findFirstBasemapLabelLayerId,
  getAllSubLayerIds,
  getFeatureColor,
  getInteractiveMapLayerIds,
  getSourceId,
  registerPointMarkerImages,
  resolveBasemapLabelFontStack,
} from '../config/mapStyles';
import { createMarkerIconSvgElement, hasMarkerIcon } from '../config/markerIcons';
import { PALETTE } from '../config/palette';
import type { GccRouteTier, LayerId } from '../types/cycling';
import {
  computeFitBoundsPadding,
  getGeometryAnchor,
  type LngLatBoundsTuple,
  type SelectedFeature,
} from '../utils/geometry';
import { installExclusiveTouchZoomRotate } from '../utils/touchGestureLock';
import type { InitialViewport } from '../utils/urlState';

export const CARTO_VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

function isWebGlSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export type MapCameraTarget =
  | { lng: number; lat: number; zoom?: number }
  | { bounds: LngLatBoundsTuple; maxZoom?: number };

interface CyclingMapProps {
  visibleLayers: Set<LayerId>;
  visibleGccTiers: Set<GccRouteTier>;
  layerData: Partial<Record<LayerId, FeatureCollection>>;
  segregatedOnly: boolean;
  isSidebarOpen?: boolean;
  selectedFeature: SelectedFeature | null;
  onSelectFeature: (feature: SelectedFeature | null, overlapping?: SelectedFeature[]) => void;
  onSelectLandmark?: (landmark: { name: string; lng: number; lat: number }) => void;
  flyToTarget: MapCameraTarget | null;
  searchMarker: [number, number] | null;
  userLocation: { lng: number; lat: number } | null;
  initialViewport?: InitialViewport | null;
}

export function CyclingMap({
  visibleLayers,
  visibleGccTiers,
  layerData,
  segregatedOnly,
  isSidebarOpen = false,
  selectedFeature,
  onSelectFeature,
  onSelectLandmark,
  flyToTarget,
  searchMarker,
  userLocation,
  initialViewport,
}: CyclingMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const hoveredLayersRef = useRef<Set<string>>(new Set());
  const syncedDataRef = useRef<Partial<Record<LayerId, FeatureCollection>>>({});
  const searchMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const selectedMarkerRef = useRef<maplibregl.Marker | null>(null);
  const onSelectFeatureRef = useRef(onSelectFeature);
  onSelectFeatureRef.current = onSelectFeature;
  const onSelectLandmarkRef = useRef(onSelectLandmark);
  onSelectLandmarkRef.current = onSelectLandmark;

  const [mapReady, setMapReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(() =>
    typeof window !== 'undefined' && !isWebGlSupported()
      ? 'WebGL is unavailable or disabled in this browser.'
      : null,
  );

  // Initialize MapLibre instance & add all cycling sources/layers in strict z-order
  useEffect(() => {
    if (!containerRef.current || mapRef.current || webglError) return;

    const mobileMediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(MOBILE_VIEWPORT_MEDIA_QUERY)
        : null;
    const getMinZoom = () =>
      (mobileMediaQuery ? mobileMediaQuery.matches : isMobileViewport())
        ? GLASGOW_MOBILE_MIN_ZOOM
        : GLASGOW_MIN_ZOOM;
    const defaults = getDefaultViewport(
      mobileMediaQuery ? mobileMediaQuery.matches : isMobileViewport(),
    );

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: CARTO_VOYAGER_STYLE,
        center: initialViewport ? [initialViewport.lng, initialViewport.lat] : defaults.center,
        zoom: initialViewport?.zoom ?? defaults.zoom,
        minZoom: getMinZoom(),
        maxZoom: GLASGOW_MAX_ZOOM,
        maxPitch: 0,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        maxBounds: GLASGOW_MAX_BOUNDS,
        maxTileCacheZoomLevels: 8,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        fadeDuration: 0,
        attributionControl: false,
      });
    } catch {
      setWebglError('Could not initialize the interactive WebGL map.');
      return;
    }

    const handleMobileMediaChange = () => {
      map.setMinZoom(getMinZoom());
    };
    mobileMediaQuery?.addEventListener('change', handleMobileMediaChange);

    const canvas = map.getCanvas();
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('The browser graphics context (WebGL) was lost.');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'top-right',
    );

    const uninstallTouchLock = installExclusiveTouchZoomRotate(map);

    map.on('load', () => {
      applyCyclingFocusedBasemapStyle(map);
      // 1. Add GeoJSON sources for every cycling layer
      for (const layer of CYCLING_LAYERS) {
        if (layer.isLocalOnly) continue;
        const sourceId = getSourceId(layer.id);
        if (layer.clustered) {
          map.addSource(sourceId, {
            type: 'geojson',
            data: EMPTY_FC,
            cluster: true,
            clusterMaxZoom: 14,
            clusterRadius: 42,
          });
        } else {
          map.addSource(sourceId, {
            type: 'geojson',
            data: EMPTY_FC,
          });
        }
      }

      // 2. Add line layers (casings/halos → lines → hit targets → corridor labels) beneath basemap labels
      const styleLayers = map.getStyle()?.layers;
      const labelBeforeId = findFirstBasemapLabelLayerId(styleLayers);
      const labelFontStack = resolveBasemapLabelFontStack(styleLayers);
      for (const spec of buildOrderedLineLayerSpecs(LINE_LAYER_ORDER, labelFontStack)) {
        map.addLayer(spec, labelBeforeId);
      }

      // 2b. Dedicated highlight source & layers for the currently selected route segment
      map.addSource('selected-route-highlight', {
        type: 'geojson',
        data: EMPTY_FC,
      });
      map.addLayer(
        {
          id: 'selected-route-highlight-casing',
          type: 'line',
          source: 'selected-route-highlight',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#ffffff',
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 14, 11, 17, 15],
            'line-opacity': 0.95,
          },
        },
        labelBeforeId,
      );
      map.addLayer(
        {
          id: 'selected-route-highlight-line',
          type: 'line',
          source: 'selected-route-highlight',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': PALETTE.brand,
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3.8, 14, 6.2, 17, 9.4],
            'line-opacity': 1,
          },
        },
        labelBeforeId,
      );

      // 3. Register composite circular icon badges & add point/clustered layers (above lines)
      registerPointMarkerImages(map);
      for (const layerId of POINT_LAYER_ORDER) {
        for (const spec of buildPointLayerSpecs(layerId, labelFontStack)) {
          map.addLayer(spec);
        }
      }

      // 4. Add Reference Landmarks on top (toggleable via sidebar)
      map.addSource('glasgow-landmarks', {
        type: 'geojson',
        data: GLASGOW_LANDMARKS_GEOJSON,
      });

      map.addLayer({
        id: 'glasgow-landmarks-dots',
        type: 'circle',
        source: 'glasgow-landmarks',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.25, 15, 5],
          'circle-color': PALETTE.landmarkDot,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        },
      });

      map.addLayer({
        id: 'glasgow-landmarks-labels',
        type: 'symbol',
        source: 'glasgow-landmarks',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': labelFontStack,
          'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10.5, 15, 12.5],
          'text-offset': [0, 1.15],
          'text-anchor': 'top',
          'symbol-sort-key': ['get', 'priority'],
        },
        paint: {
          'text-color': PALETTE.landmarkLabel,
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.6,
        },
      });

      // 5. Build interactive layer lists (points prioritized over landmarks & lines for tapping)
      const clusterLayerIds = POINT_LAYER_ORDER.filter((id) => LAYER_BY_ID[id]?.clustered).map(
        (id) => `layer-${id}-clusters`,
      );
      const pointInteractiveIds = [...POINT_LAYER_ORDER]
        .reverse()
        .flatMap((id) => getInteractiveMapLayerIds(id));
      const landmarkInteractiveIds = ['glasgow-landmarks-dots', 'glasgow-landmarks-labels'];
      const lineInteractiveIds = [...LINE_LAYER_ORDER]
        .reverse()
        .flatMap((id) => getInteractiveMapLayerIds(id));
      const allInteractiveIds = [
        ...clusterLayerIds,
        ...pointInteractiveIds,
        ...landmarkInteractiveIds,
        ...lineInteractiveIds,
      ];

      // Pointer cursor via per-layer events (avoids queryRenderedFeatures on every mousemove)
      for (const mapLayerId of allInteractiveIds) {
        if (!map.getLayer(mapLayerId)) continue;
        map.on('mouseenter', mapLayerId, () => {
          hoveredLayersRef.current.add(mapLayerId);
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', mapLayerId, () => {
          hoveredLayersRef.current.delete(mapLayerId);
          if (hoveredLayersRef.current.size === 0) {
            map.getCanvas().style.cursor = '';
          }
        });
      }

      map.on('click', (e) => {
        const isCoarsePointer =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse)').matches;
        const pointQueryGeometry:
          | maplibregl.PointLike
          | [maplibregl.PointLike, maplibregl.PointLike] = isCoarsePointer
          ? [
              [e.point.x - 8, e.point.y - 8],
              [e.point.x + 8, e.point.y + 8],
            ]
          : e.point;

        // First check cluster expansion
        const clusterHits = map.queryRenderedFeatures(pointQueryGeometry, {
          layers: clusterLayerIds,
        });
        if (clusterHits.length > 0) {
          const hit = clusterHits[0];
          const clusterId = hit.properties?.cluster_id as number | undefined;
          const srcId = hit.source;
          const src = map.getSource(srcId) as maplibregl.GeoJSONSource | undefined;
          const anchor = getGeometryAnchor(hit.geometry);
          if (src && typeof clusterId === 'number' && anchor) {
            void src
              .getClusterExpansionZoom(clusterId)
              .then((zoom) => {
                map.easeTo({ center: anchor, zoom: Math.min(zoom + 0.5, GLASGOW_MAX_ZOOM) });
              })
              .catch(() => {
                map.easeTo({ center: anchor, zoom: Math.min(map.getZoom() + 1.5, GLASGOW_MAX_ZOOM) });
              });
          }
          return;
        }

        // Next check points (higher tap priority than landmarks & underlying lines)
        const pointHits = map.queryRenderedFeatures(pointQueryGeometry, {
          layers: pointInteractiveIds,
        });
        if (pointHits.length > 0) {
          const chosen = pointHits[0];
          const props = (chosen.properties ?? {}) as Record<string, unknown>;
          const layerId = props.layerId as LayerId | undefined;
          if (!layerId) return;

          const anchor = getGeometryAnchor(chosen.geometry) ?? [e.lngLat.lng, e.lngLat.lat];
          onSelectFeatureRef.current(
            {
              id: String(props.id ?? chosen.id ?? ''),
              layerId,
              properties: props,
              coordinates: anchor,
            },
            [],
          );
          return;
        }

        // Next check Reference Landmarks (tap to focus & show nearest cycling facilities)
        const landmarkHits = map.queryRenderedFeatures(pointQueryGeometry, {
          layers: landmarkInteractiveIds,
        });
        if (landmarkHits.length > 0) {
          const lm = landmarkHits[0];
          const anchor = getGeometryAnchor(lm.geometry);
          const name = typeof lm.properties?.name === 'string' ? lm.properties.name : '';
          if (anchor && name) {
            onSelectLandmarkRef.current?.({ name, lng: anchor[0], lat: anchor[1] });
            return;
          }
        }

        // Finally check line layers, deduplicating overlapping routes at the tap point
        const lineHits = map.queryRenderedFeatures(e.point, { layers: lineInteractiveIds });
        if (lineHits.length === 0) {
          onSelectFeatureRef.current(null, []);
          return;
        }

        const seen = new Set<string>();
        const uniqueLines: SelectedFeature[] = [];
        for (const hit of lineHits) {
          const props = (hit.properties ?? {}) as Record<string, unknown>;
          const layerId = props.layerId as LayerId | undefined;
          if (!layerId) continue;
          const id = String(props.id ?? hit.id ?? '');
          const key = `${layerId}:${id}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const anchor = getGeometryAnchor(hit.geometry) ?? [e.lngLat.lng, e.lngLat.lat];
          uniqueLines.push({
            id,
            layerId,
            properties: props,
            coordinates: anchor,
          });
          if (uniqueLines.length >= 5) break;
        }

        if (uniqueLines.length === 0) {
          onSelectFeatureRef.current(null, []);
          return;
        }

        onSelectFeatureRef.current(uniqueLines[0], uniqueLines.length > 1 ? uniqueLines : []);
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      mobileMediaQuery?.removeEventListener('change', handleMobileMediaChange);
      uninstallTouchLock();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      hoveredLayersRef.current.clear();
      syncedDataRef.current = {};
      searchMarkerRef.current?.remove();
      userMarkerRef.current?.remove();
      selectedMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync GeoJSON data into MapLibre sources only for layers whose data changed
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const layer of CYCLING_LAYERS) {
      if (layer.isLocalOnly) continue;
      const data = layerData[layer.id];
      if (!data || syncedDataRef.current[layer.id] === data) continue;
      const source = map.getSource(getSourceId(layer.id)) as maplibregl.GeoJSONSource | undefined;
      if (!source) continue;
      source.setData(data);
      syncedDataRef.current[layer.id] = data;
    }
  }, [layerData, mapReady]);

  // Sync layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const layer of CYCLING_LAYERS) {
      const visibility = visibleLayers.has(layer.id) ? 'visible' : 'none';
      for (const subId of getAllSubLayerIds(layer.id)) {
        if (map.getLayer(subId)) {
          map.setLayoutProperty(subId, 'visibility', visibility);
          if (visibility === 'none' && hoveredLayersRef.current.delete(subId)) {
            if (hoveredLayersRef.current.size === 0) {
              map.getCanvas().style.cursor = '';
            }
          }
        }
      }
    }
  }, [visibleLayers, mapReady]);

  // Sync Official Cycle Routes tier filter & "Segregated & traffic-free only" NCN filter
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const subId of getAllSubLayerIds('gcc-cycle-routes')) {
      if (map.getLayer(subId)) {
        map.setFilter(subId, buildGccSubLayerFilter(subId, visibleGccTiers));
      }
    }
    for (const subId of getAllSubLayerIds('sustrans-ncn')) {
      if (map.getLayer(subId)) {
        map.setFilter(subId, segregatedOnly ? SEGREGATED_ONLY_FILTER_NCN : null);
      }
    }
  }, [visibleGccTiers, segregatedOnly, mapReady]);

  const selectedLayerData = selectedFeature ? layerData[selectedFeature.layerId] : undefined;

  // Highlight selected feature: full route line highlight for line layers + marker ring
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    selectedMarkerRef.current?.remove();
    selectedMarkerRef.current = null;

    const highlightSource = map.getSource('selected-route-highlight') as
      | maplibregl.GeoJSONSource
      | undefined;

    if (!selectedFeature) {
      highlightSource?.setData(EMPTY_FC);
      return;
    }

    const color = getFeatureColor(selectedFeature);
    const isLine = LAYER_BY_ID[selectedFeature.layerId]?.geometryType === 'line';

    if (isLine) {
      if (highlightSource) {
        const match = selectedLayerData?.features.find(
          (f) => String(f.properties?.id ?? f.id) === selectedFeature.id,
        );
        highlightSource.setData(
          match ? { type: 'FeatureCollection', features: [match] } : EMPTY_FC,
        );
        if (map.getLayer('selected-route-highlight-line')) {
          map.setPaintProperty('selected-route-highlight-line', 'line-color', color);
        }
      }
      return;
    }

    highlightSource?.setData(EMPTY_FC);

    const el = document.createElement('div');
    if (hasMarkerIcon(selectedFeature.layerId)) {
      el.className =
        'flex h-7 w-7 items-center justify-center rounded-full border-[2.5px] border-white text-white shadow-lg ring-4';
      el.appendChild(createMarkerIconSvgElement(selectedFeature.layerId, 'h-4 w-4'));
    } else {
      el.className = 'h-5 w-5 rounded-full border-[3px] border-white shadow-lg ring-4';
    }
    el.style.backgroundColor = color;
    el.style.setProperty('--tw-ring-color', `color-mix(in srgb, ${color} 30%, transparent)`);
    selectedMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat(selectedFeature.coordinates)
      .addTo(map);
  }, [selectedFeature, selectedLayerData, mapReady]);

  const layoutStateRef = useRef({
    isSidebarOpen,
    hasSelectedFeature: Boolean(selectedFeature),
  });
  layoutStateRef.current = {
    isSidebarOpen,
    hasSelectedFeature: Boolean(selectedFeature),
  };

  // Fly to search / selected / located target, or fit full route bounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;

    if ('bounds' in flyToTarget) {
      const container = map.getContainer();
      const { isSidebarOpen: sidebarOpen, hasSelectedFeature } = layoutStateRef.current;
      const padding = computeFitBoundsPadding(
        container.clientWidth,
        container.clientHeight,
        sidebarOpen,
        hasSelectedFeature,
      );
      map.fitBounds(flyToTarget.bounds, {
        padding,
        maxZoom: flyToTarget.maxZoom ?? 16,
        essential: true,
      });
      return;
    }

    map.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: flyToTarget.zoom ?? 15,
      essential: true,
    });
  }, [flyToTarget]);

  // Show or clear address search marker (matches Glasgow Parking Map)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    searchMarkerRef.current?.remove();
    searchMarkerRef.current = null;

    if (!searchMarker) return;

    const el = document.createElement('div');
    el.className = 'h-5 w-5 rounded-full border-2 border-white shadow-lg ring-4';
    el.style.backgroundColor = PALETTE.searchPin;
    el.style.setProperty(
      '--tw-ring-color',
      `color-mix(in srgb, ${PALETTE.searchPin} 25%, transparent)`,
    );

    searchMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat(searchMarker)
      .addTo(map);
  }, [searchMarker]);

  // Show user geolocation dot (matches Glasgow Parking Map)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userLocation) return;

    const el = document.createElement('div');
    el.className = 'h-5 w-5 rounded-full border-2 border-white shadow-lg ring-4';
    el.style.backgroundColor = PALETTE.userLocation;
    el.style.setProperty(
      '--tw-ring-color',
      `color-mix(in srgb, ${PALETTE.userLocation} 30%, transparent)`,
    );

    userMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map);
  }, [userLocation]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Interactive Map Unavailable
          </h2>
          <p className="mt-1.5 text-base text-slate-600">{webglError}</p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full" aria-label="Glasgow Cycling Map" />;
}
