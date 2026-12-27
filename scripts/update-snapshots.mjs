#!/usr/bin/env node
/**
 * Downloads static GeoJSON snapshots for Glasgow Cycling Map layers into
 * `public/data/fallback/` so the app can render instantly without waiting on
 * slow upstream ArcGIS or Overpass endpoints.
 *
 * Usage:
 *   node scripts/update-snapshots.mjs
 *   node scripts/update-snapshots.mjs gcc-cycle-routes sustrans-ncn
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OVERPASS_LAYER_IDS,
  STATIC_LAYER_IDS,
  fetchCyclingLayerGeoJson,
  isValidStaticLayerId,
} from '../lib/cyclingLayers.mjs';
import { DEFAULT_SITE_URL } from '../lib/siteConfig.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(__dirname, '../public/data/fallback');
const PROXY_FALLBACK_BASE = (process.env.SNAPSHOT_PROXY_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatError(err) {
  if (!(err instanceof Error)) return String(err);
  const cause = err.cause;
  if (cause && typeof cause === 'object') {
    const parts = [cause.code, cause.message].filter(Boolean);
    if (parts.length > 0) {
      return `${err.message} (${parts.join(': ')})`;
    }
  }
  return err.message;
}

async function fetchViaEdgeProxy(id) {
  const url = `${PROXY_FALLBACK_BASE}/api/cycling-layer?id=${encodeURIComponent(id)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/geo+json, application/json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Edge proxy HTTP ${res.status} for ${id}`);
  }
  const data = await res.json();
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error(`Edge proxy returned invalid GeoJSON for ${id}`);
  }
  return data;
}

async function main() {
  const requested = process.argv.slice(2);
  const targetIds = requested.length > 0 ? requested : [...STATIC_LAYER_IDS];

  for (const id of targetIds) {
    if (!isValidStaticLayerId(id)) {
      console.error(`Unknown layer ID: "${id}". Valid IDs: ${STATIC_LAYER_IDS.join(', ')}`);
      process.exit(1);
    }
  }

  await mkdir(OUTPUT_DIR, { recursive: true });

  let failed = 0;
  let lastWasOverpass = false;

  for (const id of targetIds) {
    const isOverpass = OVERPASS_LAYER_IDS.has(id);
    if (isOverpass && lastWasOverpass) {
      await sleep(1500);
    }

    const start = Date.now();
    try {
      let geojson;
      let viaProxy = false;
      try {
        geojson = await fetchCyclingLayerGeoJson(id);
      } catch (directErr) {
        console.warn(`⚠ ${id.padEnd(20)} direct fetch failed (${formatError(directErr)}), retrying via edge proxy...`);
        geojson = await fetchViaEdgeProxy(id);
        viaProxy = true;
      }

      const outPath = path.join(OUTPUT_DIR, `${id}.geojson`);
      const serialized = JSON.stringify(geojson);
      await writeFile(outPath, serialized, 'utf8');

      const kb = (Buffer.byteLength(serialized, 'utf8') / 1024).toFixed(1);
      const elapsed = ((Date.now() - start) / 1000).toFixed(2);
      const sourceNote = viaProxy ? ' [via lhr1 proxy]' : '';
      console.log(`✓ ${id.padEnd(20)} ${String(geojson.features.length).padStart(5)} features  ${kb.padStart(7)} KB  (${elapsed}s)${sourceNote}`);
    } catch (err) {
      failed += 1;
      console.error(`✗ ${id.padEnd(20)} FAILED: ${formatError(err)}`);
    }

    lastWasOverpass = isOverpass;
  }

  if (failed > 0) {
    console.error(`\nSnapshot refresh completed with ${failed} failure(s).`);
    process.exit(1);
  }

  console.log(`\nSuccessfully updated ${targetIds.length} snapshot(s) in public/data/fallback/.`);
}

main();
