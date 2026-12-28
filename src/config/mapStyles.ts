import type maplibregl from 'maplibre-gl';
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl';
import { ALL_GCC_ROUTE_TIERS, LAYER_BY_ID } from './layers';
import {
  MARKER_ICON_GLYPHS,
  drawMarkerIconGlyph,
  hasMarkerIcon,
  type PointLayerId,
} from './markerIcons';
import { BASEMAP_PALETTE, PALETTE } from './palette';
import type { GccRouteTier, LayerId } from '../types/cycling';
import type { SelectedFeature } from '../utils/geometry';

/**
 * Render ordering from bottom → top on Carto Voyager:
 *  1. Low-priority background & path layers (20mph streets, core paths)
 *  2. Named corridor overlays (City Ways, Sustrans NCN) — rendered as wide
 *     translucent outer halos + route labels beneath GCC Cycle Routes so they
 *     frame corridors without obscuring underlying segregation quality
 *  3. Primary figure: GCC Official Cycle Routes (dashed on-road/mixed beneath
 *     bold solid segregated/traffic-free safe spine)
 *  4. Subtle winter gritted attribute overlay
 *  5. Clustered point layers (bike parking, bike hangars, public toilets)
 *  6. High-priority point pins (rail, subway, repair, bike shops, water, murals)
 *  7. Reference Glasgow landmarks
 */
export const LINE_LAYER_ORDER: LayerId[] = [
  'streets-20mph',
  'core-paths',
  'city-ways',
  'sustrans-ncn',
  'gcc-cycle-routes',
  'gritted-cycleways',
];

export const POINT_LAYER_ORDER: PointLayerId[] = [
  'public-toilets',
  'bike-parking',
  'bike-hangars',
  'drinking-water',
  'mural-trail',
  'bike-shops',
  'repair-stations',
  'rail-stations',
  'subway-stations',
];

export function getPointMarkerImageId(layerId: LayerId): string {
  return `marker-${layerId}`;
}

/**
 * Draws a composite circular map pin (soft drop shadow + crisp white ring with hairline
 * edge + colored disc + centered white icon glyph) onto a 96x96 offscreen canvas (pixelRatio 3).
 * Matches Glasgow Parking Map's atomic coin-stacking badge renderer.
 */
function createBadgePinImageData(
  fillColor: string,
  iconBox: number,
  drawGlyph: (ctx: CanvasRenderingContext2D) => void,
): ImageData | null {
  if (typeof document === 'undefined') return null;
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const center = size / 2;
  const outerRadius = 39;
  const innerRadius = 33.5;

  // Grounded white outer disc with soft shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2.5;
  ctx.beginPath();
  ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Subtle hairline outer stroke so pins remain distinct on light roads and when stacked
  ctx.beginPath();
  ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.stroke();

  // Colored inner disc
  ctx.beginPath();
  ctx.arc(center, center, innerRadius, 0, Math.PI * 2);
  ctx.fillStyle = fillColor;
  ctx.fill();

  // Centered white glyph (drawn in a 24x24 viewBox)
  const offset = (size - iconBox) / 2;
  ctx.save();
  ctx.translate(offset, offset);
  ctx.scale(iconBox / 24, iconBox / 24);
  drawGlyph(ctx);
  ctx.restore();

  return ctx.getImageData(0, 0, size, size);
}

/**
 * Registers high-DPI composite circular badge icons for every point layer on the MapLibre instance.
 */
export function registerPointMarkerImages(map: maplibregl.Map): void {
  for (const layerId of POINT_LAYER_ORDER) {
    const imageId = getPointMarkerImageId(layerId);
    if (map.hasImage(imageId)) continue;
    const config = LAYER_BY_ID[layerId];
    const glyph = MARKER_ICON_GLYPHS[layerId];
    if (!config || !glyph) continue;

    const imageData = createBadgePinImageData(config.color, glyph.canvasIconBox, (ctx) => {
      drawMarkerIconGlyph(ctx, layerId);
    });
    if (imageData) {
      map.addImage(imageId, imageData, { pixelRatio: 3 });
    }
  }
}

