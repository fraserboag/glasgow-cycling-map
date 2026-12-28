import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FeatureCollection } from 'geojson';
import {
  computeCollectionSignature,
  isCacheFresh,
  isTimestampFresh,
  readCachedLayer,
  writeCachedLayer,
} from '../cyclingProvider';

function makeCollection(features: FeatureCollection['features']): FeatureCollection {
  return { type: 'FeatureCollection', features };
}

function createMockCacheStorage() {
  const store = new Map<string, Response>();
  const mockCache = {
    match: vi.fn(async (req: string | URL | Request) => {
      const key = typeof req === 'string' ? req : req instanceof URL ? req.href : req.url;
      const res = store.get(key);
      return res ? res.clone() : undefined;
    }),
    put: vi.fn(async (req: string | URL | Request, res: Response) => {
      const key = typeof req === 'string' ? req : req instanceof URL ? req.href : req.url;
      store.set(key, res.clone());
    }),
  };
  return {
    store,
    mockCache,
    caches: {
      open: vi.fn(async () => mockCache),
    },
  };
}

describe('cyclingProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('computes structural signatures that detect length, ID, and property changes', () => {
    const base = makeCollection([
      {
        type: 'Feature',
        id: 'a',
        geometry: { type: 'Point', coordinates: [-4.25, 55.86] },
        properties: { id: 'a', name: 'Route A' },
      },
      {
        type: 'Feature',
        id: 'b',
        geometry: { type: 'Point', coordinates: [-4.26, 55.86] },
        properties: { id: 'b', name: 'Route B' },
      },
      {
        type: 'Feature',
        id: 'c',
        geometry: { type: 'Point', coordinates: [-4.27, 55.86] },
        properties: { id: 'c', name: 'Route C' },
      },
    ]);

    const renamedMiddle = makeCollection([
      base.features[0],
      {
        ...base.features[1],
        properties: { id: 'b', name: 'Route B Updated' },
      },
      base.features[2],
    ]);

    expect(computeCollectionSignature(makeCollection([]))).toBe('0');
    expect(computeCollectionSignature(base)).not.toBe(computeCollectionSignature(renamedMiddle));
  });

  it('evaluates cache and fallback timestamp freshness against the 7-day TTL', () => {
    const now = 1_750_000_000_000;
    const sixDaysAgo = now - 6 * 24 * 60 * 60 * 1000;
    const eightDaysAgo = now - 8 * 24 * 60 * 60 * 1000;

    expect(isCacheFresh(null, now)).toBe(false);
    expect(isCacheFresh({ ts: sixDaysAgo, data: makeCollection([]) }, now)).toBe(true);
    expect(isCacheFresh({ ts: eightDaysAgo, data: makeCollection([]) }, now)).toBe(false);

    expect(isTimestampFresh(null, now)).toBe(true);
    expect(isTimestampFresh(sixDaysAgo, now)).toBe(true);
    expect(isTimestampFresh(eightDaysAgo, now)).toBe(false);
  });

  it('reads and writes GeoJSON layers via the async Cache API', async () => {
    const { caches } = createMockCacheStorage();
    vi.stubGlobal('window', {
      location: { origin: 'https://glasgowcyclingmap.boag.online' },
      caches,
    });

    const sample = makeCollection([
      {
        type: 'Feature',
        id: 'rack-1',
        geometry: { type: 'Point', coordinates: [-4.25, 55.86] },
        properties: { id: 'rack-1', name: 'George Square Racks' },
      },
    ]);

    expect(await readCachedLayer('bike-parking')).toBeNull();

    const ts = 1_750_000_000_000;
    await writeCachedLayer('bike-parking', sample, ts);

    const cached = await readCachedLayer('bike-parking');
    expect(cached).not.toBeNull();
    expect(cached?.ts).toBe(ts);
    expect(cached?.data.features).toHaveLength(1);
    expect(cached?.data.features[0].properties?.name).toBe('George Square Racks');
  });
});
