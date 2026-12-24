# Glasgow Cycling Map — Phase 1 Data Sources Audit

> **Status:** Pending Phase 1 verification. Before writing provider code, audit each candidate source below for live availability, geometry type, schema/field names, update cadence, rate limits, and licence.

---

## Candidate Data Sources to Verify

### 1. Glasgow City Council / GlasgowGIS Cycle Network (ArcGIS)
- **Candidate portals:**
  - `https://www.mapping.glasgow.gov.uk/arcgis_web/rest/services/OPEN_DATA/`
  - `https://services2.arcgis.com/Ne8d9gKn5SJ3eAaw/arcgis/rest/services/` (GlasgowGIS)
  - Glasgow Open Data Portal (`data.glasgow.gov.uk`)
- **What to check:**
  - Existing Cycle Network / City Ways (LineString / MultiLineString)
  - Planned / Future City Network routes (optional toggleable layer)
  - Council Cycle Parking (Sheffield stands, shelters)
  - Residential Bike Hangars (Cyclehoop / GCC on-street hangars)
  - Cycle Counters (automatic counter locations / counts)
- **Expected licence:** Open Government Licence v3.0 (OGL v3)
- **Verified endpoints:** _TBD in Phase 1_

### 2. OVO Bikes / Nextbike Glasgow (GBFS Live Feed)
- **Candidate feed:** Nextbike GBFS v2/v3 autodiscovery for Glasgow (`gb` / `gg` system ID, e.g. `https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_gg/gbfs.json`)
- **What to check:**
  - `station_information.json` (station ID, name, lat/lon, capacity)
  - `station_status.json` (live `num_bikes_available`, `vehicle_types_available` for standard vs e-bikes, `num_docks_available`, `is_renting`)
  - CORS & caching headers (always proxy through `/api/ovo-bikes.ts` with `s-maxage=60`)
- **Verified endpoints:** _TBD in Phase 1_

### 3. OpenStreetMap (via Server-Side Overpass + Snapshots)
- **Bounding box:** Greater Glasgow (`55.77,-4.45,55.94,-4.05`)
- **What to query & normalize:**
  - **Cycleways & cycle lanes:** `highway=cycleway`, `cycleway=*`, `cycleway:left=*`, `cycleway:right=*`, `cycleway:both=*`, `bicycle=designated`, plus `segregated`, `surface`, `lit`, `width`, `name`.
  - **National Cycle Network (NCN):** `type=route` + `route=bicycle` + `network=ncn` (NCN 7, 75, 754, 756) and `network=rcn`/`lcn`.
  - **Public Bike Parking:** `amenity=bicycle_parking` (`bicycle_parking=stands|shed|lockers|building`, `capacity`, `covered`, `access`).
  - **Public Repair Stations & Pumps:** `amenity=bicycle_repair_station` (`service:bicycle:pump`, `service:bicycle:tools`).
  - **Optional Support POIs:** Drinking water fountains (`amenity=drinking_water`), bike shops (`shop=bicycle`).
- **Licence:** © OpenStreetMap contributors (ODbL)
- **Note:** Deduplicate OSM cycle parking against official GCC data where overlapping (similar to `reconcileCarParkLayers` / `fetchDisabledBaysGeoJson` in `glasgow-parking-map`).

### 4. Rail & Subway Cycle Hubs
- **Sources:** ScotRail station facilities data / OSM `amenity=bicycle_parking` near ScotRail & SPT Subway stations.
- **What to check:** Station cycle hubs (Glasgow Central, Queen Street, Partick, Exhibition Centre, etc.) — capacity, CCTV, sheltered status, access requirements.

### 5. Cycling Scotland / Transport Scotland Open Data _(Optional)_
- **What to check:** Open cycling counter datasets or Sustrans Scotland NCN GIS downloads if cleaner than Overpass route relations.

---

## Audit Checklist (Complete Before Phase 2)

- [ ] Verify every ArcGIS FeatureServer / MapServer URL returns valid GeoJSON (`f=geojson&outSR=4326`)
- [ ] Verify Nextbike Glasgow GBFS URL and inspect e-bike vs standard bike fields
- [ ] Test Overpass query response times and payload sizes for Greater Glasgow
- [ ] Document exact field mappings and licences in this file
- [ ] Decide default visible layers (recommended: `cycle-network` + `ovo-bikes` on by default; `ncn-routes`, `bike-parking`, `bike-hangars`, `repair-stations`, `rail-cycle-hubs` toggleable)
