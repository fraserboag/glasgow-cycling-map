/**
 * Vercel Serverless Function: Edge-cached Glasgow Cycling Layer Proxy
 *
 * Route: GET /api/cycling-layer?id=<layerId>
 *
 * - Strictly allowlists layer IDs via `lib/cyclingLayers.mjs` (never proxies arbitrary URLs).
 * - Handles ArcGIS pagination, CORS-less GCC servers, and Overpass queries server-side.
 * - Cached at Vercel's London (lhr1) Edge CDN for 24h (7d stale-while-revalidate).
 */

import { fetchCyclingLayerGeoJson, isValidStaticLayerId } from '../lib/cyclingLayers.mjs';

const CACHE_HEADERS = {
  'Content-Type': 'application/geo+json; charset=utf-8',
  'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
};

const ERROR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const id = (url.searchParams.get('id') ?? '').trim();

  if (!id || !isValidStaticLayerId(id)) {
    return new Response(
      JSON.stringify({ error: 'Invalid or unsupported cycling layer ID' }),
      { status: 400, headers: ERROR_HEADERS },
    );
  }

  try {
    const geojson = await fetchCyclingLayerGeoJson(id);
    return new Response(JSON.stringify(geojson), {
      status: 200,
      headers: CACHE_HEADERS,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream fetch failed';
    return new Response(
      JSON.stringify({ error: `Failed to fetch layer "${id}": ${message}` }),
      { status: 502, headers: ERROR_HEADERS },
    );
  }
}
