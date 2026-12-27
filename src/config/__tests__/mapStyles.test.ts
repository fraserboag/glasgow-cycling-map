import { describe, expect, it } from 'vitest';
import { ALL_GCC_ROUTE_TIERS, LAYER_BY_ID } from '../layers';
import {
  CARTO_VOYAGER_SEMIBOLD_FONT_STACK,
  LINE_LAYER_ORDER,
  POINT_LAYER_ORDER,
  buildGccTierFilter,
  buildOrderedLineLayerSpecs,
  buildPointLayerSpecs,
  findFirstBasemapLabelLayerId,
  getFeatureColor,
  getPointMarkerImageId,
  resolveBasemapLabelFontStack,
} from '../mapStyles';
import { MARKER_ICON_GLYPHS, hasMarkerIcon } from '../markerIcons';
import { PALETTE } from '../palette';
import type { GccRouteTier } from '../../types/cycling';

describe('buildGccTierFilter', () => {
  it('returns null when all 4 tiers are enabled', () => {
    expect(buildGccTierFilter(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS))).toBeNull();
  });

  it('returns an "in" filter expression when a subset of tiers is enabled', () => {
    expect(buildGccTierFilter(new Set<GccRouteTier>(['segregated', 'traffic-free']))).toEqual([
      'in',
      ['get', 'tier'],
      ['literal', ['segregated', 'traffic-free']],
    ]);
  });

  it('returns a single-tier filter when only one tier is enabled', () => {
    expect(buildGccTierFilter(new Set<GccRouteTier>(['quietway']))).toEqual([
      'in',
      ['get', 'tier'],
      ['literal', ['quietway']],
    ]);
  });

  it('returns an empty literal filter when no tiers are enabled', () => {
    expect(buildGccTierFilter(new Set<GccRouteTier>())).toEqual([
      'in',
      ['get', 'tier'],
      ['literal', []],
    ]);
  });
});

describe('buildOrderedLineLayerSpecs', () => {
  it('places all casings before all coloured lines and all hit layers last', () => {
    const specs = buildOrderedLineLayerSpecs(LINE_LAYER_ORDER);
    const count = LINE_LAYER_ORDER.length;
    expect(specs).toHaveLength(count * 3);

    const casingIds = specs.slice(0, count).map((s) => s.id);
    const lineIds = specs.slice(count, count * 2).map((s) => s.id);
    const hitIds = specs.slice(count * 2).map((s) => s.id);

    expect(casingIds).toEqual(LINE_LAYER_ORDER.map((id) => `layer-${id}-casing`));
    expect(lineIds).toEqual(LINE_LAYER_ORDER.map((id) => `layer-${id}-line`));
    expect(hitIds).toEqual(LINE_LAYER_ORDER.map((id) => `layer-${id}-hit`));
  });
});

describe('findFirstBasemapLabelLayerId', () => {
  it('returns the first non-oneway symbol layer after all road and bridge layers', () => {
    const layers = [
      { id: 'background', type: 'background' },
      { id: 'watername_ocean', type: 'symbol' },
      { id: 'road_mot_fill_noramp', type: 'line' },
      { id: 'road_oneway', type: 'symbol' },
      { id: 'bridge_mot_fill', type: 'line' },
      { id: 'roadname_minor', type: 'symbol' },
      { id: 'roadname_major', type: 'symbol' },
    ];
    expect(findFirstBasemapLabelLayerId(layers)).toBe('roadname_minor');
  });

  it('returns undefined when no label symbol layers exist after roads', () => {
    expect(
      findFirstBasemapLabelLayerId([
        { id: 'watername_ocean', type: 'symbol' },
        { id: 'road_minor_fill', type: 'line' },
      ]),
    ).toBeUndefined();
    expect(findFirstBasemapLabelLayerId([{ id: 'background', type: 'background' }])).toBeUndefined();
    expect(findFirstBasemapLabelLayerId(undefined)).toBeUndefined();
  });
});

describe('getFeatureColor', () => {
  it('returns tier-specific colours for Official Cycle Routes', () => {
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: { tier: 'segregated' } })).toBe(
      PALETTE.cycleSegregated,
    );
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: { tier: 'traffic-free' } })).toBe(
      PALETTE.cycleTrafficFree,
    );
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: { tier: 'on-road' } })).toBe(
      PALETTE.cycleOnRoad,
    );
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: { tier: 'quietway' } })).toBe(
      PALETTE.cycleQuietway,
    );
  });

  it('falls back to segregated teal when an Official Cycle Route has an unknown or missing tier', () => {
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: {} })).toBe(
      PALETTE.cycleSegregated,
    );
    expect(getFeatureColor({ layerId: 'gcc-cycle-routes', properties: { tier: 'other' } })).toBe(
      PALETTE.cycleSegregated,
    );
  });

  it('returns the layer colour for other route and point layers', () => {
    expect(getFeatureColor({ layerId: 'sustrans-ncn', properties: { tier: 'traffic-free' } })).toBe(
      PALETTE.ncnRoute,
    );
    expect(getFeatureColor({ layerId: 'city-ways', properties: {} })).toBe(PALETTE.cityWay);
    expect(getFeatureColor({ layerId: 'core-paths', properties: {} })).toBe(PALETTE.corePath);
    expect(getFeatureColor({ layerId: 'gritted-cycleways', properties: {} })).toBe(
      PALETTE.grittedCycleway,
    );
    expect(getFeatureColor({ layerId: 'streets-20mph', properties: {} })).toBe(
      PALETTE.streets20mph,
    );
    expect(getFeatureColor({ layerId: 'subway-stations', properties: {} })).toBe(
      PALETTE.subwayStation,
    );
  });
});

