# Glasgow Cycling Map — Phase 1 Data Sources Audit (Locked V1 Roster)

> **Status:** ✅ Phase 1 Live Audit Complete & V1 Layer Roster Locked (24 Dec 2026). Every static layer below is live-verified HTTP 200, zero-auth GeoJSON (`f=geojson&outSR=4326`), and freshness-checked.

---

## Guardrails & Dropped / Dead Endpoints (Do NOT Use)

- **Do NOT use `utility.arcgis.com/usrsvcs/servers/...` URLs** (`AGOL/ATS_ROUTES`, `AGOL/CyclingSecureOnStreetParking_Public`) — fail anonymously with ArcGIS `CONT_0044: Error generating token`.
- **Do NOT use retired `nextbike_gg` GBFS feed** — returns **HTTP 404** (Glasgow transitioned from OVO Bikes / Nextbike to **Voi e-bikes** in Nov 2025).
- **Do NOT blindly ingest OSM `amenity=bicycle_rental`** — 83 of 97 Greater Glasgow nodes are stale OVO/Nextbike stations.
- **Dropped as stale/unverified/out-of-scope:** `CNDashMap_v1SDE/0` (Apr 2020), `cycle_proposals_cctp/0` (Feb 2022), `Proposed_Cycle_Parking/0` (Mar 2023), Cycling Scotland uSmart counters (no verified zero-auth API), `Low_Emission_Zone` (bikes exempt), `Road_Casualty_Stats_Collision_DfT_Points_2020_to_2024`, `Liveable_neighbourhoods_tranche_1_2_3`.
- **GCC `mapping.glasgow.gov.uk` has NO CORS header** (`Access-Control-Allow-Origin` omitted) — must always load via bundled fallback snapshots + server-side `/api/cycling-layer` edge proxy.

---

## Locked V1 Layer Roster (Grouped by Sidebar Section)

### 1. Routes & Network
| Layer ID | Sidebar Label | Source | Last Updated | Count | Default |
| :--- | :--- | :--- | :--- | ---: | :---: |
| `gcc-cycle-routes` | **Official Cycle Routes** | `https://www.mapping.glasgow.gov.uk/arcgis_web/rest/services/OPEN_DATA/Cycling_Routes_Open/FeatureServer/0` *(no CORS — must proxy)* | Nov 2025 | 972 | **ON** |
| `sustrans-ncn` | **National Cycle Network (NCN)** | `https://services5.arcgis.com/1ZHcUS1lwPTg4ms0/arcgis/rest/services/National_Cycle_Network_Public/FeatureServer/0` *(bbox `-4.42,55.78,-4.08,55.93`)* | Dec 2026 | 311 | OFF |
| `city-ways` | **Named City Ways & Quietways** | OSM Overpass `relation[type=route][route=bicycle][network=lcn]` | Live | 42 | OFF |
| `core-paths` | **Glasgow Core Paths** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/CorePaths23_Review/FeatureServer/13` | Apr 2026 | 419 | OFF |
| `gritted-cycleways` | **Winter Gritted Cycleways** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Hosted_Gritting_Feature_Services/FeatureServer/4` | Dec 2026 | 126 | OFF |
| `streets-20mph` | **20mph Streets** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Updated_Proposed_20_mph_Streets/FeatureServer/0` | Feb 2025 | 1,339 | OFF |

### 2. Parking & Storage
| Layer ID | Sidebar Label | Source | Last Updated | Count | Default |
| :--- | :--- | :--- | :--- | ---: | :---: |
| `bike-parking` | **Public Bike Racks & Stands** | OSM Overpass `nwr[amenity=bicycle_parking]` *(excluding `shed`/`lockers` in `bike-hangars`)* | Live | ~1,019 | OFF |
| `bike-hangars` | **Bike Hangars & Lockers** | Deduplicated `Glasgow_on_demand_locations` (20 unique Cyclehoop Trips) + OSM `bicycle_parking=shed\|lockers` (53) + non-duplicate `G_CityCentre_CycleShelter` (10) | May 2025 / Live | 83 | OFF |

### 4. Rail & Subway
| Layer ID | Sidebar Label | Source | Last Updated | Count | Default |
| :--- | :--- | :--- | :--- | ---: | :---: |
| `rail-stations` | **Railway Stations** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Location_Rail_Stations/FeatureServer/0` *(enriched with nearby OSM bike parking within 150m)* | Apr 2025 | 88 | OFF |
| `subway-stations` | **Glasgow Subway Stations** | Curated 15 SPT Subway stations *(enriched with nearby OSM bike parking within 150m + folding-bike carriage note)* | Static | 15 | OFF |

### 5. Rider Support & Leisure
| Layer ID | Sidebar Label | Source | Last Updated | Count | Default |
| :--- | :--- | :--- | :--- | ---: | :---: |
| `repair-stations` | **Public Repair Stands & Pumps** | OSM Overpass `nwr[amenity=bicycle_repair_station]` | Live | 22 | OFF |
| `bike-shops` | **Bike Shops & Workshops** | OSM Overpass `nwr[shop=bicycle]` | Live | 34 | OFF |
| `drinking-water` | **Drinking Water Refills** | OSM Overpass `nwr[amenity=drinking_water]` | Live | 23 | OFF |
| `public-toilets` | **Public Toilets** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Great_British_Toilet_Map_Glasgow_Download_Oct_26/FeatureServer/0` | Oct 2026 | 213 | OFF |
| `mural-trail` | **Glasgow Mural Trail** | `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/ArcGIS/rest/services/Mural_Trail/FeatureServer/0` | Oct 2020 | 27 | OFF |

### 6. Map Overlays
| Layer ID | Sidebar Label | Source | Last Updated | Count | Default |
| :--- | :--- | :--- | :--- | ---: | :---: |
| `landmarks` | **Glasgow Landmarks** | Local curated GeoJSON (`src/config/landmarks.ts`) | Curated | 22+ | **ON** |

---

## Verified Field Schemas & Technical Quirks

### Overpass API Rules (`overpass-api.de`, ODbL, bbox `55.77,-4.45,55.94,-4.05`)
- **Required Headers:** Descriptive `User-Agent: glasgow-cycling-map/1.0` + `Accept: application/json` (default `curl` UA returns `406`).
- **Syntax Rule:** Use `out geom;` (NOT `out tags geom;`, which triggers `502` on `overpass-rust`).
- **Rate Limiting:** Execute Overpass queries **sequentially** with polite pauses in `scripts/update-snapshots.mjs`.

### Licences & Attribution
- **Glasgow City Council / GlasgowGIS:** Open Government Licence v3.0 (OGL v3) / Crown copyright OSMA AC0000849454.
- **Sustrans / Walk Wheel Cycle Trust:** National Cycle Network Open Data.
- **OpenStreetMap:** © OpenStreetMap contributors (ODbL).
- **Great British Toilet Map:** Contains data from the Toilet Map © 2025 (CC BY 4.0).
