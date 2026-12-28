import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import type { LayerId } from '../types/cycling';

export type LngLatBoundsTuple = [[number, number], [number, number]];

export interface FitBoundsPadding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface SelectedFeature {
  id: string;
  layerId: LayerId;
  properties: Record<string, unknown>;
  coordinates: [number, number];
}

export interface NearestResult {
  id: string;
  layerId: LayerId;
  name: string;
  distanceMeters: number;
  coordinates: [number, number];
  properties: Record<string, unknown>;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 1000) {
    return `${Math.round(meters / 10) * 10} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function getGeometryAnchor(geometry: Geometry | null | undefined): [number, number] | null {
  if (!geometry) return null;
  if (geometry.type === 'Point') {
    const [lng, lat] = geometry.coordinates;
    return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : null;
  }
  if (geometry.type === 'LineString' && geometry.coordinates.length > 0) {
    const mid = geometry.coordinates[Math.floor(geometry.coordinates.length / 2)];
    return [mid[0], mid[1]];
  }
  if (geometry.type === 'MultiLineString' && geometry.coordinates.length > 0) {
    const first = geometry.coordinates.find((line) => line.length > 0);
    if (!first) return null;
    const mid = first[Math.floor(first.length / 2)];
    return [mid[0], mid[1]];
  }
  if (geometry.type === 'Polygon' && geometry.coordinates[0]?.length > 0) {
    const ring: Position[] = geometry.coordinates[0];
    let sumLng = 0;
    let sumLat = 0;
    for (const pt of ring) {
      sumLng += pt[0];
      sumLat += pt[1];
    }
    return [sumLng / ring.length, sumLat / ring.length];
  }
  return null;
}

function extendBoundsFromCoords(
  coords: unknown,
  state: { minLng: number; minLat: number; maxLng: number; maxLat: number },
): void {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    const lng = coords[0];
    const lat = coords[1];
    if (Number.isFinite(lng) && Number.isFinite(lat)) {
      if (lng < state.minLng) state.minLng = lng;
      if (lng > state.maxLng) state.maxLng = lng;
      if (lat < state.minLat) state.minLat = lat;
      if (lat > state.maxLat) state.maxLat = lat;
    }
    return;
  }
  for (const child of coords) {
    extendBoundsFromCoords(child, state);
  }
}

function extendBoundsFromGeometry(
  geometry: Geometry,
  state: { minLng: number; minLat: number; maxLng: number; maxLat: number },
): void {
  if (geometry.type === 'GeometryCollection') {
    for (const child of geometry.geometries) {
      extendBoundsFromGeometry(child, state);
    }
    return;
  }
  extendBoundsFromCoords(geometry.coordinates, state);
}

/**
 * Computes [[minLng, minLat], [maxLng, maxLat]] for a GeoJSON geometry with
 * non-zero spatial extent (LineString, MultiLineString, Polygon, etc.).
 * Returns null for single points or degenerate geometries.
 */
export function getGeometryBounds(geometry: Geometry | null | undefined): LngLatBoundsTuple | null {
  if (!geometry || geometry.type === 'Point') return null;
  const state = {
    minLng: Infinity,
    minLat: Infinity,
    maxLng: -Infinity,
    maxLat: -Infinity,
  };
  extendBoundsFromGeometry(geometry, state);
  if (
    !Number.isFinite(state.minLng) ||
    !Number.isFinite(state.minLat) ||
    !Number.isFinite(state.maxLng) ||
    !Number.isFinite(state.maxLat)
  ) {
    return null;
  }
  if (state.minLng === state.maxLng && state.minLat === state.maxLat) {
    return null;
  }
  return [
    [state.minLng, state.minLat],
    [state.maxLng, state.maxLat],
  ];
}

/**
 * Computes responsive MapLibre fitBounds padding that keeps a framed route
 * clear of the floating sidebar, search bar, legend pill, and detail panel.
 */
export function computeFitBoundsPadding(
  containerWidth: number,
  containerHeight: number,
  isSidebarOpen: boolean,
  hasSelectedFeature: boolean,
): FitBoundsPadding {
  const w = Math.max(0, containerWidth);
  const h = Math.max(0, containerHeight);

  let top: number;
  let bottom: number;
  let left: number;
  let right: number;

  if (w >= 768) {
    top = 88;
    bottom = 76;
    left = isSidebarOpen ? 368 : 48;
    right = hasSelectedFeature ? 424 : 48;

    // On narrower desktop/tablet widths, keep at least 240px horizontal span for the route
    if (left + right > w - 240) {
      right = hasSelectedFeature ? Math.max(48, Math.min(right, w - left - 240)) : 48;
    }
  } else {
    top = 80;
    left = 28;
    right = 28;
    bottom = hasSelectedFeature ? Math.min(Math.round(h * 0.45), 320) : 64;
  }

  // Final safety clamp so padding never leaves less than 120px of usable viewport
  const maxHorizontal = Math.max(0, w - 120);
  if (left + right > maxHorizontal && left + right > 0) {
    const scale = maxHorizontal / (left + right);
    left = Math.floor(left * scale);
    right = Math.floor(right * scale);
  }

  const maxVertical = Math.max(0, h - 120);
  if (top + bottom > maxVertical && top + bottom > 0) {
    const scale = maxVertical / (top + bottom);
    top = Math.floor(top * scale);
    bottom = Math.floor(bottom * scale);
  }

  return { top, bottom, left, right };
}

export function buildCyclingDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}&travelmode=bicycling`;
}

export function findNearestInCollection(
  origin: { lng: number; lat: number },
  layerId: LayerId,
  collection: FeatureCollection | undefined,
  predicate?: (feature: Feature) => boolean,
): NearestResult | null {
  if (!collection?.features?.length) return null;

  let best: NearestResult | null = null;
  for (const feature of collection.features) {
    if (predicate && !predicate(feature)) continue;
    const anchor = getGeometryAnchor(feature.geometry);
    if (!anchor) continue;
    const dist = haversineMeters(origin.lat, origin.lng, anchor[1], anchor[0]);
    if (!best || dist < best.distanceMeters) {
      const props = (feature.properties ?? {}) as Record<string, unknown>;
      best = {
        id: String(props.id ?? feature.id ?? ''),
        layerId,
        name: String(props.name ?? 'Unnamed feature'),
        distanceMeters: dist,
        coordinates: anchor,
        properties: props,
      };
    }
  }
  return best;
}
