# Glasgow Cycling Map

An interactive, mobile-first cycling infrastructure map for Glasgow built with **Vite, React 19, TypeScript, Tailwind CSS v4, and MapLibre GL JS** — sharing the battle-tested mapping and high-traffic architecture of [Glasgow Parking Map](../glasgow-parking-map).

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Build & Tests

```bash
npm test
npm run build
npm run preview
```

## Project Documentation

- [`AGENTS.md`](./AGENTS.md) — Workspace conventions, architectural guardrails, and phased roadmap.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Snapshot-first caching, edge proxy, MapLibre styling, and mobile UX patterns.
- [`DATA_SOURCES.md`](./DATA_SOURCES.md) — Phase 1 audit plan for Glasgow cycling data sources (GCC/GlasgowGIS, OVO Bikes GBFS, OpenStreetMap, NCN, ScotRail).

## Attribution & Licences

- Basemap & geocoding: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors ([ODbL](https://opendatacommons.org/licenses/odbl/)), © CARTO.
- Public sector cycling data: Glasgow City Council / GlasgowGIS under [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
