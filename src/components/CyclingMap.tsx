import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { GLASGOW_LANDMARKS_GEOJSON } from '../config/landmarks';
import {
  GLASGOW_MAX_BOUNDS,
  GLASGOW_MAX_ZOOM,
  GLASGOW_MIN_ZOOM,
  GLASGOW_MOBILE_MIN_ZOOM,
  getDefaultViewport,
  isMobileViewport,
} from '../config/layers';
import { PALETTE } from '../config/palette';
import { installExclusiveTouchZoomRotate } from '../utils/touchGestureLock';

export const CARTO_VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

interface CyclingMapProps {
  focusPoint: { lng: number; lat: number; zoom?: number; label?: string } | null;
  userLocation: { lng: number; lat: number } | null;
}

export function CyclingMap({ focusPoint, userLocation }: CyclingMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const searchMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const mobile = isMobileViewport();
    const { center, zoom } = getDefaultViewport(mobile);

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: CARTO_VOYAGER_STYLE,
      center,
      zoom,
      minZoom: mobile ? GLASGOW_MOBILE_MIN_ZOOM : GLASGOW_MIN_ZOOM,
      maxZoom: GLASGOW_MAX_ZOOM,
      maxBounds: GLASGOW_MAX_BOUNDS,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: '© OpenStreetMap contributors, © CARTO',
      }),
      'bottom-right',
    );

    const uninstallTouchLock = installExclusiveTouchZoomRotate(map);

    map.on('load', () => {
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
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Regular'],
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
    });

    mapRef.current = map;

    return () => {
      uninstallTouchLock();
      searchMarkerRef.current?.remove();
      userMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    searchMarkerRef.current?.remove();
    searchMarkerRef.current = null;

    if (!focusPoint) return;

    searchMarkerRef.current = new maplibregl.Marker({ color: PALETTE.searchPin })
      .setLngLat([focusPoint.lng, focusPoint.lat])
      .addTo(map);

    map.flyTo({
      center: [focusPoint.lng, focusPoint.lat],
      zoom: focusPoint.zoom ?? 15,
      essential: true,
    });
  }, [focusPoint]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userLocation) return;

    userMarkerRef.current = new maplibregl.Marker({ color: PALETTE.userLocation })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map);

    map.flyTo({
      center: [userLocation.lng, userLocation.lat],
      zoom: 14.8,
      essential: true,
    });
  }, [userLocation]);

  return <div ref={containerRef} className="h-full w-full" aria-label="Glasgow Cycling Map" />;
}
