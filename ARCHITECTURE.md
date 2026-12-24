# Architecture Reference (Carried Over from Glasgow Parking Map)

This document captures the proven patterns refined in `glasgow-parking-map` so `glasgow-cycling-map` starts with the same production-grade foundation.

---

## 1. High-Traffic Data Loading Strategy

### Static / Slow-Changing Layers (Cycleways, NCN, Bike Parking, Hangars, Repair Stands)
1. **Instant First Paint:** Load the bundled GeoJSON snapshot from `/data/fallback/<layer-id>.geojson` (cached at CDN with `max-age=3600, stale-while-revalidate=86400`).
2. **Client Cache:** Store normalized FeatureCollections in `localStorage` with a 7-day TTL and diff-only state updates so the map never flashes unnecessarily.
3. **Edge-Cached Proxy (`api/cycling-layer.ts`):**
   - Allowlist layer IDs on the server (never proxy arbitrary URLs).
   - Handle ArcGIS `exceededTransferLimit` pagination and Overpass queries server-side.
   - Return `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` so traffic spikes are absorbed by Vercel's London (`lhr1`) Edge CDN.
4. **Weekly Snapshot Refresh:**
   - `scripts/update-snapshots.mjs` shares the exact same fetcher functions in `lib/cyclingLayers.mjs` as `api/cycling-layer.ts`.
   - `.github/workflows/update-snapshots.yml` runs every Monday off-peak and commits updated snapshots only when files actually change.

### Live Feed Layer (OVO Bikes / Nextbike Glasgow GBFS)
- Split static metadata (`station_information.json`, cached 24h) from live counts (`station_status.json`, cached `s-maxage=60, stale-while-revalidate=120`).
- Merge in `/api/ovo-bikes.ts` into a GeoJSON `FeatureCollection<Point>` with normalized properties (`bikesAvailable`, `ebikesAvailable`, `docksAvailable`, `isRenting`, `lastReported`).
- Colour-code markers by availability (`PALETTE.ovoAvailable` / `PALETTE.ovoLow` / `PALETTE.ovoEmpty`) and allow manual refresh in the UI.

---

## 2. MapLibre GL JS Styling Patterns

- **Basemap:** Carto Voyager (`CARTO_VOYAGER_STYLE`).
- **Layer Ordering (bottom → top):**
  1. Polygon boundaries (if any, e.g. Low Traffic Neighbourhoods / City Centre zones)
  2. Cycleway line casings (white, slightly wider than the inner stroke)
  3. Cycleway coloured lines (ordered so higher-quality segregated/traffic-free routes render above advisory/on-road lanes)
  4. Transparent wide line hit-targets (`line-width: 14–18px`, `line-opacity: 0`) for easy mobile tapping
  5. Clustered point layers (bike parking racks, hangars) — cluster up to `z14`, uncluster cleanly at `z15+`
  6. High-priority point pins (OVO Bikes stations, Rail Cycle Hubs, Repair Stations)
  7. Reference Glasgow landmarks (`GLASGOW_LANDMARKS_GEOJSON`)
  8. Search pin & user geolocation pin
- **Touch Gestures:** `installExclusiveTouchZoomRotate` separates pinch-to-zoom and two-finger rotate into mutually exclusive gestures (matching Google Maps mobile).

---

## 3. Geocoding (`/api/geocode.ts` + `src/services/geocoder.ts`)

- Bounded to Greater Glasgow (`-4.45, 55.77` to `-4.05, 55.94`).
- Production uses `/api/geocode` (24h edge-cached Photon first, Nominatim fallback for UK postcodes).
- Local `vite dev` falls back directly to Nominatim when `VITE_USE_EDGE_PROXY` is false.

---

## 4. Deep-Linking & URL State (`src/utils/urlState.ts`)

Supports shareable URLs:
- `?id=<featureId>` — auto-enables the inferred layer, flies to the feature, and opens its detail panel.
- `?layers=cycle-network,ovo-bikes` — overrides initial visible layers.
- `?lat=55.8627&lng=-4.2588&z=14` — opens at a specific bounded Glasgow viewport.
- `?landmark=kelvingrove` — jumps to a curated Glasgow landmark.

---

## 5. SEO & SSR Guides Pattern (Phase 4)

In `glasgow-parking-map`, `/about`, `/guides`, and `/guides/:slug` are server-rendered via a single Vercel function (`api/render-page.ts`) with 24h edge caching (`s-maxage=86400`), using `public/data/fallback/**` snapshots (`vercel.json` `includeFiles`) to compute live stats for each guide without requiring rebuilds. A Vite plugin also serves those routes in `vite dev` and generates `dist/sitemap.xml` on build.