const GCC_TIER_COLOR_BY_ID: Record<GccRouteTier, string> = {
  segregated: PALETTE.cycleSegregated,
  'traffic-free': PALETTE.cycleTrafficFree,
  'on-road': PALETTE.cycleOnRoad,
  quietway: PALETTE.cycleQuietway,
};

/**
 * Resolves the map display colour for a selected feature (route or point),
 * matching per-tier styling on Official Cycle Routes and layer colours elsewhere.
 */
export function getFeatureColor(
  feature: Pick<SelectedFeature, 'layerId' | 'properties'>,
): string {
  if (feature.layerId === 'gcc-cycle-routes') {
    const tier = feature.properties.tier as GccRouteTier | undefined;
    if (tier && tier in GCC_TIER_COLOR_BY_ID) {
      return GCC_TIER_COLOR_BY_ID[tier];
    }
    return PALETTE.cycleSegregated;
  }
  return LAYER_BY_ID[feature.layerId]?.color ?? PALETTE.brand;
}

export const GCC_TIER_COLOR_EXPRESSION: ExpressionSpecification = [
  'match',
  ['get', 'tier'],
  'segregated',
  PALETTE.cycleSegregated,
  'traffic-free',
  PALETTE.cycleTrafficFree,
  'on-road',
  PALETTE.cycleOnRoad,
  'quietway',
  PALETTE.cycleQuietway,
  PALETTE.cycleSegregated,
];

export const SEGREGATED_ONLY_FILTER_GCC: ExpressionSpecification = [
  'in',
  ['get', 'tier'],
  ['literal', ['segregated', 'traffic-free']],
];

export const SEGREGATED_ONLY_FILTER_NCN: ExpressionSpecification = [
  '==',
  ['get', 'tier'],
  'traffic-free',
];

export const GCC_PRIMARY_TIERS: readonly GccRouteTier[] = ['segregated', 'traffic-free'];
export const GCC_SECONDARY_TIERS: readonly GccRouteTier[] = ['on-road', 'quietway'];

export function buildGccTierFilter(
  visibleTiers: ReadonlySet<GccRouteTier>,
): ExpressionSpecification | null {
  if (visibleTiers.size === ALL_GCC_ROUTE_TIERS.length) {
    return null;
  }
  return ['in', ['get', 'tier'], ['literal', Array.from(visibleTiers)]];
}

/**
 * Returns the MapLibre filter expression for a specific `gcc-cycle-routes` sub-layer:
 *  - `layer-gcc-cycle-routes-line` renders only active primary (segregated & traffic-free) tiers
 *  - `layer-gcc-cycle-routes-line-secondary` renders only active secondary (on-road & mixed) tiers
 *  - `casing` and `hit` render all active tiers
 */
export function buildGccSubLayerFilter(
  subLayerId: string,
  visibleTiers: ReadonlySet<GccRouteTier>,
): ExpressionSpecification | null {
  if (subLayerId === 'layer-gcc-cycle-routes-line') {
    const active = GCC_PRIMARY_TIERS.filter((t) => visibleTiers.has(t));
    return ['in', ['get', 'tier'], ['literal', active]];
  }
  if (subLayerId === 'layer-gcc-cycle-routes-line-secondary') {
    const active = GCC_SECONDARY_TIERS.filter((t) => visibleTiers.has(t));
    return ['in', ['get', 'tier'], ['literal', active]];
  }
  return buildGccTierFilter(visibleTiers);
}

export function getSourceId(layerId: LayerId): string {
  return `src-${layerId}`;
}

export function getInteractiveMapLayerIds(layerId: LayerId): string[] {
  const config = LAYER_BY_ID[layerId];
  if (!config || layerId === 'landmarks') return [];
  if (config.geometryType === 'line') {
    return [`layer-${layerId}-hit`];
  }
  if (config.clustered) {
    return [`layer-${layerId}-unclustered`];
  }
  return [`layer-${layerId}-points`];
}

