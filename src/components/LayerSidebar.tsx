import { useEffect } from 'react';
import {
  AlertCircle,
  Info,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { GLASGOW_LANDMARKS } from '../config/landmarks';
import { CYCLING_LAYERS, GCC_ROUTE_TIERS, LAYER_CATEGORIES } from '../config/layers';
import { hasMarkerIcon } from '../config/markerIcons';
import { PALETTE } from '../config/palette';
import type { GccRouteTier, LayerConfig, LayerId, LayerLoadState } from '../types/cycling';
import { MarkerIcon } from './MarkerIcon';

interface LayerSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  visibleLayers: Set<LayerId>;
  visibleGccTiers: Set<GccRouteTier>;
  gccTierCounts?: Partial<Record<GccRouteTier, number>>;
  layerStates: Record<LayerId, LayerLoadState>;
  segregatedOnly: boolean;
  canResetLayers?: boolean;
  onToggleLayer: (id: LayerId) => void;
  onRetryLayer?: (id: LayerId) => void;
  onResetLayers?: () => void;
  onToggleGccTier: (tier: GccRouteTier) => void;
  onToggleSegregatedOnly: () => void;
}

function LegendSwatch({ layer }: { layer: LayerConfig }) {
  if (layer.id === 'landmarks') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-white bg-slate-700 shadow-sm ring-1 ring-slate-900/10"
        aria-hidden="true"
      />
    );
  }
  if (layer.geometryType === 'line') {
    if (layer.id === 'gcc-cycle-routes') {
      return (
        <span
          className="inline-flex h-1.5 w-5 shrink-0 overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <span className="h-full w-1/2" style={{ backgroundColor: PALETTE.cycleSegregated }} />
          <span className="h-full w-1/2" style={{ backgroundColor: PALETTE.cycleTrafficFree }} />
        </span>
      );
    }
    if (layer.id === 'sustrans-ncn' || layer.id === 'city-ways') {
      const haloColor = layer.id === 'sustrans-ncn' ? PALETTE.ncnHalo : PALETTE.cityWayHalo;
      return (
        <span
          className="inline-flex h-3 w-5 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: haloColor }}
          aria-hidden="true"
        >
          <span
            className="inline-block h-1 w-4 rounded-full"
            style={{ backgroundColor: layer.color }}
          />
        </span>
      );
    }
    const isDashed =
      layer.id === 'gritted-cycleways' ||
      layer.id === 'streets-20mph' ||
      layer.id === 'core-paths';
    return isDashed ? (
      <span
        className={`inline-block h-0 w-5 shrink-0 border-dashed ${
          layer.id === 'streets-20mph' ? 'border-t-2 opacity-80' : 'border-t-[2.5px]'
        }`}
        style={{ borderColor: layer.color }}
        aria-hidden="true"
      />
    ) : (
      <span
        className="inline-block h-1.5 w-5 shrink-0 rounded-full"
        style={{ backgroundColor: layer.color }}
        aria-hidden="true"
      />
    );
  }
  if (hasMarkerIcon(layer.id)) {
    return (
      <span
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-white text-white shadow-xs ring-1 ring-slate-900/15"
        style={{ backgroundColor: layer.color }}
        aria-hidden="true"
      >
        <MarkerIcon layerId={layer.id} className="h-3 w-3" />
      </span>
    );
  }

  return (
    <span
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-white text-[9px] font-bold leading-none text-white shadow-xs ring-1 ring-slate-900/15"
      style={{ backgroundColor: layer.color }}
      aria-hidden="true"
    />
  );
}

function unitLabel(layer: LayerConfig, count: number): string {
  if (layer.id === 'landmarks') return count === 1 ? 'landmark' : 'landmarks';
  if (layer.geometryType === 'line') return count === 1 ? 'route' : 'routes';
  return count === 1 ? 'location' : 'locations';
}