describe('point marker icons', () => {
  it('defines a shared icon glyph for every point layer', () => {
    for (const layerId of POINT_LAYER_ORDER) {
      expect(hasMarkerIcon(layerId)).toBe(true);
      expect(MARKER_ICON_GLYPHS[layerId].elements.length).toBeGreaterThan(0);
    }
  });

  it('builds symbol layers referencing the registered marker icon image for all point layers', () => {
    for (const layerId of POINT_LAYER_ORDER) {
      const specs = buildPointLayerSpecs(layerId);
      const isClustered = Boolean(LAYER_BY_ID[layerId].clustered);
      const markerSpec = specs.find((s) =>
        isClustered ? s.id === `layer-${layerId}-unclustered` : s.id === `layer-${layerId}-points`,
      );
      expect(markerSpec?.type).toBe('symbol');
      if (markerSpec?.type === 'symbol') {
        expect(markerSpec.layout?.['icon-image']).toBe(getPointMarkerImageId(layerId));
        expect(markerSpec.layout?.['icon-allow-overlap']).toBe(true);
      }
    }
  });

  it('uses the Carto Voyager font stack for clustered count labels and supports custom font overrides', () => {
    const defaultSpecs = buildPointLayerSpecs('bike-parking');
    const countSpec = defaultSpecs.find((s) => s.id === 'layer-bike-parking-cluster-count');
    expect(countSpec?.type).toBe('symbol');
    if (countSpec?.type === 'symbol') {
      expect(countSpec.layout?.['text-font']).toEqual(CARTO_VOYAGER_SEMIBOLD_FONT_STACK);
    }

    const customFont = ['Custom Bold', 'Noto Sans Regular'];
    const customSpecs = buildPointLayerSpecs('bike-parking', customFont);
    const customCountSpec = customSpecs.find((s) => s.id === 'layer-bike-parking-cluster-count');
    expect(customCountSpec?.type).toBe('symbol');
    if (customCountSpec?.type === 'symbol') {
      expect(customCountSpec.layout?.['text-font']).toEqual(customFont);
    }
  });
});

describe('resolveBasemapLabelFontStack', () => {
  it('prefers a non-italic semibold/bold font stack from the loaded basemap style', () => {
    const layers = [
      {
        type: 'symbol',
        layout: {
          'text-font': ['Montserrat Medium', 'Open Sans Regular', 'Noto Sans Regular'],
        },
      },
      {
        type: 'symbol',
        layout: {
          'text-font': ['Montserrat SemiBold Italic', 'Open Sans Italic', 'Noto Sans Regular'],
        },
      },
      {
        type: 'symbol',
        layout: {
          'text-font': ['Montserrat SemiBold', 'Open Sans Bold', 'Noto Sans Regular'],
        },
      },
    ];
    expect(resolveBasemapLabelFontStack(layers)).toEqual([
      'Montserrat SemiBold',
      'Open Sans Bold',
      'Noto Sans Regular',
    ]);
  });

  it('falls back to a non-italic stack when no semibold/bold stack exists', () => {
    const layers = [
      {
        type: 'symbol',
        layout: {
          'text-font': ['Montserrat Regular Italic', 'Open Sans Italic'],
        },
      },
      {
        type: 'symbol',
        layout: {
          'text-font': ['Montserrat Medium', 'Open Sans Regular'],
        },
      },
    ];
    expect(resolveBasemapLabelFontStack(layers)).toEqual(['Montserrat Medium', 'Open Sans Regular']);
  });

  it('falls back to CARTO_VOYAGER_SEMIBOLD_FONT_STACK when style has no symbol font stacks', () => {
    expect(resolveBasemapLabelFontStack(undefined)).toEqual(CARTO_VOYAGER_SEMIBOLD_FONT_STACK);
    expect(resolveBasemapLabelFontStack([{ type: 'background' }])).toEqual(
      CARTO_VOYAGER_SEMIBOLD_FONT_STACK,
    );
  });
});
