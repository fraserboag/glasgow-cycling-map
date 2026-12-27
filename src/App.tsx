import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers } from 'lucide-react';
import { CyclingMap } from './components/CyclingMap';
import { FeatureDetailPanel } from './components/FeatureDetailPanel';
import { LayerSidebar } from './components/LayerSidebar';
import { NearestCard } from './components/NearestCard';
import { SearchBar } from './components/SearchBar';
import { GLASGOW_LANDMARKS } from './config/landmarks';
import {
  ALL_GCC_ROUTE_TIERS,
  SEGREGATED_GCC_ROUTE_TIERS,
  isMobileViewport,
} from './config/layers';
import { useCyclingLayers } from './hooks/useCyclingLayers';
import type { GccRouteTier, GeocodeResult, LayerId } from './types/cycling';
import {
  findNearestInCollection,
  getGeometryAnchor,
  type NearestResult,
  type SelectedFeature,
} from './utils/geometry';
import { inferLayerIdFromFeatureId, readInitialMapParams } from './utils/urlState';

const DEFAULT_PAGE_TITLE = 'Glasgow Cycling Map | Cycle Routes, City Ways & Bike Parking';

export default function App() {
  const initialParams = useMemo(() => readInitialMapParams(), []);

  const initialLayers = useMemo<LayerId[] | undefined>(() => {
    const inferred = initialParams.featureId
      ? inferLayerIdFromFeatureId(initialParams.featureId)
      : null;
    if (initialParams.layers.length > 0) {
      return inferred && !initialParams.layers.includes(inferred)
        ? [...initialParams.layers, inferred]
        : initialParams.layers;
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
  } = useCyclingLayers({ initialLayers });

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => !isMobileViewport());
  const [segregatedOnly, setSegregatedOnly] = useState(false);
  const [visibleGccTiers, setVisibleGccTiers] = useState<Set<GccRouteTier>>(
    () => new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS),
  );
  const prevGccTiersRef = useRef<Set<GccRouteTier>>(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
  const [selectedFeature, setSelectedFeature] = useState<SelectedFeature | null>(null);
  const [showNearestCard, setShowNearestCard] = useState(
    () => !initialParams.featureId && Boolean(initialParams.landmarkId),
  );

  const [searchLocation, setSearchLocation] = useState<{
    lng: number;
    lat: number;
    label: string;
  } | null>(() => {
    if (initialParams.landmarkId) {
      const lm = GLASGOW_LANDMARKS.find((l) => l.id === initialParams.landmarkId);
      if (lm) {
        return { lng: lm.coordinates[0], lat: lm.coordinates[1], label: lm.name };
      }
    }
    return null;
  });

  const [flyToTarget, setFlyToTarget] = useState<{
    lng: number;
    lat: number;
    zoom?: number;
  } | null>(() => {
    if (initialParams.landmarkId) {
      const lm = GLASGOW_LANDMARKS.find((l) => l.id === initialParams.landmarkId);
      if (lm) {
        return { lng: lm.coordinates[0], lat: lm.coordinates[1], zoom: 15 };
      }
    }
    return null;
  });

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
    setFlyToTarget({ lng: anchor[0], lat: anchor[1], zoom: 16 });
  }, [initialParams.featureId, layerData]);

  // Deselect active feature if its layer or route tier is toggled off
  useEffect(() => {
    if (!selectedFeature) return;
    if (!visibleLayers.has(selectedFeature.layerId)) {
      setSelectedFeature(null);
      return;
    }
    if (selectedFeature.layerId === 'gcc-cycle-routes') {
      const tier = selectedFeature.properties.tier as GccRouteTier | undefined;
      if (tier && !visibleGccTiers.has(tier)) {
        setSelectedFeature(null);
      }
    }
  }, [selectedFeature, visibleLayers, visibleGccTiers]);

  const gccTierCounts = useMemo(() => {
    const fc = layerData['gcc-cycle-routes'];
    if (!fc) return undefined;
    const counts: Partial<Record<GccRouteTier, number>> = {};
    for (const f of fc.features) {
      const tier = f.properties?.tier as GccRouteTier | undefined;
      if (tier) {
        counts[tier] = (counts[tier] ?? 0) + 1;
      }
    }
    return counts;
  }, [layerData]);

  const handleToggleLayer = useCallback(
    (id: LayerId) => {
      if (id === 'gcc-cycle-routes' && !visibleLayers.has('gcc-cycle-routes')) {
        setVisibleGccTiers(new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS));
        setSegregatedOnly(false);
      }
      toggleLayer(id);
    },
    [visibleLayers, toggleLayer],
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
      if (next.has(tier) && (tier === 'on-road' || tier === 'quietway')) {
        setSegregatedOnly(false);
      }
      setVisibleGccTiers(next);
    },
    [visibleGccTiers, visibleLayers, toggleLayer, enableLayer],
  );

  const handleToggleSegregatedOnly = useCallback(() => {
    if (!segregatedOnly) {
      prevGccTiersRef.current = new Set(visibleGccTiers);
      setVisibleGccTiers(new Set<GccRouteTier>(SEGREGATED_GCC_ROUTE_TIERS));
      setSegregatedOnly(true);
    } else {
      const restored =
        prevGccTiersRef.current.size > 0
          ? new Set(prevGccTiersRef.current)
          : new Set<GccRouteTier>(ALL_GCC_ROUTE_TIERS);
      setVisibleGccTiers(restored);
      setSegregatedOnly(false);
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

  const handleSelectLocation = useCallback((result: GeocodeResult) => {
    setLocateError(null);
    setSelectedFeature(null);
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

  const nearestItems = useMemo(() => {
    if (!showNearestCard || !nearestOrigin) return [];
    const items: Array<{
      key: string;
      label: string;
      icon: 'parking' | 'repair' | 'shop';
      result: NearestResult;
    }> = [];

    const parking =
      findNearestInCollection(nearestOrigin, 'bike-parking', layerData['bike-parking']) ??
      findNearestInCollection(nearestOrigin, 'bike-hangars', layerData['bike-hangars']);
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
      layerData['repair-stations'],
    );
    if (repair) items.push({ key: 'repair', label: 'Repair Stand', icon: 'repair', result: repair });

    const shop = findNearestInCollection(nearestOrigin, 'bike-shops', layerData['bike-shops']);
    if (shop) items.push({ key: 'shop', label: 'Bike Shop', icon: 'shop', result: shop });

    return items;
  }, [showNearestCard, nearestOrigin, layerData]);

  const handleSelectNearest = useCallback(
    (result: NearestResult) => {
      enableLayer(result.layerId);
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
        onToggleLayer={handleToggleLayer}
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
              className="pointer-events-auto flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 text-sm font-semibold text-slate-800 shadow-md transition hover:border-brand-border hover:bg-brand-soft hover:text-brand md:backdrop-blur"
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
            </div>
          </div>
        </div>

        <CyclingMap
          visibleLayers={visibleLayers}
          visibleGccTiers={visibleGccTiers}
          layerData={layerData}
          segregatedOnly={segregatedOnly}
          selectedFeature={selectedFeature}
          onSelectFeature={setSelectedFeature}
          flyToTarget={flyToTarget}
          searchMarker={searchLocation ? [searchLocation.lng, searchLocation.lat] : null}
          userLocation={userLocation}
          initialViewport={initialParams.viewport}
        />

        {showNearestCard && nearestOrigin && (
          <NearestCard
            originLabel={nearestOrigin.label}
            items={nearestItems}
            isSidebarOpen={isSidebarOpen}
            hasSelectedFeature={Boolean(selectedFeature)}
            onSelect={handleSelectNearest}
            onClose={() => setShowNearestCard(false)}
          />
        )}

        <FeatureDetailPanel
          feature={selectedFeature}
          onClose={() => setSelectedFeature(null)}
        />
      </main>
    </div>
  );
}