export function LayerSidebar({
  isOpen,
  onClose,
  visibleLayers,
  visibleGccTiers,
  gccTierCounts,
  layerStates,
  segregatedOnly,
  canResetLayers = false,
  onToggleLayer,
  onRetryLayer,
  onResetLayers,
  onToggleGccTier,
  onToggleSegregatedOnly,
}: LayerSidebarProps) {
  const totalCount = CYCLING_LAYERS.length;
  const activeCount = visibleLayers.size;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.innerWidth < 768) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 animate-backdrop-in bg-slate-900/35 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Map layers and legend"
        aria-hidden={!isOpen}
        inert={!isOpen || undefined}
        className={`fixed inset-y-0 left-0 z-40 flex w-84 max-w-[88vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        {/* Header - matches Glasgow Parking Map */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-[9px] shadow-sm"
            />
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">
                Glasgow Cycling Map
              </h1>
              <p className="flex items-center gap-1.5 text-[13px] text-slate-500">
                <span>
                  {activeCount} of {totalCount} layers active
                </span>
                {canResetLayers && onResetLayers && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onResetLayers}
                      className="cursor-pointer font-semibold text-brand transition hover:text-brand-hover hover:underline"
                    >
                      Reset
                    </button>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close sidebar"
            aria-label="Close sidebar"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body (quick filter + layer groups + footer) */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-5 px-4 py-4">
            {/* Segregated & traffic-free quick filter */}
            <button
              type="button"
              onClick={onToggleSegregatedOnly}
              aria-pressed={segregatedOnly}
              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition ${
                segregatedOnly
                  ? 'border-brand/40 bg-brand-soft text-brand shadow-sm'
                  : 'border-slate-200 bg-slate-50/90 text-slate-800 shadow-xs hover:border-slate-300 hover:bg-slate-100/80'
              }`}
            >
              <span className="min-w-0 text-xs font-bold leading-snug min-[390px]:text-[13px]">
                Only show segregated &amp; traffic-free routes
              </span>
              <span
                aria-hidden="true"
                className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition ${
                  segregatedOnly ? 'bg-brand' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                    segregatedOnly ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            {LAYER_CATEGORIES.map((category) => {
              const layers = CYCLING_LAYERS.filter((l) => l.category === category.id);
              if (layers.length === 0) return null;

              return (
                <section key={category.id}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {category.label}
                    </h2>
                    {category.id === 'routes' && (
                      <a
                        href="/guides/glasgow-cycle-networks-explained"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="How the cycle networks differ"
                        aria-label="Learn how the cycle networks differ (opens in a new tab)"
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-brand"
                      >
                        <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Info</span>
                      </a>
                    )}
                  </div>
                  <div className="space-y-2">
                    {layers.map((layer) => {
                      const checked = visibleLayers.has(layer.id);
                      const state = layerStates[layer.id];
                      const count =
                        layer.id === 'landmarks'
                          ? GLASGOW_LANDMARKS.length
                          : state?.featureCount ?? 0;

                      const isGccPartiallyFiltered =
                        layer.id === 'gcc-cycle-routes' &&
                        checked &&
                        visibleGccTiers.size > 0 &&
                        visibleGccTiers.size < GCC_ROUTE_TIERS.length;
                      const activeGccCount =
                        isGccPartiallyFiltered && gccTierCounts
                          ? Array.from(visibleGccTiers).reduce(
                              (sum, tier) => sum + (gccTierCounts[tier] ?? 0),
                              0,
                            )
                          : null;

                      return (
                        <div
                          key={layer.id}
                          className={`rounded-xl border p-2.5 transition ${
                            checked
                              ? 'border-slate-200 bg-white shadow-xs'
                              : 'border-transparent bg-slate-50/70 hover:bg-slate-100/70'
                          }`}
                        >
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              ref={(el) => {
                                if (el) {
                                  el.indeterminate = isGccPartiallyFiltered;
                                }
                              }}
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleLayer(layer.id)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand focus:ring-brand"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <LegendSwatch layer={layer} />
                                <span className="truncate text-sm font-semibold text-slate-800">
                                  {layer.name}
                                </span>
                              </div>

                              {/* Per-layer status / count row */}
                              {(state?.status === 'loading' ||
                                (state?.status === 'ready' && (checked || layer.id === 'landmarks'))) && (
                                <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                                  {state?.status === 'loading' && (
                                    <span className="inline-flex items-center gap-1 text-brand">
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                      Loading…
                                    </span>
                                  )}

                                  {state?.status === 'ready' && (
                                    <span className="text-slate-400">
                                      {activeGccCount !== null
                                        ? `${activeGccCount.toLocaleString()} of ${count.toLocaleString()} ${unitLabel(layer, count)}`
                                        : `${count.toLocaleString()} ${unitLabel(layer, count)}`}
                                    </span>
                                  )}
                                </div>
                              )}

                              {layer.id === 'city-ways' && checked && segregatedOnly && (
                                <p className="mt-1 text-[11px] leading-snug text-amber-700">
                                  Not filtered - includes mixed &amp; quietway sections.
                                </p>
                              )}
                            </div>
                          </label>

                          {state?.status === 'error' && (
                            <div className="mt-1.5 flex items-center justify-between gap-2 pl-6.5 text-xs">
                              <span className="inline-flex min-w-0 items-center gap-1 truncate text-red-600">
                                <AlertCircle className="h-3 w-3 shrink-0" />
                                <span className="truncate">{state.error || 'Unavailable'}</span>
                              </span>
                              {onRetryLayer && (
                                <button
                                  type="button"
                                  onClick={() => onRetryLayer(layer.id)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 transition hover:bg-red-100"
                                >
                                  <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                                  Retry
                                </button>
                              )}
                            </div>
                          )}

                          {/* Interactive tier sub-toggles for Official Cycle Routes */}
                          {layer.id === 'gcc-cycle-routes' && checked && (
                            <div
                              role="group"
                              aria-label="Official Cycle Routes types"
                              className="mt-2 grid grid-cols-2 gap-1 border-t border-slate-100 pt-2 pl-1"
                            >
                              {GCC_ROUTE_TIERS.map((tier) => {
                                const tierChecked = visibleGccTiers.has(tier.id);
                                return (
                                  <label
                                    key={tier.id}
                                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition hover:bg-slate-50 ${
                                      tierChecked ? 'text-slate-700' : 'text-slate-400'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={tierChecked}
                                      onChange={() => onToggleGccTier(tier.id)}
                                      className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 accent-brand focus:ring-brand"
                                    />
                                    {tier.id === 'on-road' || tier.id === 'quietway' ? (
                                      <span
                                        className={`inline-block h-0 w-3.5 shrink-0 border-t-2 border-dashed transition-opacity ${
                                          tierChecked ? 'opacity-85' : 'opacity-30'
                                        }`}
                                        style={{ borderColor: tier.color }}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <span
                                        className={`h-1.5 w-3.5 shrink-0 rounded-full transition-opacity ${
                                          tierChecked ? 'opacity-100' : 'opacity-35'
                                        }`}
                                        style={{ backgroundColor: tier.color }}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="truncate font-medium">{tier.label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Footer & Data Attribution - matches Glasgow Parking Map */}
          <footer className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
            <nav aria-label="Site links" className="mb-2.5 grid grid-cols-2 gap-2">
              <a
                href="/guides"
                target="_blank"
                rel="noopener"
                className="flex items-center justify-center rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-center text-xs font-medium text-slate-600 transition hover:border-brand-border hover:bg-brand-soft/60 hover:text-brand"
              >
                Cycling Guides
              </a>
              <a
                href="/about"
                target="_blank"
                rel="noopener"
                className="flex items-center justify-center rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-center text-xs font-medium text-slate-600 transition hover:border-brand-border hover:bg-brand-soft/60 hover:text-brand"
              >
                About
              </a>
            </nav>
            <p className="text-[11px] text-slate-400">
              Data: Glasgow City Council (
              <a
                href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
                target="_blank"
                rel="noreferrer"
                className="underline transition hover:text-slate-600"
              >
                OGL v3.0
              </a>
              ), Sustrans NCN, ©{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline transition hover:text-slate-600"
              >
                OpenStreetMap
              </a>{' '}
              (ODbL), Toilet Map (CC BY 4.0) &amp; © CARTO
            </p>
          </footer>
        </div>
      </aside>
    </>
  );
}
