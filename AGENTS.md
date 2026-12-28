# AGENTS.md — Glasgow Cycling Map

This project is the sister app to **Glasgow Parking Map** (`../glasgow-parking-map`), built on the exact same high-traffic, mobile-first mapping stack, adapted for Glasgow cycling infrastructure: official GCC cycle routes, Sustrans National Cycle Network (NCN), named City Ways, Glasgow Core Paths, winter gritted cycleways, 20mph streets, city centre shelters, bike racks, hangars, ScotRail & Glasgow Subway stations, public repair stands, bike shops, drinking water, public toilets, and the Glasgow Mural Trail.

Read `ARCHITECTURE.md` and `DATA_SOURCES.md` before making major architectural or data-layer decisions.

---

## Core Tech Stack & Conventions

- **Frontend:** Vite 6, React 19, TypeScript (strict), Tailwind CSS v4 (`@tailwindcss/vite`), MapLibre GL JS 5, `lucide-react`.
- **Basemap:** Carto Voyager (`https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json`).
- **Hosting & Edge APIs:** Vercel (`regions: ["lhr1"]` in `vercel.json`), Vercel serverless functions in `api/` (typechecked separately via `tsconfig.api.json`), `@vercel/analytics`.
- **Testing:** Vitest (`npm test`). Always run `npm test` and `npm run build` before considering a task complete.
- **Colour Palette:** Centralize all map/UI colours in `src/config/palette.ts` and Tailwind brand tokens in `src/index.css` (`@theme`). Never scatter magic hex codes across components or MapLibre layers.

---

## Architectural Guardrails (Lessons Carried Over from Glasgow Parking Map)

1. **Never hammer upstream GIS/Overpass APIs from the browser.**
   - Static or slow-changing layers (GCC ArcGIS, GlasgowGIS, OpenStreetMap Overpass) MUST use **snapshot-first loading**:
     - Bundled fallback GeoJSON in `public/data/fallback/<layer-id>.geojson` for instant first paint.
     - Server-side Vercel edge-cached proxy (`/api/cycling-layer?id=<id>`) with `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`.
     - Weekly automated refresh via `scripts/update-snapshots.mjs` + `.github/workflows/update-snapshots.yml`.
2. **LineString layers are first-class citizens.**
   - Cycleways on Carto Voyager need a white casing layer underneath for contrast, zoom-interpolated line widths, clear colour differentiation by infrastructure quality (segregated / traffic-free / on-road / quietway / NCN), and a wider transparent hit-target layer for effortless mobile tapping.
3. **Mobile UX polish is non-negotiable.**
   - Keep `installExclusiveTouchZoomRotate` (`src/utils/touchGestureLock.ts`) active on the MapLibre instance.
   - Keep `100dvh` full-bleed layout, hide `.maplibregl-ctrl-top-right` on `<640px`, use `prefers-reduced-motion`, and ensure overlays/drawers work cleanly on mobile viewports.
4. **Human-readable inspection panels.**
   - Normalize raw GIS/OSM tags into clean domain models in `src/services/` — never display raw uppercase GIS column names or raw `key=value` OSM tags in the UI.
   - Directions links should use cycling mode (`travelmode=bicycling` for Google Maps).
5. **Security & Attribution.**
   - Keep CSP headers in `vercel.json` tight; update `connect-src` only when a verified browser-side endpoint is intentionally allowed.
   - Always credit data licences accurately (Open Government Licence v3.0 for GCC/GlasgowGIS, Sustrans Open Data, ODbL for OpenStreetMap, CC BY 4.0 for Great British Toilet Map).
6. **Natural, human-written copy (no AI tells).**
   - Never use em-dashes, en-dashes, or curly/smart quotes in any user-facing text, UI labels, or guide articles. Use commas, parentheses, plain ASCII hyphens (`-`), and straight quotes (`'` / `"`).
   - Keep prose plain, direct, and natural; avoid AI-sounding clichés or filler (e.g. "delve", "vibrant", "seamlessly", "whether you're...", "worth noting", "comprehensive").

---

## Phased Build Roadmap

1. **Phase 1 — Data Source Audit (`DATA_SOURCES.md`)**
   - Verify live endpoints, schemas, geometry types, CORS/rate limits, and licences for:
     - Glasgow City Council / GlasgowGIS ArcGIS cycle network, bike parking, and bike hangars.
     - OVO Bikes / Nextbike Glasgow GBFS feeds (`station_information.json` + `station_status.json`).
     - OpenStreetMap Overpass queries (cycleways by segregation/surface/lighting, Sheffield stands, public repair stands/pumps, NCN routes 7/75/754/756).
     - ScotRail / SPT rail & subway cycle hubs.
2. **Phase 2 — Data Pipeline & Edge Proxies**
   - Build `lib/cyclingLayers.mjs` (shared between `api/cycling-layer.ts` and `scripts/update-snapshots.mjs`), `api/ovo-bikes.ts` (short-TTL live feed), and generate initial `public/data/fallback/*.geojson` snapshots.
   - Build `src/services/cyclingProvider.ts` (snapshot-first + 7-day `localStorage` revalidation for static layers; live polling/fetch for OVO Bikes) and `src/hooks/useCyclingLayers.ts`.
3. **Phase 3 — Interactive Map & Cycling UI**
   - Add tiered MapLibre line & clustered point layers (`src/config/mapStyles.ts`).
   - Build `LayerSidebar.tsx` (grouped by Routes / Bike Share / Parking & Storage / Support, with quick filters like "Segregated & traffic-free only"), `FeatureDetailPanel.tsx`, and a "Nearest" card (nearest OVO Bike station with available bikes, nearest bike parking, nearest repair stand).
   - Wire URL state (`src/utils/urlState.ts`) for shareable deep links (`?id=...`, `?layers=...`, `?lat=...&lng=...&z=...`).
4. **Phase 4 — SEO Guides & Production Polish**
   - Add SSR `/about` and `/guides` (`lib/guidesConfig.mjs`, `lib/ssrRenderer.mjs`, `api/render-page.ts`, Vite sitemap/robots plugin) covering key Glasgow cycling routes and infrastructure (e.g. South City Way, OVO Bikes Glasgow, Canal & Clyde traffic-free routes, Residential Bike Hangars).
