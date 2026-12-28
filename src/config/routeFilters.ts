import type { Feature, FeatureCollection, Position } from 'geojson';

export type NcnRouteFilterId =
  | 'loch-lomond'
  | 'forth-and-clyde-canal'
  | 'ncn-7'
  | 'ncn-74'
  | 'ncn-75'
  | 'ncn-754'
  | 'ncn-756';

export interface NcnRouteFilterConfig {
  id: NcnRouteFilterId;
  label: string;
  shortLabel: string;
  matches: (feature: Feature) => boolean;
}

interface FeatureBounds {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

function getLineBounds(feature: Feature): FeatureBounds | null {
  const geom = feature.geometry;
  if (!geom) return null;

  let positions: Position[];
  if (geom.type === 'LineString') {
    positions = geom.coordinates;
  } else if (geom.type === 'MultiLineString') {
    positions = geom.coordinates.flat();
  } else {
    return null;
  }

  if (positions.length === 0) return null;

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const pos of positions) {
    const lng = pos[0];
    const lat = pos[1];
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  return { minLng, maxLng, minLat, maxLat };
}

function getRouteRef(feature: Feature): string {
  const ref = feature.properties?.routeRef;
  return typeof ref === 'string' ? ref.trim() : '';
}

function matchesExactNcnRef(targetRef: string) {
  return (feature: Feature): boolean => getRouteRef(feature) === targetRef;
}

/**
 * Glasgow to Loch Lomond corridor:
 * - NCN 75 along the Clyde from city centre / Glasgow Green west to Finnieston
 * - NCN 7 north of the Clyde from Finnieston through Partick, Yoker, Clydebank & Old Kilpatrick
 *   (excludes the south-west NCN 7 branch toward Bellahouston & Paisley)
 */
function matchesLochLomondCorridor(feature: Feature): boolean {
  const ref = getRouteRef(feature);
  const bounds = getLineBounds(feature);
  if (!bounds) return false;

  if (ref === 'NCN 7') {
    return bounds.maxLat >= 55.859;
  }
  if (ref === 'NCN 75') {
    return bounds.minLng <= -4.245;
  }
  return false;
}

/**
 * Forth & Clyde Canal corridor:
 * - NCN 754 along the main east-west towpath (Clydebank <-> Maryhill/Stockingfield <-> Kirkintilloch)
 * - Glasgow Branch canal towpath from Port Dundas / Firhill to Stockingfield Bridge (tagged NCN 0 in Sustrans data)
 * - Canal towpath west of Clydebank toward Dalmuir, Old Kilpatrick & Bowling (tagged NCN 7 in Sustrans data)
 */
function matchesForthAndClydeCanalCorridor(feature: Feature): boolean {
  const ref = getRouteRef(feature);
  if (ref === 'NCN 754') return true;

  const bounds = getLineBounds(feature);
  if (!bounds) return false;

  if (ref === 'NCN 0') {
    return (
      bounds.minLat >= 55.867 &&
      bounds.minLng >= -4.287 &&
      bounds.maxLng <= -4.256
    );
  }
  if (ref === 'NCN 7') {
    return bounds.minLat >= 55.9015 && bounds.maxLng <= -4.399;
  }
  return false;
}

export const NCN_ROUTE_FILTERS: Record<NcnRouteFilterId, NcnRouteFilterConfig> = {
  'loch-lomond': {
    id: 'loch-lomond',
    label: 'Glasgow to Loch Lomond (NCN 7)',
    shortLabel: 'Loch Lomond (NCN 7)',
    matches: matchesLochLomondCorridor,
  },
  'forth-and-clyde-canal': {
    id: 'forth-and-clyde-canal',
    label: 'Forth & Clyde Canal (NCN 754)',
    shortLabel: 'Forth & Clyde Canal',
    matches: matchesForthAndClydeCanalCorridor,
  },
  'ncn-7': {
    id: 'ncn-7',
    label: 'NCN Route 7',
    shortLabel: 'NCN 7',
    matches: matchesExactNcnRef('NCN 7'),
  },
  'ncn-74': {
    id: 'ncn-74',
    label: 'NCN Route 74',
    shortLabel: 'NCN 74',
    matches: matchesExactNcnRef('NCN 74'),
  },
  'ncn-75': {
    id: 'ncn-75',
    label: 'NCN Route 75',
    shortLabel: 'NCN 75',
    matches: matchesExactNcnRef('NCN 75'),
  },
  'ncn-754': {
    id: 'ncn-754',
    label: 'NCN Route 754',
    shortLabel: 'NCN 754',
    matches: matchesExactNcnRef('NCN 754'),
  },
  'ncn-756': {
    id: 'ncn-756',
    label: 'NCN Route 756',
    shortLabel: 'NCN 756',
    matches: matchesExactNcnRef('NCN 756'),
  },
};

const ROUTE_FILTER_ALIASES: Record<string, NcnRouteFilterId> = {
  'loch-lomond': 'loch-lomond',
  'glasgow-to-loch-lomond': 'loch-lomond',
  'forth-and-clyde-canal': 'forth-and-clyde-canal',
  canal: 'forth-and-clyde-canal',
  'ncn-7': 'ncn-7',
  '7': 'ncn-7',
  'ncn-74': 'ncn-74',
  '74': 'ncn-74',
  'ncn-75': 'ncn-75',
  '75': 'ncn-75',
  'ncn-754': 'ncn-754',
  '754': 'ncn-754',
  'ncn-756': 'ncn-756',
  '756': 'ncn-756',
};

export function parseNcnRouteFilterId(raw: string | null | undefined): NcnRouteFilterId | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, '-');
  return ROUTE_FILTER_ALIASES[normalized] ?? null;
}

export function filterNcnFeatureCollection(
  fc: FeatureCollection,
  filterId: NcnRouteFilterId,
): FeatureCollection {
  const config = NCN_ROUTE_FILTERS[filterId];
  return {
    type: 'FeatureCollection',
    features: fc.features.filter(config.matches),
  };
}
