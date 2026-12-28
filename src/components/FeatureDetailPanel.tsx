import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Building2, Check, ExternalLink, Link2, MapPin, Navigation, X } from 'lucide-react';
import { LAYER_BY_ID } from '../config/layers';
import { getFeatureColor } from '../config/mapStyles';
import { buildCyclingDirectionsUrl, type SelectedFeature } from '../utils/geometry';
import { buildShareUrl } from '../utils/urlState';

interface FeatureDetailPanelProps {
  feature: SelectedFeature | null;
  overlappingFeatures?: SelectedFeature[];
  onSelectFeature?: (feature: SelectedFeature) => void;
  onClose: () => void;
}

interface DetailRowItem {
  label: string;
  value: string;
}

function str(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function formatLength(val: unknown): string | null {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n >= 1000 ? `${(n / 1000).toFixed(2)} km` : `${Math.round(n)} m`;
}

function formatGrittedName(val: unknown): string | null {
  const s = str(val);
  if (!s) return null;
  const deduped = s
    .split(/\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part, idx, arr) => arr.indexOf(part) === idx)
    .join(' ');
  if (/^multihog$/i.test(deduped)) return 'Priority Gritted Cycleway';
  return deduped || null;
}

function formatGrittedTreatment(val: unknown): string | null {
  const s = str(val);
  if (!s) return null;
  if (/^seg\s*-\s*deicing$/i.test(s)) return 'Segregated cycleway de-icing';
  if (/^ncn\s+treated$/i.test(s)) return 'National Cycle Network de-icing';
  if (/^deicing\s+links$/i.test(s)) return 'Connecting link de-icing';
  return s;
}

function formatGrittedCategory(val: unknown): string | null {
  const s = str(val);
  if (!s || /^none$/i.test(s)) return null;
  if (/^segrtegated$/i.test(s)) return 'Segregated';
  return s;
}

