import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import type { LayerId } from '../types/cycling';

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