export function getAllSubLayerIds(layerId: LayerId): string[] {
  if (layerId === 'landmarks') {
    return ['glasgow-landmarks-dots', 'glasgow-landmarks-labels'];
  }
  const config = LAYER_BY_ID[layerId];
  if (!config) return [];
  if (layerId === 'gcc-cycle-routes') {
    return [
      'layer-gcc-cycle-routes-casing',
      'layer-gcc-cycle-routes-line-secondary',
      'layer-gcc-cycle-routes-line',
      'layer-gcc-cycle-routes-hit',
    ];
  }
  if (layerId === 'sustrans-ncn' || layerId === 'city-ways') {
    return [
      `layer-${layerId}-casing`,
      `layer-${layerId}-line`,
      `layer-${layerId}-hit`,
      `layer-${layerId}-label`,
    ];
  }
  if (config.geometryType === 'line') {
    return [`layer-${layerId}-casing`, `layer-${layerId}-line`, `layer-${layerId}-hit`];
  }
  if (config.clustered) {
    return [
      `layer-${layerId}-clusters`,
      `layer-${layerId}-cluster-count`,
      `layer-${layerId}-unclustered`,
    ];
  }
  return [`layer-${layerId}-points`];
}

export function buildLineLayerSpecs(
  layerId: LayerId,
  textFont: string[] = CARTO_VOYAGER_SEMIBOLD_FONT_STACK,
): LayerSpecification[] {
  const config = LAYER_BY_ID[layerId];
  const source = getSourceId(layerId);
  const visibility = config.defaultVisible ? 'visible' : 'none';

  const isGcc = layerId === 'gcc-cycle-routes';
  const isNcn = layerId === 'sustrans-ncn';
  const isCityWay = layerId === 'city-ways';
  const isCorridorOverlay = isNcn || isCityWay;
  const is20mph = layerId === 'streets-20mph';
  const isGritted = layerId === 'gritted-cycleways';
  const isCorePath = layerId === 'core-paths';

  if (isGcc) {
    const isPrimaryTier: ExpressionSpecification = [
      'in',
      ['get', 'tier'],
      ['literal', ['segregated', 'traffic-free']],
    ];

    const gccCasingWidth: ExpressionSpecification = [
      'interpolate',
      ['linear'],
      ['zoom'],
      11,
      ['case', isPrimaryTier, 3.4, 1.8],
      12.5,
      ['case', isPrimaryTier, 4.8, 2.6],
      14,
      ['case', isPrimaryTier, 6.8, 3.8],
      17,
      ['case', isPrimaryTier, 10.2, 6.0],
    ];

    const gccCasingOpacity: ExpressionSpecification = [
      'interpolate',
      ['linear'],
      ['zoom'],
      11,
      ['case', isPrimaryTier, 0.72, 0.25],
      13,
      ['case', isPrimaryTier, 0.9, 0.45],
      15,
      ['case', isPrimaryTier, 0.95, 0.65],
    ];

    return [
      {
        id: 'layer-gcc-cycle-routes-casing',
        type: 'line',
        source,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility,
        },
        paint: {
          'line-color': PALETTE.lineCasing,
          'line-width': gccCasingWidth,
          'line-opacity': gccCasingOpacity,
        },
      },
      {
        id: 'layer-gcc-cycle-routes-line-secondary',
        type: 'line',
        source,
        filter: ['in', ['get', 'tier'], ['literal', [...GCC_SECONDARY_TIERS]]],
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility,
        },
        paint: {
          'line-color': GCC_TIER_COLOR_EXPRESSION,
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.1, 12.5, 1.6, 14, 2.4, 17, 4.0],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.55, 13.5, 0.72, 15.5, 0.85],
          'line-dasharray': [2.2, 1.8],
        },
      },
      {
        id: 'layer-gcc-cycle-routes-line',
        type: 'line',
        source,
        filter: ['in', ['get', 'tier'], ['literal', [...GCC_PRIMARY_TIERS]]],
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility,
        },
        paint: {
          'line-color': GCC_TIER_COLOR_EXPRESSION,
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.2, 12.5, 3.2, 14, 4.6, 17, 7.2],
          'line-opacity': 0.96,
        },
      },
      {
        id: 'layer-gcc-cycle-routes-hit',
        type: 'line',
        source,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility,
        },
        paint: {
          'line-color': '#000000',
          'line-width': 16,
          'line-opacity': 0,
        },
      },
    ];
  }

  const lineWidth: ExpressionSpecification = is20mph
    ? ['interpolate', ['linear'], ['zoom'], 11, 0.8, 12.5, 1.2, 14, 1.8, 17, 3.0]
    : isGritted
      ? ['interpolate', ['linear'], ['zoom'], 11, 1.1, 12.5, 1.7, 14, 2.5, 17, 4.2]
      : isCorridorOverlay
        ? ['interpolate', ['linear'], ['zoom'], 11, 1.5, 12.5, 2.2, 14, 3.2, 17, 5.0]
        : ['interpolate', ['linear'], ['zoom'], 11, 1.2, 12.5, 1.8, 14, 2.6, 17, 4.4];

  // Corridor overlays (NCN & City Ways) use an opaque soft-tint outer border in their
  // casing slot so they frame GCC Cycle Routes cleanly without obscuring segregation
  // colours AND without translucent alpha-blending blobs at segment joints/crossings.
  const casingColor = isNcn
    ? PALETTE.ncnHalo
    : isCityWay
      ? PALETTE.cityWayHalo
      : PALETTE.lineCasing;

  const casingWidth: ExpressionSpecification = isCorridorOverlay
    ? ['interpolate', ['linear'], ['zoom'], 11, 5.2, 12.5, 7.2, 14, 10.0, 17, 14.4]
    : is20mph
      ? ['interpolate', ['linear'], ['zoom'], 11, 1.2, 12.5, 1.8, 14, 2.6, 17, 4.2]
      : isGritted
        ? ['interpolate', ['linear'], ['zoom'], 11, 1.8, 12.5, 2.6, 14, 3.8, 17, 6.0]
        : ['interpolate', ['linear'], ['zoom'], 11, 1.8, 12.5, 2.8, 14, 4.2, 17, 6.6];

  const casingOpacity: number | ExpressionSpecification = isCorridorOverlay
    ? 1
    : is20mph
      ? ['interpolate', ['linear'], ['zoom'], 11, 0.2, 13, 0.32]
      : isGritted
        ? ['interpolate', ['linear'], ['zoom'], 11, 0.35, 13, 0.5]
        : ['interpolate', ['linear'], ['zoom'], 11, 0.45, 13, 0.72, 15, 0.85];

  const linePaint: Record<string, unknown> = {
    'line-color': config.color,
    'line-width': lineWidth,
    'line-opacity': is20mph ? 0.48 : isGritted ? 0.78 : isCorePath ? 0.78 : 1,
  };

  if (isGritted) {
    linePaint['line-dasharray'] = [2.5, 2.0];
  } else if (is20mph) {
    linePaint['line-dasharray'] = [1.5, 2.0];
  } else if (isCorePath) {
    linePaint['line-dasharray'] = [3.0, 1.5];
  }

  const specs: LayerSpecification[] = [
    {
      id: `layer-${layerId}-casing`,
      type: 'line',
      source,
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
        visibility,
      },
      paint: {
        'line-color': casingColor,
        'line-width': casingWidth,
        'line-opacity': casingOpacity,
      },
    },
    {
      id: `layer-${layerId}-line`,
      type: 'line',
      source,
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
        visibility,
      },
      paint: linePaint as LayerSpecification extends { type: 'line'; paint?: infer P } ? P : never,
    },
    {
      id: `layer-${layerId}-hit`,
      type: 'line',
      source,
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
        visibility,
      },
      paint: {
        'line-color': '#000000',
        'line-width': 16,
        'line-opacity': 0,
      },
    },
  ];

  if (isCorridorOverlay) {
    specs.push({
      id: `layer-${layerId}-label`,
      type: 'symbol',
      source,
      minzoom: isNcn ? 12 : 12.5,
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': isNcn ? 320 : 380,
        'text-field': isNcn ? ['coalesce', ['get', 'routeRef'], ['get', 'name']] : ['get', 'name'],
        'text-font': textFont,
        'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 15, 11.5],
        'text-max-angle': 30,
        'text-padding': 4,
        visibility,
      },
      paint: {
        'text-color': config.color,
        'text-halo-color': 'rgba(255, 255, 255, 0.96)',
        'text-halo-width': 2.0,
      },
    });
  }

  return specs;
}

