import { describe, expect, it } from 'vitest';
import { simplifyGeometry, simplifyLineCoords } from '../../../lib/cyclingLayers.mjs';

describe('cyclingLayers geometry simplification', () => {
  it('removes collinear intermediate points while preserving endpoints', () => {
    const straightLine = [
      [-4.26, 55.86],
      [-4.258, 55.86],
      [-4.256, 55.86],
      [-4.254, 55.86],
      [-4.25, 55.86],
    ];

    const simplified = simplifyLineCoords(straightLine, 1.5);
    expect(simplified).toEqual([
      [-4.26, 55.86],
      [-4.25, 55.86],
    ]);
  });

  it('preserves corners that deviate beyond the metre tolerance', () => {
    // 0.001 deg lat is ~111m deviation, well above 1.5m tolerance
    const bend = [
      [-4.26, 55.86],
      [-4.255, 55.861],
      [-4.25, 55.86],
    ];

    const simplified = simplifyLineCoords(bend, 1.5);
    expect(simplified).toEqual(bend);
  });

  it('simplifies MultiLineString geometries and leaves Point geometries unchanged', () => {
    const multi = simplifyGeometry(
      {
        type: 'MultiLineString',
        coordinates: [
          [
            [-4.26, 55.86],
            [-4.255, 55.86],
            [-4.25, 55.86],
          ],
        ],
      },
      1.5,
    );
    expect(multi).toEqual({
      type: 'MultiLineString',
      coordinates: [
        [
          [-4.26, 55.86],
          [-4.25, 55.86],
        ],
      ],
    });

    const pt = { type: 'Point' as const, coordinates: [-4.25, 55.86] };
    expect(simplifyGeometry(pt, 1.5)).toEqual(pt);
  });
});
