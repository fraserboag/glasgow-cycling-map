import { useState } from 'react';
import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { GCC_ROUTE_TIERS } from '../config/layers';
import { PALETTE } from '../config/palette';
import type { GccRouteTier, LayerId } from '../types/cycling';

interface LegendItem {
  key: string;
  label: string;
  color: string;
  style: 'solid' | 'dashed' | 'dashed-thin' | 'halo';
  haloColor?: string;
}

interface RouteLegendPillProps {
  visibleLayers: Set<LayerId>;
  visibleGccTiers: Set<GccRouteTier>;
  ncnRouteLabel?: string;
  isSidebarOpen?: boolean;
  hasSelectedFeature?: boolean;
  onOpenLayers: () => void;
}

function buildActiveLegendItems(
  visibleLayers: Set<LayerId>,
  visibleGccTiers: Set<GccRouteTier>,
  ncnRouteLabel?: string,
): LegendItem[] {
  const items: LegendItem[] = [];

  if (visibleLayers.has('gcc-cycle-routes')) {
    for (const tier of GCC_ROUTE_TIERS) {
      if (!visibleGccTiers.has(tier.id)) continue;
      items.push({
        key: `gcc-${tier.id}`,
        label: tier.label,
        color: tier.color,
        style: tier.id === 'on-road' || tier.id === 'quietway' ? 'dashed' : 'solid',
      });
    }
  }

  if (visibleLayers.has('sustrans-ncn')) {
    items.push({
      key: 'sustrans-ncn',
      label: ncnRouteLabel || 'NCN',
      color: PALETTE.ncnRoute,
      style: 'halo',
      haloColor: PALETTE.ncnHalo,
    });
  }

  if (visibleLayers.has('city-ways')) {
    items.push({
      key: 'city-ways',
      label: 'City Ways',
      color: PALETTE.cityWay,
      style: 'halo',
      haloColor: PALETTE.cityWayHalo,
    });
  }

  if (visibleLayers.has('core-paths')) {
    items.push({
      key: 'core-paths',
      label: 'Core Paths',
      color: PALETTE.corePath,
      style: 'dashed',
    });
  }

  if (visibleLayers.has('gritted-cycleways')) {
    items.push({
      key: 'gritted-cycleways',
      label: 'Gritted',
      color: PALETTE.grittedCycleway,
      style: 'dashed',
    });
  }

  if (visibleLayers.has('streets-20mph')) {
    items.push({
      key: 'streets-20mph',
      label: '20mph',
      color: PALETTE.streets20mph,
      style: 'dashed-thin',
    });
  }

  return items;
}

function PillSwatch({ item }: { item: LegendItem }) {
  if (item.style === 'halo') {
    return (
      <span
        className="inline-flex h-2.5 w-3.5 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: item.haloColor }}
        aria-hidden="true"
      >
        <span
          className="inline-block h-1 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
      </span>
    );
  }
  if (item.style === 'dashed' || item.style === 'dashed-thin') {
    return (
      <span
        className={`inline-block h-0 w-3.5 shrink-0 border-dashed ${
          item.style === 'dashed-thin' ? 'border-t-[1.5px]' : 'border-t-2'
        }`}
        style={{ borderColor: item.color }}
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className="inline-block h-1.5 w-3.5 shrink-0 rounded-full"
      style={{ backgroundColor: item.color }}
      aria-hidden="true"
    />
  );
}

export function RouteLegendPill({
  visibleLayers,
  visibleGccTiers,
  ncnRouteLabel,
  isSidebarOpen = false,
  hasSelectedFeature = false,
  onOpenLayers,
}: RouteLegendPillProps) {
  const [collapsed, setCollapsed] = useState(false);

  const items = buildActiveLegendItems(visibleLayers, visibleGccTiers, ncnRouteLabel);
  if (items.length === 0) return null;

  const crampedClass = hasSelectedFeature && isSidebarOpen ? 'max-lg:hidden' : '';

  if (collapsed) {
    return (
      <div
        role="region"
        aria-label="Active route key"
        className={`pointer-events-auto flex items-stretch overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-lg ring-1 ring-slate-900/5 md:backdrop-blur ${crampedClass}`}
      >
        <button
          type="button"
          onClick={onOpenLayers}
          title="Open layers to customise routes"
          aria-label="Open map layers to customize routes"
          className="flex cursor-pointer items-center gap-1.5 py-2 pl-3.5 pr-3 text-xs font-semibold text-slate-700 transition hover:bg-brand-soft/60 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <Layers className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>Key</span>
        </button>

        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Show route key"
          aria-label="Show map legend"
          aria-expanded={false}
          className="flex shrink-0 cursor-pointer items-center justify-center border-l border-slate-200/90 bg-slate-50/90 px-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Active route key"
      className={`pointer-events-auto flex max-w-full items-stretch overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-lg ring-1 ring-slate-900/5 md:backdrop-blur ${crampedClass}`}
    >
        <button
          type="button"
          onClick={onOpenLayers}
          title="Open layers to customise routes"
          aria-label="Open map layers to customize routes"
          className="min-w-0 flex-1 cursor-pointer overflow-x-auto text-left touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition hover:bg-brand-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:overflow-x-visible"
        >
          <span className="flex w-max flex-nowrap items-center gap-x-3 py-2 pl-3.5 pr-3 sm:w-auto sm:flex-wrap sm:gap-y-1">
            {items.map((item) => (
              <span
                key={item.key}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-slate-700"
              >
                <PillSwatch item={item} />
                <span>{item.label}</span>
              </span>
            ))}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse key"
          aria-label="Collapse map legend"
          aria-expanded={true}
          className="flex shrink-0 cursor-pointer items-center justify-center border-l border-slate-200/90 bg-slate-50/90 px-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
  );
}
