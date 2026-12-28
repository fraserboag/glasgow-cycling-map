import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, X } from 'lucide-react';
import { CyclingMap, type MapCameraTarget } from './components/CyclingMap';
import { FeatureDetailPanel } from './components/FeatureDetailPanel';
import { LayerSidebar } from './components/LayerSidebar';
import { NearestCard } from './components/NearestCard';
import { RouteLegendPill } from './components/RouteLegendPill';
import { SearchBar } from './components/SearchBar';
import { GLASGOW_LANDMARKS } from './config/landmarks';
import {
  ALL_GCC_ROUTE_TIERS,
  SEGREGATED_GCC_ROUTE_TIERS,
  isMobileViewport,
} from './config/layers';
import { PALETTE } from './config/palette';
import {
  NCN_ROUTE_FILTERS,
  filterNcnFeatureCollection,
  type NcnRouteFilterId,
} from './config/routeFilters';
import { DEFAULT_VISIBLE_LAYERS, useCyclingLayers } from './hooks/useCyclingLayers';
import type { GccRouteTier, GeocodeResult, LayerId } from './types/cycling';
import {
  findNearestInCollection,
  getGeometryAnchor,
  getGeometryBounds,
  type NearestResult,
  type SelectedFeature,
} from './utils/geometry';
import { inferLayerIdFromFeatureId, readInitialMapParams } from './utils/urlState';

const DEFAULT_PAGE_TITLE = 'Glasgow Cycling Map | Cycle Routes, City Ways & Bike Parking';
const NEAREST_FACILITY_LAYERS: readonly LayerId[] = [
  'bike-parking',
  'bike-hangars',
  'repair-stations',
  'bike-shops',
];