/**
 * Builds all line layer specs grouped by rendering pass:
 *   1. All casings & translucent corridor halos (bottom → top)
 *   2. All coloured route lines (bottom → top, with secondary tiers before primary)
 *   3. All transparent tap hit-targets (bottom → top)
 *   4. All corridor route labels (NCN shields & City Way names)
 *
 * Grouping casings/halos below all lines prevents an upper route layer's white casing
 * from punching gaps over a lower route layer's coloured line where routes overlap.
 */
export function buildOrderedLineLayerSpecs(
  layerOrder: readonly LayerId[] = LINE_LAYER_ORDER,
  textFont: string[] = CARTO_VOYAGER_SEMIBOLD_FONT_STACK,
): LayerSpecification[] {
  const casings: LayerSpecification[] = [];
  const lines: LayerSpecification[] = [];
  const hits: LayerSpecification[] = [];
  const labels: LayerSpecification[] = [];

  for (const layerId of layerOrder) {
    for (const spec of buildLineLayerSpecs(layerId, textFont)) {
      if (spec.id.endsWith('-casing')) {
        casings.push(spec);
      } else if (spec.id.endsWith('-hit')) {
        hits.push(spec);
      } else if (spec.id.endsWith('-label')) {
        labels.push(spec);
      } else {
        lines.push(spec);
      }
    }
  }

  return [...casings, ...lines, ...hits, ...labels];
}

