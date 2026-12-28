import type { Feature, FeatureCollection, LineString } from 'geojson';
import { describe, expect, it } from 'vitest';
import { filterNcnFeatureCollection, parseNcnRouteFilterId } from '../routeFilters';

function makeNcnFeature(
  id: string,
  routeRef: string,
  coords: Array<[number, number]>,
): Feature<LineString> {
  return {
    type: 'Feature',
    id,
    geometry: {
      type: 'LineString',
      coordinates: coords,
    },
    properties: {
      id,
      layerId: 'sustrans-ncn',
      name: `NCN Route ${routeRef.replace('NCN ', '')}`,
      routeRef,
      tier: 'traffic-free',
    },
  };
}

const sampleNcnCollection: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    // NCN 75 city centre to Finnieston (included in loch-lomond)
    makeNcnFeature('ncn-clyde-city', 'NCN 75', [
      [-4.2506, 55.8543],
      [-4.2742, 55.8566],
    ]),
    // NCN 75 east of Glasgow Green (excluded from loch-lomond)
    makeNcnFeature('ncn-clyde-east', 'NCN 75', [
      [-4.1801, 55.8359],
      [-4.1645, 55.8252],
    ]),
    // NCN 7 Finnieston -> Partick -> Clydebank (included in loch-lomond)
    makeNcnFeature('ncn-7-north', 'NCN 7', [
      [-4.2888, 55.8592],
      [-4.345, 55.875],
    ]),
    // NCN 7 canal west of Clydebank toward Bowling (included in both loch-lomond & canal)
    makeNcnFeature('ncn-7-bowling', 'NCN 7', [
      [-4.4002, 55.9023],
      [-4.4186, 55.9076],
    ]),
    // NCN 7 south-west branch toward Bellahouston / Paisley (excluded from loch-lomond & canal)
    makeNcnFeature('ncn-7-paisley', 'NCN 7', [
      [-4.3599, 55.8393],
      [-4.365, 55.8381],
    ]),
    // NCN 754 main Forth & Clyde Canal towpath (included in canal)
    makeNcnFeature('ncn-754-canal', 'NCN 754', [
      [-4.2658, 55.897],
      [-4.2327, 55.9175],
    ]),
    // NCN 0 Glasgow Branch canal from Port Dundas to Stockingfield (included in canal)
    makeNcnFeature('ncn-0-port-dundas', 'NCN 0', [
      [-4.2598, 55.8697],
      [-4.2828, 55.8869],
    ]),
    // NCN 0 south of river (excluded from canal)
    makeNcnFeature('ncn-0-south', 'NCN 0', [
      [-4.2355, 55.8457],
      [-4.2284, 55.8483],
    ]),
    // NCN 74 & 756 (excluded from both corridors)
    makeNcnFeature('ncn-74-south', 'NCN 74', [
      [-4.1959, 55.8269],
      [-4.2047, 55.8263],
    ]),
    makeNcnFeature('ncn-756-kelvin', 'NCN 756', [
      [-4.2804, 55.8657],
      [-4.2922, 55.8833],
    ]),
  ],
};

describe('routeFilters', () => {
  it('normalises route filter IDs and aliases', () => {
    expect(parseNcnRouteFilterId('loch-lomond')).toBe('loch-lomond');
    expect(parseNcnRouteFilterId('glasgow-to-loch-lomond')).toBe('loch-lomond');
    expect(parseNcnRouteFilterId('forth-and-clyde-canal')).toBe('forth-and-clyde-canal');
    expect(parseNcnRouteFilterId('canal')).toBe('forth-and-clyde-canal');
    expect(parseNcnRouteFilterId('7')).toBe('ncn-7');
    expect(parseNcnRouteFilterId('NCN 754')).toBe('ncn-754');
    expect(parseNcnRouteFilterId('invalid')).toBeNull();
  });

  it('filters the Glasgow to Loch Lomond corridor cleanly', () => {
    const filtered = filterNcnFeatureCollection(sampleNcnCollection, 'loch-lomond');
    expect(filtered.features.map((f) => f.id)).toEqual([
      'ncn-clyde-city',
      'ncn-7-north',
      'ncn-7-bowling',
    ]);
  });

  it('filters the Forth & Clyde Canal corridor including Port Dundas branch and Bowling link', () => {
    const filtered = filterNcnFeatureCollection(sampleNcnCollection, 'forth-and-clyde-canal');
    expect(filtered.features.map((f) => f.id)).toEqual([
      'ncn-7-bowling',
      'ncn-754-canal',
      'ncn-0-port-dundas',
    ]);
  });

  it('filters exact individual NCN routes', () => {
    const ncn754 = filterNcnFeatureCollection(sampleNcnCollection, 'ncn-754');
    expect(ncn754.features.map((f) => f.id)).toEqual(['ncn-754-canal']);

    const ncn7 = filterNcnFeatureCollection(sampleNcnCollection, 'ncn-7');
    expect(ncn7.features.map((f) => f.id)).toEqual([
      'ncn-7-north',
      'ncn-7-bowling',
      'ncn-7-paisley',
    ]);
  });
});
