#!/usr/bin/env node
/**
 * Downloads static GeoJSON snapshots for Glasgow Cycling Map layers into
 * `public/data/fallback/` so the app can render instantly without waiting on
 * slow upstream ArcGIS or Overpass endpoints.
 *
 * Populate `SNAPSHOT_LAYERS` after completing the Phase 1 DATA_SOURCES.md audit.
 *
 * Usage:
 *   node scripts/update-snapshots.mjs
 *   node scripts/update-snapshots.mjs cycle-network
 */

console.log('No cycling layers configured for snapshot export yet.');
console.log('Complete the Phase 1 audit in DATA_SOURCES.md and wire up lib/cyclingLayers.mjs.');
