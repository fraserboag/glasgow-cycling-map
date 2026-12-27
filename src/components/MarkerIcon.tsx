import { MARKER_ICON_GLYPHS, type PointLayerId } from '../config/markerIcons';

interface MarkerIconProps {
  layerId: PointLayerId;
  className?: string;
}

/**
 * Renders the exact SVG glyph used inside the corresponding circular map marker.
 */
export function MarkerIcon({ layerId, className = 'h-3 w-3' }: MarkerIconProps) {
  const glyph = MARKER_ICON_GLYPHS[layerId];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={glyph.strokeWidth ?? 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {glyph.elements.map((el, index) => {
        if (el.type === 'path') {
          return (
            <path
              key={index}
              d={el.d}
              fill={el.fill ? 'currentColor' : undefined}
            />
          );
        }
        if (el.type === 'circle') {
          return (
            <circle
              key={index}
              cx={el.cx}
              cy={el.cy}
              r={el.r}
              fill={el.fill ? 'currentColor' : undefined}
            />
          );
        }
        return (
          <rect
            key={index}
            x={el.x}
            y={el.y}
            width={el.width}
            height={el.height}
            rx={el.rx}
            ry={el.rx}
          />
        );
      })}
    </svg>
  );
}