/**
 * Finds the first basemap text/symbol label layer that appears *after* all road,
 * bridge, and tunnel layers, so cycleway lines always render above every road
 * surface while remaining cleanly beneath street & neighbourhood labels.
 */
export function findFirstBasemapLabelLayerId(
  layers: ReadonlyArray<{ id: string; type: string }> | undefined,
): string | undefined {
  if (!layers) return undefined;
  let lastRoadIndex = -1;
  for (let i = 0; i < layers.length; i += 1) {
    const layer = layers[i];
    if (layer.type === 'line' && /^(road|bridge|tunnel)/i.test(layer.id)) {
      lastRoadIndex = i;
    }
  }
  return layers
    .slice(lastRoadIndex + 1)
    .find((layer) => layer.type === 'symbol' && !/oneway/i.test(layer.id))?.id;
}

const CLUSTERED_POINT_ICON_SIZE: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  11,
  0.54,
  14,
  0.66,
  17,
  0.86,
];

const UNCLUSTERED_POINT_ICON_SIZE: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  11,
  0.62,
  14,
  0.76,
  17,
  0.94,
];

/**
 * Default semibold/bold font stack hosted by Carto Voyager's glyph endpoint.
 * Carto serves pre-rendered static PBF directories keyed by exact font-stack strings,
 * so custom symbol layers must use a font stack present in the active basemap style.
 */
export const CARTO_VOYAGER_SEMIBOLD_FONT_STACK: string[] = [
  'Montserrat SemiBold',
  'Open Sans Bold',
  'Noto Sans Regular',
  'Noto Sans CJK JP Regular',
];

/**
 * Resolves a valid `text-font` stack from the loaded basemap style so custom symbol
 * layers never request missing glyph PBF ranges if the basemap updates its font stacks.
 * Prefers a non-italic semibold/bold stack, then any non-italic stack, then the first
 * stack present, falling back to `CARTO_VOYAGER_SEMIBOLD_FONT_STACK`.
 */
