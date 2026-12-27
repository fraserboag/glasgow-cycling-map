import { describe, expect, it } from 'vitest';
import type { FeatureCollection } from 'geojson';
import {
  buildCyclingDirectionsUrl,
  findNearestInCollection,
  formatDistance,
  getGeometryAnchor,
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
});