export default function App() {
  const initialParams = useMemo(() => readInitialMapParams(), []);

  const initialLayers = useMemo<LayerId[] | undefined>(() => {
    const inferred = initialParams.featureId
      ? inferLayerIdFromFeatureId(initialParams.featureId)
      : null;
    if (initialParams.layers.length > 0) {
      const layers = [...initialParams.layers];
      if (inferred && !layers.includes(inferred)) {
        layers.push(inferred);
      }
      if (initialParams.ncnRoute && !layers.includes('sustrans-ncn')) {
        layers.push('sustrans-ncn');
      }
      return layers;
    }
    if (initialParams.ncnRoute) {
      return inferred && inferred !== 'sustrans-ncn'
        ? ['sustrans-ncn', 'landmarks', inferred]
        : ['sustrans-ncn', 'landmarks'];
    }
    if (inferred) {
      return ['gcc-cycle-routes', 'landmarks', inferred];
    }
    return undefined;
  }, [initialParams]);

  const {
    visibleLayers,
    layerData,
    layerStates,
    toggleLayer,
    enableLayer,
    retryLayer,
    resetLayers,
    ensureLayersLoaded,
  } = useCyclingLayers({ initialLayers });

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => !isMobileViewport());
  const [activeNcnRouteFilter, setActiveNcnRouteFilter] = useState<NcnRouteFilterId | null>(
    () => initialParams.ncnRoute,
  );
  const [visibleGccTiers, setVisibleGccTiers] = useState<Set<GccRouteTier>>(
    () => new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS),
  );
  const prevGccTiersRef = useRef<Set<GccRouteTier>>(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
  const segregatedOnly =
    visibleGccTiers.size > 0 &&
    !visibleGccTiers.has('on-road') &&
    !visibleGccTiers.has('quietway');
  const [selectedFeature, setSelectedFeature] = useState<SelectedFeature | null>(null);
  const [overlappingFeatures, setOverlappingFeatures] = useState<SelectedFeature[]>([]);
  const [showNearestCard, setShowNearestCard] = useState(
    () => !initialParams.featureId && Boolean(initialParams.landmarkId),
  );

  const initialLandmark = useMemo(
    () =>
      initialParams.landmarkId
        ? GLASGOW_LANDMARKS.find((l) => l.id === initialParams.landmarkId) ?? null
        : null,
    [initialParams.landmarkId],
  );

  const resolvedInitialViewport = useMemo(() => {
    if (initialParams.viewport) return initialParams.viewport;
    if (initialLandmark) {
      return {
        lng: initialLandmark.coordinates[0],
        lat: initialLandmark.coordinates[1],
        zoom: 15,
      };
    }
    return null;
  }, [initialParams.viewport, initialLandmark]);

  const [searchLocation, setSearchLocation] = useState<{
    lng: number;
    lat: number;
    label: string;
  } | null>(() =>
    initialLandmark
      ? {
          lng: initialLandmark.coordinates[0],
          lat: initialLandmark.coordinates[1],
          label: initialLandmark.name,
        }
      : null,
  );

  const [flyToTarget, setFlyToTarget] = useState<MapCameraTarget | null>(null);

  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  // Resolve `?id=<featureId>` deep link once its layer finishes loading
  const resolvedDeepLinkRef = useRef(false);
  useEffect(() => {
    if (resolvedDeepLinkRef.current || !initialParams.featureId) return;
    const layerId = inferLayerIdFromFeatureId(initialParams.featureId);
    if (!layerId) return;
    const fc = layerData[layerId];
    if (!fc) return;

    const match = fc.features.find(
      (f) => String(f.properties?.id ?? f.id) === initialParams.featureId,
    );
    resolvedDeepLinkRef.current = true;
    if (!match) return;

    const anchor = getGeometryAnchor(match.geometry);
    if (!anchor) return;

    setSelectedFeature({
      id: initialParams.featureId,
      layerId,
      properties: (match.properties ?? {}) as Record<string, unknown>,
      coordinates: anchor,
    });

    const bounds = getGeometryBounds(match.geometry);
    if (bounds) {
      setFlyToTarget({ bounds, maxZoom: 16 });
    } else {
      setFlyToTarget({ lng: anchor[0], lat: anchor[1], zoom: 16 });
    }
  }, [initialParams.featureId, layerData]);

  // Deselect active feature if its layer or route tier is toggled off
  useEffect(() => {
    if (!selectedFeature) return;
    if (!visibleLayers.has(selectedFeature.layerId)) {
      setSelectedFeature(null);
      setOverlappingFeatures([]);
      return;
    }
    if (selectedFeature.layerId === 'gcc-cycle-routes') {
      const tier = selectedFeature.properties.tier as GccRouteTier | undefined;
      if (tier && !visibleGccTiers.has(tier)) {
        setSelectedFeature(null);
        setOverlappingFeatures([]);
      }
    }
  }, [selectedFeature, visibleLayers, visibleGccTiers]);

  const gccRoutesData = layerData['gcc-cycle-routes'];
  const gccTierCounts = useMemo(() => {
    if (!gccRoutesData) return undefined;
    const counts: Partial<Record<GccRouteTier, number>> = {};
    for (const f of gccRoutesData.features) {
      const tier = f.properties?.tier as GccRouteTier | undefined;
      if (tier) {
        counts[tier] = (counts[tier] ?? 0) + 1;
      }
    }
    return counts;
  }, [gccRoutesData]);

  const filteredLayerData = useMemo(() => {
    if (!activeNcnRouteFilter) return layerData;
    const ncnData = layerData['sustrans-ncn'];
    if (!ncnData) return layerData;
    return {
      ...layerData,
      'sustrans-ncn': filterNcnFeatureCollection(ncnData, activeNcnRouteFilter),
    };
  }, [layerData, activeNcnRouteFilter]);

  const activeNcnRouteConfig = activeNcnRouteFilter
    ? NCN_ROUTE_FILTERS[activeNcnRouteFilter]
    : null;

  const handleClearNcnRouteFilter = useCallback(() => {
    setActiveNcnRouteFilter(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('route') || url.searchParams.has('ncn')) {
        url.searchParams.delete('route');
        url.searchParams.delete('ncn');
        const nextSearch = url.searchParams.toString();
        window.history.replaceState(
          null,
          '',
          `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`,
        );
      }
    }
  }, []);

  const handleToggleLayer = useCallback(
    (id: LayerId) => {
      if (id === 'gcc-cycle-routes' && !visibleLayers.has('gcc-cycle-routes')) {
        setVisibleGccTiers(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
      }
      if (id === 'sustrans-ncn' && !visibleLayers.has('sustrans-ncn') && activeNcnRouteFilter) {
        handleClearNcnRouteFilter();
      }
      toggleLayer(id);
    },
    [visibleLayers, toggleLayer, activeNcnRouteFilter, handleClearNcnRouteFilter],
  );

  const handleToggleGccTier = useCallback(
    (tier: GccRouteTier) => {
      const next = new Set(visibleGccTiers);
      if (next.has(tier)) {
        next.delete(tier);
      } else {
        next.add(tier);
      }

      if (next.size === 0) {
        if (visibleLayers.has('gcc-cycle-routes')) {
          toggleLayer('gcc-cycle-routes');
        }
        setVisibleGccTiers(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
        return;
      }

      if (!visibleLayers.has('gcc-cycle-routes')) {
        enableLayer('gcc-cycle-routes');
      }
      if (next.has('on-road') || next.has('quietway')) {
        prevGccTiersRef.current = new Set(next);
      }
      setVisibleGccTiers(next);
    },
    [visibleGccTiers, visibleLayers, toggleLayer, enableLayer],
  );

  const handleResetLayers = useCallback(() => {
    resetLayers();
    setVisibleGccTiers(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
    prevGccTiersRef.current = new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS);
    if (activeNcnRouteFilter) {
      handleClearNcnRouteFilter();
    }
  }, [resetLayers, activeNcnRouteFilter, handleClearNcnRouteFilter]);

  const canResetLayers = useMemo(() => {
    if (activeNcnRouteFilter !== null) return true;
    if (visibleGccTiers.size !== ALL_GCC_ROUTE_TIERS.length) return true;
    if (visibleLayers.size !== DEFAULT_VISIBLE_LAYERS.length) return true;
    return DEFAULT_VISIBLE_LAYERS.some((id) => !visibleLayers.has(id));
  }, [visibleLayers, visibleGccTiers, activeNcnRouteFilter]);

  const handleToggleSegregatedOnly = useCallback(() => {
    if (!segregatedOnly) {
      if (visibleGccTiers.has('on-road') || visibleGccTiers.has('quietway')) {
        prevGccTiersRef.current = new Set(visibleGccTiers);
      }
      setVisibleGccTiers(new Set<GccRouteTier>(SEGREGATED_GCC_ROUTE_TIERS));
    } else {
      const prev = prevGccTiersRef.current;
      const hasSecondary = prev.has('on-road') || prev.has('quietway');
      setVisibleGccTiers(
        hasSecondary ? new Set(prev) : new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS),
      );
    }
  }, [segregatedOnly, visibleGccTiers]);

  // Update document title when inspecting a feature
  useEffect(() => {
    const name = selectedFeature?.properties.name;
    document.title =
      typeof name === 'string' && name.trim()
        ? `${name.trim()} | Glasgow Cycling Map`
        : DEFAULT_PAGE_TITLE;
  }, [selectedFeature]);

  const handleMapSelectFeature = useCallback(
    (feature: SelectedFeature | null, overlapping: SelectedFeature[] = []) => {
      setSelectedFeature(feature);
      setOverlappingFeatures(overlapping);
    },
    [],
  );

  const handleSelectLandmark = useCallback(
    (landmark: { name: string; lng: number; lat: number }) => {
      setLocateError(null);
      setSelectedFeature(null);
      setOverlappingFeatures([]);
      setSearchLocation({ lng: landmark.lng, lat: landmark.lat, label: landmark.name });
      setFlyToTarget({ lng: landmark.lng, lat: landmark.lat, zoom: 15 });
      setShowNearestCard(true);
    },
    [],
  );

  const handleSelectLocation = useCallback((result: GeocodeResult) => {
    setLocateError(null);
    setSelectedFeature(null);
    setOverlappingFeatures([]);
    setSearchLocation({ lng: result.lng, lat: result.lat, label: result.shortName });
    setFlyToTarget({ lng: result.lng, lat: result.lat, zoom: 15 });
    setShowNearestCard(true);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchLocation(null);
    setShowNearestCard(false);
  }, []);

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setLocateError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocateError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setSelectedFeature(null);
        setSearchLocation(null);
        const coords = {
          lng: position.coords.longitude,
          lat: position.coords.latitude,
        };
        setUserLocation(coords);
        setFlyToTarget({ ...coords, zoom: 14.8 });
        setShowNearestCard(true);
      },
      () => {
        setIsLocating(false);
        setLocateError('Could not access your location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }, []);

  const nearestOrigin = useMemo(() => {
    if (searchLocation) {
      return {
        lng: searchLocation.lng,
        lat: searchLocation.lat,
        label: searchLocation.label,
      };
    }
    if (userLocation) {
      return { lng: userLocation.lng, lat: userLocation.lat, label: 'your location' };
    }
    return null;
  }, [searchLocation, userLocation]);

  // Background-load facility snapshots when NearestCard is active so it works on default settings
  useEffect(() => {
    if (!showNearestCard || !nearestOrigin) return;
    ensureLayersLoaded(NEAREST_FACILITY_LAYERS);
  }, [showNearestCard, nearestOrigin, ensureLayersLoaded]);

  const bikeParkingData = layerData['bike-parking'];
  const bikeHangarsData = layerData['bike-hangars'];
  const repairStationsData = layerData['repair-stations'];
  const bikeShopsData = layerData['bike-shops'];

  const nearestItems = useMemo(() => {
    if (!showNearestCard || !nearestOrigin) return [];
    const items: Array<{
      key: string;
      label: string;
      icon: 'parking' | 'repair' | 'shop';
      result: NearestResult;
    }> = [];

    const parking =
      findNearestInCollection(nearestOrigin, 'bike-parking', bikeParkingData) ??
      findNearestInCollection(nearestOrigin, 'bike-hangars', bikeHangarsData);
    if (parking) {
      items.push({
        key: 'parking',
        label: parking.layerId === 'bike-parking' ? 'Bike Parking' : 'Bike Hangar',
        icon: 'parking',
        result: parking,
      });
    }

    const repair = findNearestInCollection(
      nearestOrigin,
      'repair-stations',
      repairStationsData,
    );
    if (repair) items.push({ key: 'repair', label: 'Repair Stand', icon: 'repair', result: repair });

    const shop = findNearestInCollection(nearestOrigin, 'bike-shops', bikeShopsData);
    if (shop) items.push({ key: 'shop', label: 'Bike Shop', icon: 'shop', result: shop });

    return items;
  }, [
    showNearestCard,
    nearestOrigin,
    bikeParkingData,
    bikeHangarsData,
    repairStationsData,
    bikeShopsData,
  ]);

  const isNearestLoading =
    showNearestCard &&
    Boolean(nearestOrigin) &&
    nearestItems.length === 0 &&
    NEAREST_FACILITY_LAYERS.some((id) => {
      const status = layerStates[id]?.status;
      return status === 'idle' || status === 'loading';
    });

  const handleSelectNearest = useCallback(
    (result: NearestResult) => {
      enableLayer(result.layerId);
      setOverlappingFeatures([]);
      setSelectedFeature({
        id: result.id,
        layerId: result.layerId,
        properties: result.properties,
        coordinates: result.coordinates,
      });
      setFlyToTarget({
        lng: result.coordinates[0],
        lat: result.coordinates[1],
        zoom: 16,
      });
    },
    [enableLayer],
  );

  const activeLayerCount = visibleLayers.size;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      <LayerSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        visibleLayers={visibleLayers}
        visibleGccTiers={visibleGccTiers}
        gccTierCounts={gccTierCounts}
        layerStates={layerStates}
        segregatedOnly={segregatedOnly}
        canResetLayers={canResetLayers}
        onToggleLayer={handleToggleLayer}
        onRetryLayer={retryLayer}
        onResetLayers={handleResetLayers}
        onToggleGccTier={handleToggleGccTier}
        onToggleSegregatedOnly={handleToggleSegregatedOnly}
      />

      <main className="relative h-full w-full overflow-hidden">
        {/* Floating toolbar: Layers (top-left) and Search + Locate (top-center on desktop) */}
        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 px-3 sm:left-4 sm:right-14 sm:top-4 sm:px-0 xl:right-4">
          <div className="relative flex items-start gap-2">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open map layers"
              aria-expanded={isSidebarOpen}
              aria-hidden={isSidebarOpen}
              tabIndex={isSidebarOpen ? -1 : 0}
              className="pointer-events-auto flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-2.5 text-sm font-semibold text-slate-800 shadow-md transition hover:border-brand-border hover:bg-brand-soft hover:text-brand sm:gap-2 sm:px-3 md:backdrop-blur"
            >
              <Layers className="h-4 w-4 text-brand" />
              <span className="hidden sm:inline">Layers</span>
              <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand">
                {activeLayerCount}
              </span>
            </button>

            <div
              className={`pointer-events-auto relative z-10 min-w-0 flex-1 max-w-md transition-[transform,margin] duration-200 ease-out xl:absolute xl:left-1/2 xl:top-0 xl:w-full ${
                isSidebarOpen
                  ? 'md:ml-50 xl:ml-0 xl:translate-x-[calc(-50%+10.5rem)]'
                  : 'md:ml-0 xl:-translate-x-1/2'
              }`}
            >
              <SearchBar
                onSelectLocation={handleSelectLocation}
                onLocateMe={handleLocateMe}
                onClear={handleClearSearch}
                isLocating={isLocating}
                locateError={locateError}
              />

              {activeNcnRouteConfig && visibleLayers.has('sustrans-ncn') && (
                <div
                  role="status"
                  className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/95 py-1.5 pl-3 pr-1.5 text-xs shadow-md ring-1 ring-slate-900/5 md:backdrop-blur"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2"
                      style={{
                        backgroundColor: PALETTE.ncnRoute,
                        boxShadow: `0 0 0 2px ${PALETTE.ncnHalo}`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-semibold text-slate-800">
                      {activeNcnRouteConfig.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearNcnRouteFilter}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-brand-soft hover:text-brand"
                  >
                    <span>Show all NCN</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <CyclingMap
          visibleLayers={visibleLayers}
          visibleGccTiers={visibleGccTiers}
          layerData={filteredLayerData}
          segregatedOnly={segregatedOnly}
          isSidebarOpen={isSidebarOpen}
          selectedFeature={selectedFeature}
          onSelectFeature={handleMapSelectFeature}
          onSelectLandmark={handleSelectLandmark}
          flyToTarget={flyToTarget}
          searchMarker={searchLocation ? [searchLocation.lng, searchLocation.lat] : null}
          userLocation={userLocation}
          initialViewport={resolvedInitialViewport}
        />

        {/* Bottom-left overlay stack: NearestCard above RouteLegendPill; slides right with desktop sidebar */}
        <div
          className={`pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-20 flex flex-col items-start gap-2.5 transition-[left] duration-200 ease-out sm:bottom-4 sm:left-4 sm:right-4 ${
            isSidebarOpen ? 'md:left-88' : ''
          } ${selectedFeature ? 'max-sm:hidden sm:right-104' : ''}`}
        >
          {showNearestCard && nearestOrigin && (
            <NearestCard
              originLabel={nearestOrigin.label}
              items={nearestItems}
              isLoading={isNearestLoading}
              isSidebarOpen={isSidebarOpen}
              hasSelectedFeature={Boolean(selectedFeature)}
              onSelect={handleSelectNearest}
              onClose={() => setShowNearestCard(false)}
            />
          )}

          <RouteLegendPill
            visibleLayers={visibleLayers}
            visibleGccTiers={visibleGccTiers}
            ncnRouteLabel={activeNcnRouteConfig?.shortLabel}
            isSidebarOpen={isSidebarOpen}
            hasSelectedFeature={Boolean(selectedFeature)}
            onOpenLayers={() => setIsSidebarOpen(true)}
          />
        </div>

        <FeatureDetailPanel
          feature={selectedFeature}
          overlappingFeatures={overlappingFeatures}
          onSelectFeature={setSelectedFeature}
          onClose={() => {
            setSelectedFeature(null);
            setOverlappingFeatures([]);
          }}
        />
      </main>
    </div>
  );
}