export function resolveBasemapLabelFontStack(
  layers: ReadonlyArray<{ type: string; layout?: Record<string, unknown> }> | undefined,
): string[] {
  if (!layers) return [...CARTO_VOYAGER_SEMIBOLD_FONT_STACK];

  const stacks: string[][] = [];
  for (const layer of layers) {
    if (layer.type !== 'symbol') continue;
    const raw = layer.layout?.['text-font'];
    if (
      Array.isArray(raw) &&
      raw.length > 0 &&
      raw.every((entry): entry is string => typeof entry === 'string')
    ) {
      stacks.push(raw);
    }
  }

  const isItalic = (stack: string[]) => stack.some((font) => /italic/i.test(font));
  const isBoldOrSemibold = (stack: string[]) =>
    stack.some((font) => /(semibold|bold)/i.test(font));

  const preferred =
    stacks.find((stack) => !isItalic(stack) && isBoldOrSemibold(stack)) ??
    stacks.find((stack) => !isItalic(stack)) ??
    stacks[0];

  return preferred ? [...preferred] : [...CARTO_VOYAGER_SEMIBOLD_FONT_STACK];
}

export function buildPointLayerSpecs(
  layerId: LayerId,
  textFont: string[] = CARTO_VOYAGER_SEMIBOLD_FONT_STACK,
): LayerSpecification[] {
  const config = LAYER_BY_ID[layerId];
  const source = getSourceId(layerId);
  const visibility = config.defaultVisible ? 'visible' : 'none';
  const useIconMarker = hasMarkerIcon(layerId);

  if (config.clustered) {
    return [
      {
        id: `layer-${layerId}-clusters`,
        type: 'circle',
        source,
        filter: ['has', 'point_count'],
        layout: { visibility },
        paint: {
          'circle-color': config.color,
          'circle-radius': ['step', ['get', 'point_count'], 14, 15, 18, 50, 22],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFFFFF',
          'circle-opacity': 0.92,
        },
      },
      {
        id: `layer-${layerId}-cluster-count`,
        type: 'symbol',
        source,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': textFont,
          'text-size': 11,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
          visibility,
        },
        paint: {
          'text-color': '#FFFFFF',
        },
      },
      useIconMarker
        ? {
            id: `layer-${layerId}-unclustered`,
            type: 'symbol',
            source,
            filter: ['!', ['has', 'point_count']],
            layout: {
              'icon-image': getPointMarkerImageId(layerId),
              'icon-size': CLUSTERED_POINT_ICON_SIZE,
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
              visibility,
            },
          }
        : {
            id: `layer-${layerId}-unclustered`,
            type: 'circle',
            source,
            filter: ['!', ['has', 'point_count']],
            layout: { visibility },
            paint: {
              'circle-color': config.color,
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4.5, 15, 7, 17, 9],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            },
          },
    ];
  }

  if (useIconMarker) {
    return [
      {
        id: `layer-${layerId}-points`,
        type: 'symbol',
        source,
        layout: {
          'icon-image': getPointMarkerImageId(layerId),
          'icon-size': UNCLUSTERED_POINT_ICON_SIZE,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          visibility,
        },
      },
    ];
  }

  return [
    {
      id: `layer-${layerId}-points`,
      type: 'circle',
      source,
      layout: { visibility },
      paint: {
        'circle-color': config.color,
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 5, 14, 7, 17, 9.5],
        'circle-stroke-width': 2.2,
        'circle-stroke-color': '#FFFFFF',
      },
    },
  ];
}

/**
 * Applies a cycling-focused Carto Voyager basemap style:
 * calm ground & parks, recessed buildings without 2.5D tops, desaturated cool-grey
 * road hierarchy (so motor roads recede behind coloured cycle networks), and crisp street labels.
 */
