import { describe, expect, it } from 'vitest';
import type { FeatureCollection } from 'geojson';
import {
  buildCyclingDirectionsUrl,
  computeFitBoundsPadding,
  findNearestInCollection,
  formatDistance,
  getGeometryAnchor,
  getGeometryBounds,
  haversineMeters,
} from '../geometry';

describe('geometry utilities', () => {
  it('computes realistic Glasgow distances', () => {
    // George Square to Glasgow Central (~600m)
    const d = haversineMeters(55.8611, -4.25, 55.8591, -4.2581);
    expect(d).toBeGreaterThan(450);
    expect(d).toBeLessThan(700);
  });

  it('formats distances cleanly', () => {
    expect(formatDistance(142)).toBe('140 m');
    expect(formatDistance(1460)).toBe('1.5 km');
  });

  it('extracts anchors for points and linestrings', () => {
    expect(getGeometryAnchor({ type: 'Point', coordinates: [-4.25, 55.86] })).toEqual([
      -4.25, 55.86,
    ]);
    expect(
      getGeometryAnchor({
        type: 'LineString',
        coordinates: [
          [-4.26, 55.85],
          [-4.25, 55.86],
          [-4.24, 55.87],
        ],
      }),
    ).toEqual([-4.25, 55.86]);
  });

  it('builds cycling-mode Google Maps directions URLs', () => {
    expect(buildCyclingDirectionsUrl(55.8611, -4.25)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=55.861100,-4.250000&travelmode=bicycling',
    );
  });

  it('finds the nearest feature in a GeoJSON collection', () => {
    const fc: FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'far',
          geometry: { type: 'Point', coordinates: [-4.3, 55.87] },
          properties: { id: 'far', name: 'Far Station' },
        },
        {
          type: 'Feature',
          id: 'near',
          geometry: { type: 'Point', coordinates: [-4.251, 55.861] },
          properties: { id: 'near', name: 'Near Station' },
        },
      ],
    };

    const nearest = findNearestInCollection({ lng: -4.25, lat: 55.861 }, 'repair-stations', fc);
    expect(nearest?.id).toBe('near');
    expect(nearest?.name).toBe('Near Station');
    expect(nearest?.distanceMeters).toBeLessThan(150);
  });

  it('computes bounding boxes for multi-coordinate routes and returns null for points', () => {
    expect(getGeometryBounds({ type: 'Point', coordinates: [-4.25, 55.86] })).toBeNull();
    expect(
      getGeometryBounds({
        type: 'LineString',
        coordinates: [
          [-4.25, 55.86],
          [-4.25, 55.86],
        ],
      }),
    ).toBeNull();
    expect(
      getGeometryBounds({
        type: 'MultiLineString',
        coordinates: [
          [
            [-4.3, 55.85],
            [-4.26, 55.87],
          ],
          [
            [-4.26, 55.87],
            [-4.22, 55.86],
          ],
        ],
      }),
    ).toEqual([
      [-4.3, 55.85],
      [-4.22, 55.87],
    ]);
  });

  it('computes responsive fitBounds padding that clears desktop overlays and clamps safely', () => {
    const desktop = computeFitBoundsPadding(1440, 900, true, true);
    expect(desktop.left).toBeGreaterThanOrEqual(336);
    expect(desktop.right).toBeGreaterThanOrEqual(384);
    expect(desktop.left + desktop.right).toBeLessThan(1440 - 240);

    const mobile = computeFitBoundsPadding(390, 844, false, true);
    expect(mobile.left).toBe(28);
    expect(mobile.right).toBe(28);
    expect(mobile.bottom).toBeGreaterThanOrEqual(240);
    expect(mobile.top + mobile.bottom).toBeLessThan(844 - 120);

    const tiny = computeFitBoundsPadding(200, 200, true, true);
    expect(tiny.left + tiny.right).toBeLessThanOrEqual(80);
    expect(tiny.top + tiny.bottom).toBeLessThanOrEqual(80);
  });
});
