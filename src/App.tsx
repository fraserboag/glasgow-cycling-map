import { useCallback, useState } from 'react';
import { Bike } from 'lucide-react';
import { CyclingMap } from './components/CyclingMap';
import { SearchBar } from './components/SearchBar';
import type { GeocodeResult } from './types/cycling';

export default function App() {
  const [focusPoint, setFocusPoint] = useState<{
    lng: number;
    lat: number;
    zoom?: number;
    label?: string;
  } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const handleSelectLocation = useCallback((result: GeocodeResult) => {
    setLocateError(null);
    setFocusPoint({ lng: result.lng, lat: result.lat, zoom: 15.2, label: result.shortName });
  }, []);

  const handleClearSearch = useCallback(() => {
    setFocusPoint(null);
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
        setUserLocation({
          lng: position.coords.longitude,
          lat: position.coords.latitude,
        });
      },
      () => {
        setIsLocating(false);
        setLocateError('Could not access your location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      <CyclingMap focusPoint={focusPoint} userLocation={userLocation} />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-md md:backdrop-blur">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
            <Bike className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h1 className="text-sm font-bold text-slate-900 sm:text-base">Glasgow Cycling Map</h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              Cycle lanes, OVO Bikes &amp; bike parking
            </p>
          </div>
        </div>

        <div className="pointer-events-auto min-w-[220px] flex-1 sm:max-w-md">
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
  );
}