export function applyCyclingFocusedBasemapStyle(map: maplibregl.Map): void {
  const setPaint = (layerId: string, prop: string, value: unknown) => {
    if (map.getLayer(layerId)) {
      map.setPaintProperty(layerId, prop, value);
    }
  };
  const setLayout = (layerId: string, prop: string, value: unknown) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, prop, value);
    }
  };
  const setZoomRange = (layerId: string, minzoom: number, maxzoom = 24) => {
    if (map.getLayer(layerId)) {
      map.setLayerZoomRange(layerId, minzoom, maxzoom);
    }
  };

  setPaint('background', 'background-color', BASEMAP_PALETTE.background);
  setPaint('landuse_residential', 'fill-color', BASEMAP_PALETTE.residential);
  setPaint('landuse_residential', 'fill-opacity', 0.45);
  for (const parkId of ['landcover', 'park_national_park', 'park_nature_reserve', 'landuse']) {
    setPaint(parkId, 'fill-color', BASEMAP_PALETTE.park);
  }
  setPaint('water', 'fill-color', BASEMAP_PALETTE.water);
  setPaint('water_shadow', 'fill-color', BASEMAP_PALETTE.waterShadow);

  if (map.getLayer('building') && map.getLayer('tunnel_service_case')) {
    map.moveLayer('building', 'tunnel_service_case');
  }
  setPaint('building', 'fill-color', BASEMAP_PALETTE.building);
  setPaint('building', 'fill-opacity', 0.55);
  setLayout('building-top', 'visibility', 'none');

  const minorCaseWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 12, 0.7, 13, 1.7, 14, 3.2, 15, 5.1, 16, 7.8, 17, 11.4,
  ];
  const minorFillWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 12, 0.3, 13, 1.0, 14, 2.2, 15, 4.0, 16, 6.4, 17, 9.8,
  ];
  const secCaseWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 1.0, 12, 1.6, 13, 3.0, 14, 4.9, 15, 7.1, 16, 9.8, 17, 13.2,
  ];
  const secFillWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 0.6, 12, 1.0, 13, 2.1, 14, 3.8, 15, 5.8, 16, 8.2, 17, 11.4,
  ];
  const priCaseWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 1.3, 12, 2.0, 13, 3.6, 14, 5.7, 15, 8.0, 16, 10.8, 17, 14.4,
  ];
  const priFillWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 0.8, 12, 1.3, 13, 2.6, 14, 4.5, 15, 6.6, 16, 9.2, 17, 12.6,
  ];
  const majorCaseWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 1.7, 12, 2.6, 13, 4.2, 14, 6.4, 15, 8.8, 16, 12.0, 17, 15.8,
  ];
  const majorFillWidth: ExpressionSpecification = [
    'interpolate', ['linear'], ['zoom'], 11, 1.1, 12, 1.8, 13, 3.2, 14, 5.2, 15, 7.4, 16, 10.4, 17, 14.0,
  ];

  for (const id of ['road_minor_case', 'bridge_minor_case']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMinorCase);
    setPaint(id, 'line-width', minorCaseWidth);
  }
  for (const id of ['road_minor_fill', 'bridge_minor_fill']) {
    setZoomRange(id, 13);
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMinorFill);
    setPaint(id, 'line-width', minorFillWidth);
  }
  for (const id of ['road_service_case', 'bridge_service_case']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadServiceCase);
  }
  for (const id of ['road_service_fill', 'bridge_service_fill']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadServiceFill);
  }

  for (const id of ['road_sec_case_noramp', 'bridge_sec_case']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadSecCase);
    setPaint(id, 'line-width', secCaseWidth);
  }
  for (const id of ['road_sec_fill_noramp', 'bridge_sec_fill']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadSecFill);
    setPaint(id, 'line-width', secFillWidth);
  }

  for (const id of ['road_pri_case_noramp', 'bridge_pri_case']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadPriCase);
    setPaint(id, 'line-width', priCaseWidth);
  }
  for (const id of ['road_pri_fill_noramp', 'bridge_pri_fill']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadPriFill);
    setPaint(id, 'line-width', priFillWidth);
  }
  setPaint('road_pri_case_ramp', 'line-color', BASEMAP_PALETTE.roadPriCase);
  setPaint('road_pri_fill_ramp', 'line-color', BASEMAP_PALETTE.roadPriFill);

  for (const id of [
    'road_trunk_case_noramp',
    'road_mot_case_noramp',
    'bridge_trunk_case',
    'bridge_mot_case',
  ]) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMajorCase);
    setPaint(id, 'line-width', majorCaseWidth);
  }
  for (const id of [
    'road_trunk_fill_noramp',
    'road_mot_fill_noramp',
    'bridge_trunk_fill',
    'bridge_mot_fill',
  ]) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMajorFill);
    setPaint(id, 'line-width', majorFillWidth);
  }
  for (const id of ['road_trunk_case_ramp', 'road_mot_case_ramp']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMajorCase);
  }
  for (const id of ['road_trunk_fill_ramp', 'road_mot_fill_ramp']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.roadMajorFill);
  }

  setPaint('tunnel_minor_case', 'line-color', BASEMAP_PALETTE.tunnelMinorCase);
  setZoomRange('tunnel_minor_fill', 13);
  setPaint('tunnel_minor_fill', 'line-color', BASEMAP_PALETTE.tunnelMinorFill);
  setPaint('tunnel_sec_case', 'line-color', BASEMAP_PALETTE.tunnelSecCase);
  setPaint('tunnel_sec_fill', 'line-color', BASEMAP_PALETTE.tunnelSecFill);
  setPaint('tunnel_pri_case', 'line-color', BASEMAP_PALETTE.tunnelPriCase);
  setPaint('tunnel_pri_fill', 'line-color', BASEMAP_PALETTE.tunnelPriFill);
  for (const id of ['tunnel_trunk_case', 'tunnel_mot_case']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.tunnelMajorCase);
  }
  for (const id of ['tunnel_trunk_fill', 'tunnel_mot_fill']) {
    setPaint(id, 'line-color', BASEMAP_PALETTE.tunnelMajorFill);
  }

  setZoomRange('roadname_major', 12);
  setPaint('roadname_major', 'text-color', BASEMAP_PALETTE.labelMajor);
  setPaint('roadname_major', 'text-halo-color', BASEMAP_PALETTE.labelHalo);
  setPaint('roadname_major', 'text-halo-width', 1.6);
  setLayout('roadname_major', 'text-size', ['interpolate', ['linear'], ['zoom'], 13, 10.5, 15, 11.5, 17, 13]);

  setZoomRange('roadname_pri', 12);
  setPaint('roadname_pri', 'text-color', BASEMAP_PALETTE.labelMajor);
  setPaint('roadname_pri', 'text-halo-color', BASEMAP_PALETTE.labelHalo);
  setPaint('roadname_pri', 'text-halo-width', 1.6);
  setLayout('roadname_pri', 'text-size', ['interpolate', ['linear'], ['zoom'], 13, 10, 14.5, 11, 16, 12, 17, 12.5]);

  setZoomRange('roadname_sec', 13);
  setPaint('roadname_sec', 'text-color', BASEMAP_PALETTE.labelSecondary);
  setPaint('roadname_sec', 'text-halo-color', BASEMAP_PALETTE.labelHalo);
  setPaint('roadname_sec', 'text-halo-width', 1.5);
  setLayout('roadname_sec', 'text-size', ['interpolate', ['linear'], ['zoom'], 13, 9.5, 14.5, 10.5, 16, 11.5, 17, 12.5]);
  setLayout('roadname_sec', 'symbol-spacing', 220);

  setZoomRange('roadname_minor', 14);
  setPaint('roadname_minor', 'text-color', BASEMAP_PALETTE.labelMinor);
  setPaint('roadname_minor', 'text-halo-color', BASEMAP_PALETTE.labelHalo);
  setPaint('roadname_minor', 'text-halo-width', 1.5);
  setLayout('roadname_minor', 'text-size', ['interpolate', ['linear'], ['zoom'], 14, 9.5, 15.5, 10.5, 17, 12]);
  setLayout('roadname_minor', 'symbol-spacing', 220);
}
