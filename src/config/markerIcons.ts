import type { LayerId } from '../types/cycling';

export type PointLayerId =
  | 'public-toilets'
  | 'bike-parking'
  | 'bike-hangars'
  | 'drinking-water'
  | 'mural-trail'
  | 'bike-shops'
  | 'repair-stations'
  | 'rail-stations'
  | 'subway-stations';

export type MarkerIconElement =
  | { type: 'path'; d: string; fill?: boolean }
  | { type: 'circle'; cx: number; cy: number; r: number; fill?: boolean }
  | { type: 'rect'; x: number; y: number; width: number; height: number; rx?: number };

export interface MarkerIconGlyph {
  /** Icon size (in px) inside the 96x96 composite canvas badge. */
  canvasIconBox: number;
  /** Stroke width in 24x24 viewBox units. */
  strokeWidth?: number;
  /** SVG primitives drawn in a 24x24 viewBox (shared between map canvas and sidebar SVG). */
  elements: readonly MarkerIconElement[];
}

/**
 * Single source of truth for all circular map marker & sidebar legend icons.
 * Every glyph uses a 24x24 viewBox matching Lucide's stroke geometry so the
 * MapLibre canvas badges and sidebar SVG swatches are identical.
 */
export const MARKER_ICON_GLYPHS: Record<PointLayerId, MarkerIconGlyph> = {
  // Lucide Bike — Public Bike Racks & Stands
  'bike-parking': {
    canvasIconBox: 44,
    strokeWidth: 2.3,
    elements: [
      { type: 'circle', cx: 18.5, cy: 17.5, r: 3.5 },
      { type: 'circle', cx: 5.5, cy: 17.5, r: 3.5 },
      { type: 'circle', cx: 15, cy: 5, r: 1, fill: true },
      { type: 'path', d: 'M12 17.5V14l-3-3 4-3 2 3h2' },
    ],
  },

  // Lucide Lock — Bike Hangars & Lockers
  'bike-hangars': {
    canvasIconBox: 40,
    strokeWidth: 2.3,
    elements: [
      { type: 'rect', x: 3, y: 11, width: 18, height: 11, rx: 2 },
      { type: 'path', d: 'M7 11V7a5 5 0 0 1 10 0v4' },
    ],
  },

  // Lucide TrainFront — Railway Stations
  'rail-stations': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      { type: 'path', d: 'M8 3.1V7a4 4 0 0 0 8 0V3.1' },
      { type: 'path', d: 'm9 15-1-1' },
      { type: 'path', d: 'm15 15 1-1' },
      { type: 'path', d: 'M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z' },
      { type: 'path', d: 'm8 19-2 3' },
      { type: 'path', d: 'm16 19 2 3' },
    ],
  },

  // Lucide TrainFrontTunnel — Subway Stations
  'subway-stations': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      { type: 'path', d: 'M2 22V12a10 10 0 1 1 20 0v10' },
      { type: 'path', d: 'M15 6.8v1.4a3 2.8 0 1 1-6 0V6.8' },
      { type: 'path', d: 'M10 15h.01' },
      { type: 'path', d: 'M14 15h.01' },
      { type: 'path', d: 'M10 19a4 4 0 0 1-4-4v-3a6 6 0 1 1 12 0v3a4 4 0 0 1-4 4Z' },
      { type: 'path', d: 'm9 19-2 3' },
      { type: 'path', d: 'm15 19 2 3' },
    ],
  },

  // Lucide Wrench — Public Repair Stands & Pumps
  'repair-stations': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      {
        type: 'path',
        d: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
      },
    ],
  },

  // Lucide Store — Bike Shops & Workshops
  'bike-shops': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      { type: 'path', d: 'm2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7' },
      { type: 'path', d: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8' },
      { type: 'path', d: 'M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4' },
      { type: 'path', d: 'M2 7h20' },
      {
        type: 'path',
        d: 'M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7',
      },
    ],
  },

  // Lucide Droplet — Drinking Water Refills
  'drinking-water': {
    canvasIconBox: 42,
    strokeWidth: 2.3,
    elements: [
      {
        type: 'path',
        d: 'M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z',
      },
    ],
  },

  // Lucide Toilet — Public Toilets
  'public-toilets': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      {
        type: 'path',
        d: 'M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.598a.5.5 0 0 0-.424.765l1.544 2.47a.5.5 0 0 1-.424.765H5.402a.5.5 0 0 1-.424-.765L7 18',
      },
      { type: 'path', d: 'M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8' },
    ],
  },

  // Lucide Palette — Glasgow Mural Trail
  'mural-trail': {
    canvasIconBox: 42,
    strokeWidth: 2.2,
    elements: [
      {
        type: 'path',
        d: 'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z',
      },
      { type: 'circle', cx: 13.5, cy: 6.5, r: 0.6, fill: true },
      { type: 'circle', cx: 17.5, cy: 10.5, r: 0.6, fill: true },
      { type: 'circle', cx: 6.5, cy: 12.5, r: 0.6, fill: true },
      { type: 'circle', cx: 8.5, cy: 7.5, r: 0.6, fill: true },
    ],
  },
};

export function hasMarkerIcon(layerId: LayerId): layerId is PointLayerId {
  return layerId in MARKER_ICON_GLYPHS;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  rx: number,
): void {
  const r = Math.min(rx, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * Draws a point layer's white icon glyph into a 24x24 Canvas 2D coordinate space.
 */
export function drawMarkerIconGlyph(
  ctx: CanvasRenderingContext2D,
  layerId: PointLayerId,
): void {
  const glyph = MARKER_ICON_GLYPHS[layerId];
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = glyph.strokeWidth ?? 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const el of glyph.elements) {
    if (el.type === 'path') {
      const path = new Path2D(el.d);
      if (el.fill) ctx.fill(path);
      ctx.stroke(path);
    } else if (el.type === 'circle') {
      ctx.beginPath();
      ctx.arc(el.cx, el.cy, el.r, 0, Math.PI * 2);
      if (el.fill) ctx.fill();
      ctx.stroke();
    } else if (el.type === 'rect') {
      traceRoundedRect(ctx, el.x, el.y, el.width, el.height, el.rx ?? 0);
      ctx.stroke();
    }
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Builds a DOM SVG element for a point layer's icon (used by the selected map marker).
 */
export function createMarkerIconSvgElement(
  layerId: PointLayerId,
  className = 'h-3.5 w-3.5',
): SVGSVGElement {
  const glyph = MARKER_ICON_GLYPHS[layerId];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(glyph.strokeWidth ?? 2.2));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);

  for (const el of glyph.elements) {
    if (el.type === 'path') {
      const node = document.createElementNS(SVG_NS, 'path');
      node.setAttribute('d', el.d);
      if (el.fill) node.setAttribute('fill', 'currentColor');
      svg.appendChild(node);
    } else if (el.type === 'circle') {
      const node = document.createElementNS(SVG_NS, 'circle');
      node.setAttribute('cx', String(el.cx));
      node.setAttribute('cy', String(el.cy));
      node.setAttribute('r', String(el.r));
      if (el.fill) node.setAttribute('fill', 'currentColor');
      svg.appendChild(node);
    } else if (el.type === 'rect') {
      const node = document.createElementNS(SVG_NS, 'rect');
      node.setAttribute('x', String(el.x));
      node.setAttribute('y', String(el.y));
      node.setAttribute('width', String(el.width));
      node.setAttribute('height', String(el.height));
      if (el.rx !== undefined) {
        node.setAttribute('rx', String(el.rx));
        node.setAttribute('ry', String(el.rx));
      }
      svg.appendChild(node);
    }
  }

  return svg;
}