function formatOsmOpeningHours(val: unknown): string | null {
  const s = str(val);
  if (!s) return null;
  if (/^24\/7$/i.test(s)) return '24/7';
  const dayMap: Record<string, string> = {
    Mo: 'Mon',
    Tu: 'Tue',
    We: 'Wed',
    Th: 'Thu',
    Fr: 'Fri',
    Sa: 'Sat',
    Su: 'Sun',
  };
  return s
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (m) => dayMap[m] ?? m)
    .replace(/\boff\b/gi, 'closed')
    .replace(/;/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatHangarAddress(val: unknown): string | null {
  const s = str(val);
  if (!s) return null;
  return s
    .replace(/^Bike Hangar\s*-\s*/i, '')
    .replace(/\bWelington\b/gi, 'Wellington')
    .replace(/^Opp\s+/i, 'Opposite ')
    .replace(/^Jct\s+/i, '')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\.\s+(G\d{1,2}\s*\d[A-Z]{2})\b/gi, ', $1')
    .replace(/([a-z0-9])(G\d{1,2}\s*\d[A-Z]{2})\b/g, '$1, $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatMuralDescription(val: unknown): string | null {
  const s = str(val);
  if (!s) return null;
  return s
    .replace(
      /C A N [\u2019'] T B E L I E V E[\s\S]*?B R I C K WA L L ! [\u201D"]/i,
      '"I can\'t believe I painted a wall to look like a brick wall just because I wanted a brick wall!"',
    )
    .replace(/(\d+)-\s+([a-z])/gi, '$1-$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatFeatureTitle(feature: SelectedFeature, fallback: string): string {
  const p = feature.properties;
  if (feature.layerId === 'gritted-cycleways') {
    return formatGrittedName(p.name) ?? fallback;
  }
  if (feature.layerId === 'bike-shops') {
    const s = str(p.name);
    return s ? s.replace(/î+$/g, '').trim() : fallback;
  }
  if (feature.layerId === 'repair-stations') {
    const s = str(p.name);
    if (!s || /pound coin/i.test(s)) return 'Public Bike Repair Stand';
    return s;
  }
  if (feature.layerId === 'bike-hangars' && feature.id.startsWith('hangar-od-')) {
    return formatHangarAddress(p.address ?? p.name) ?? fallback;
  }
  return str(p.name) ?? fallback;
}

function buildRows(feature: SelectedFeature): DetailRowItem[] {
  const p = feature.properties;
  const rows: DetailRowItem[] = [];
  const push = (label: string, value: string | null) => {
    if (value) rows.push({ label, value });
  };

  switch (feature.layerId) {
    case 'gcc-cycle-routes':
      push('Classification', str(p.routeClass));
      push('Separation', str(p.separation));
      push('Placement', str(p.placement));
      push('Direction', str(p.direction));
      push('Notes', str(p.extraInfo));
      break;
    case 'sustrans-ncn':
      push('Route', str(p.routeRef));
      push('Environment', str(p.routeStyle));
      push('Status', str(p.openStatus));
      push('Surface', str(p.surface));
      push('Quality', str(p.quality));
      push('Lighting', str(p.lighting));
      push('Greenway', str(p.greenway));
      push('Length', formatLength(p.lengthMeters));
      break;
    case 'city-ways':
      push('Route Ref', str(p.routeRef));
      push('Operator', str(p.operator));
      push('Surface', str(p.surface));
      push('Description', str(p.description));
      break;
    case 'core-paths':
      push('Core Path Ref', str(p.routeRef));
      push('Path Width', str(p.pathWidth));
      push('Surface', str(p.surface));
      push('Lighting', str(p.lighting));
      push('Gated', str(p.gated));
      push('Cycle Width', str(p.wideEnoughForCycles));
      push('Length', formatLength(p.lengthMeters));
      break;
    case 'gritted-cycleways':
      push('Treatment', formatGrittedTreatment(p.treatment));
      push('Category', formatGrittedCategory(p.routeClass));
      push('Placement', str(p.placement));
      push('Length', formatLength(p.lengthMeters));
      break;
    case 'streets-20mph':
      push('Speed Limit', str(p.speedLimit));
      push('Ward', str(p.ward));
      push('Length', formatLength(p.lengthMeters));
      break;
    case 'bike-parking':
      push('Type', str(p.parkingType));
      push('Capacity', p.capacity ? `${p.capacity} bikes` : null);
      push('Covered', str(p.covered));
      push('Access', str(p.access));
      push('Fee', str(p.fee));
      push('Operator', str(p.operator));
      break;
    case 'bike-hangars':
      push('Type', str(p.parkingType));
      push('Access', str(p.access));
      push('Reference', str(p.ref));
      push('Junction', str(p.junction));
      push('Capacity', p.capacity ? `${p.capacity} bikes` : null);
      push('Operator', str(p.operator));
      push('Notes', str(p.description));
      break;
    case 'rail-stations':
      push('Station Code', str(p.stationCode));
      push('Operator', str(p.operator));
      push(
        'Nearby Racks',
        p.nearbyParkingSites
          ? `${p.nearbyParkingSites} site(s) within 150m${p.nearbyBikeSpaces ? ` (~${p.nearbyBikeSpaces} spaces)` : ''}`
          : 'None mapped within 150m',
      );
      push('Covered Nearby', str(p.coveredParkingNearby));
      break;
    case 'subway-stations':
      push('Operator', str(p.operator));
      push(
        'Nearby Racks',
        p.nearbyParkingSites
          ? `${p.nearbyParkingSites} site(s) within 150m${p.nearbyBikeSpaces ? ` (~${p.nearbyBikeSpaces} spaces)` : ''}`
          : 'None mapped within 150m',
      );
      push('Bike Carriage', str(p.bikeCarriageNote));
      break;
    case 'repair-stations':
      push('Pump', str(p.hasPump));
      push('Tools', str(p.hasTools));
      push('Workstand', str(p.hasStand));
      push('Hours', formatOsmOpeningHours(p.openingHours));
      push('Operator', str(p.operator)?.replace(/^scotrail$/i, 'ScotRail') ?? null);
      if (/pound coin/i.test(String(p.name ?? ''))) {
        push('Access', 'Returnable £1 coin required');
      }
      break;
    case 'bike-shops':
      push('Repairs', str(p.offersRepair));
      push('Pump', str(p.hasPump));
      push('Hours', formatOsmOpeningHours(p.openingHours));
      push('Phone', str(p.phone));
      break;
    case 'drinking-water':
      push('Bottle Refill', str(p.bottleRefill));
      push('Seasonal', str(p.seasonal));
      push('Operator', str(p.operator));
      break;
    case 'public-toilets':
      push('Cost', str(p.freeToUse));
      push('Accessible', str(p.accessible));
      push('RADAR Key', str(p.radarKey));
      push('Baby Change', str(p.babyChange));
      push('Notes', str(p.notes));
      break;
    case 'mural-trail':
      push('Mural #', str(p.muralNumber));
      push('About', formatMuralDescription(p.description));
      break;
    default:
      break;
  }

  return rows;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function FeatureDetailPanel({
  feature,
  overlappingFeatures = [],
  onSelectFeature,
  onClose,
}: FeatureDetailPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopyStatus('idle');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [feature?.id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!feature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feature, onClose]);

  if (!feature) return null;

  const layer = LAYER_BY_ID[feature.layerId];
  const accentColor = getFeatureColor(feature);
  const title = formatFeatureTitle(feature, layer?.name ?? 'Selected feature');
  const rawLocation = str(feature.properties.address) ?? str(feature.properties.junction);
  const headerLocation =
    feature.layerId === 'bike-hangars' ? formatHangarAddress(rawLocation) : rawLocation;
  const rows = buildRows(feature);
  const externalUrl = str(feature.properties.url) ?? str(feature.properties.website);
  const [lng, lat] = feature.coordinates;
  const directionsUrl = buildCyclingDirectionsUrl(lat, lng);

  const handleCopyLink = async () => {
    const url = buildShareUrl(feature.id);
    if (!url) return;
    const ok = await copyTextWithFallback(url);
    setCopyStatus(ok ? 'copied' : 'error');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      copyTimerRef.current = null;
    }, 2200);
  };

  const otherOverlapping = overlappingFeatures.filter(
    (other) => !(other.layerId === feature.layerId && other.id === feature.id),
  );

  return (
    <div
      role="dialog"
      aria-label={title}
      className="absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex max-h-[55dvh] animate-card-in flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ring-1 ring-slate-900/5 sm:left-auto sm:right-4 sm:bottom-4 sm:max-h-[65vh] sm:w-96 sm:max-w-[calc(100%-2rem)]"
    >
      {/* Top accent bar - matches Glasgow Parking Map */}
      <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: accentColor }} />

      <div className="overflow-y-auto overscroll-contain p-4">
        {/* Header */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white"
              style={{ backgroundColor: accentColor }}
            >
              {layer?.shortName ?? 'Cycling'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="-mr-1 -my-0.5 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-1.5 text-lg font-bold leading-snug text-slate-900">{title}</h2>

          {headerLocation && (
            <p className="mt-1 flex items-start gap-1.5 text-sm leading-snug text-slate-500">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="min-w-0 break-words">{headerLocation}</span>
            </p>
          )}

          {otherOverlapping.length > 0 && onSelectFeature && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">Also here:</span>
              {otherOverlapping.map((other) => {
                const otherColor = getFeatureColor(other);
                const otherLayer = LAYER_BY_ID[other.layerId];
                const otherLabel =
                  str(other.properties.routeRef) ??
                  str(other.properties.name) ??
                  otherLayer?.shortName ??
                  'Route';
                return (
                  <button
                    key={`${other.layerId}:${other.id}`}
                    type="button"
                    onClick={() => onSelectFeature(other)}
                    className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: otherColor }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{otherLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Details rows */}
        <div className="mt-3">
          {rows.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[7.5rem_1fr] items-start gap-x-3 py-1.5 text-sm"
                >
                  <span className="text-slate-500">{row.label}</span>
                  <span className="min-w-0 break-words font-medium text-slate-900">
                    {row.value}
                  </span>
                </div>
              ))}
              {externalUrl && (
                <div className="grid grid-cols-[7.5rem_1fr] items-start gap-x-3 py-1.5 text-sm">
                  <span className="text-slate-500">More Info</span>
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-w-0 items-center gap-1 font-medium text-brand hover:underline"
                  >
                    <span className="break-words">View Details</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{layer?.description}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-hover"
            >
              <Navigation className="h-3.5 w-3.5" />
              Directions
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy shareable link"
              aria-label="Copy shareable link"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-xs transition hover:border-brand-border hover:bg-brand-soft hover:text-brand"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Link Copied</span>
                </>
              ) : copyStatus === 'error' ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-amber-700">Copy Failed</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Shareable Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Source footer */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3 w-3 shrink-0" />
            <span>
              Source: {layer?.sourceLabel ?? 'Glasgow City Council'}
              {layer?.licenseLabel ? ` (${layer.licenseLabel})` : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
