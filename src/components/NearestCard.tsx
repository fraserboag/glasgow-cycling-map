import { Loader2, MapPin, ParkingCircle, Store, Wrench, X } from 'lucide-react';
import { formatDistance, type NearestResult } from '../utils/geometry';

interface NearestCardProps {
  originLabel: string;
  items: Array<{
    key: string;
    label: string;
    icon: 'parking' | 'repair' | 'shop';
    result: NearestResult;
  }>;
  isLoading?: boolean;
  isSidebarOpen?: boolean;
  hasSelectedFeature?: boolean;
  onSelect: (result: NearestResult) => void;
  onClose: () => void;
}

export function NearestCard({
  originLabel,
  items,
  isLoading = false,
  isSidebarOpen = false,
  hasSelectedFeature = false,
  onSelect,
  onClose,
}: NearestCardProps) {
  if (items.length === 0 && !isLoading) return null;

  const renderIcon = (icon: 'parking' | 'repair' | 'shop') => {
    switch (icon) {
      case 'parking':
        return <ParkingCircle className="h-3.5 w-3.5 shrink-0 text-brand" />;
      case 'repair':
        return <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-600" />;
      case 'shop':
        return <Store className="h-3.5 w-3.5 shrink-0 text-cyan-600" />;
    }
  };

  return (
    <div
      className={`pointer-events-auto w-full max-w-full sm:w-84 ${
        hasSelectedFeature && isSidebarOpen ? 'max-xl:hidden' : ''
      }`}
    >
      <section
        aria-label="Nearest cycling facilities"
        className="max-h-68 animate-card-in overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl ring-1 ring-slate-900/5 md:backdrop-blur"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
            <h2 className="truncate text-sm font-bold text-slate-900">
              {originLabel === 'your location'
                ? 'Nearest cycling facilities'
                : `Nearest to ${originLabel}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close nearest facilities"
            className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex items-center gap-2 px-3.5 py-3 text-sm text-slate-500">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-brand" aria-hidden="true" />
            <span>Finding nearby facilities…</span>
          </div>
        ) : (
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
            {items.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onSelect(item.result)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-brand-soft/70"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {renderIcon(item.icon)}
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-400">{item.label}</div>
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {item.result.name}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-bold text-slate-700">
                    {formatDistance(item.result.distanceMeters)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
