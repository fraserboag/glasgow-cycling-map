import { describe, expect, it } from 'vitest';
import {
  GLASGOW_CENTER,
  GLASGOW_DEFAULT_ZOOM,
  GLASGOW_MOBILE_CENTER,
  GLASGOW_MOBILE_DEFAULT_ZOOM,
  getDefaultViewport,
} from '../../config/layers';
import {
  inferLayerIdFromFeatureId,
  parseInitialLayers,
  parseInitialNcnRoute,
  parseInitialViewport,
  parseSharedFeatureId,
} from '../urlState';

describe('urlState', () => {
  it('infers cycling layer IDs from feature prefixes', () => {
    expect(inferLayerIdFromFeatureId('gcc-route-123')).toBe('gcc-cycle-routes');
    expect(inferLayerIdFromFeatureId('ncn-48')).toBe('sustrans-ncn');
    expect(inferLayerIdFromFeatureId('hangar-od-X001')).toBe('bike-hangars');
    expect(inferLayerIdFromFeatureId('subway-hillhead')).toBe('subway-stations');
    expect(inferLayerIdFromFeatureId('repair-n9')).toBe('repair-stations');
    expect(inferLayerIdFromFeatureId('mural-1')).toBe('mural-trail');
    expect(inferLayerIdFromFeatureId('unknown-1')).toBeNull();
  });

  it('parses valid layer query parameters and ignores unknown ones', () => {
    expect(parseInitialLayers('?layers=gcc-cycle-routes,bike-hangars,landmarks,invalid')).toEqual([
      'gcc-cycle-routes',
      'bike-hangars',
      'landmarks',
    ]);
  });

  it('parses bounded Greater Glasgow viewports', () => {
    expect(parseInitialViewport('?lat=55.8627&lng=-4.2588&z=14')).toEqual({
      lat: 55.8627,
      lng: -4.2588,
      zoom: 14,
    });
    expect(parseInitialViewport('?lat=51.5&lng=-0.1')).toBeNull();
  });

  it('parses shared feature IDs', () => {
    expect(parseSharedFeatureId('?id=hangar-od-X012')).toBe('hangar-od-X012');
    expect(parseSharedFeatureId('?selected=rack-n99')).toBe('rack-n99');
  });

  it('parses NCN route and corridor filters', () => {
    expect(parseInitialNcnRoute('?route=loch-lomond')).toBe('loch-lomond');
    expect(parseInitialNcnRoute('?route=forth-and-clyde-canal')).toBe('forth-and-clyde-canal');
    expect(parseInitialNcnRoute('?route=canal')).toBe('forth-and-clyde-canal');
    expect(parseInitialNcnRoute('?ncn=7')).toBe('ncn-7');
    expect(parseInitialNcnRoute('?route=NCN%20754')).toBe('ncn-754');
    expect(parseInitialNcnRoute('?route=unknown-route')).toBeNull();
  });

  it('returns desktop and mobile starting viewports matching Glasgow Parking Map', () => {
    expect(getDefaultViewport(false)).toEqual({
      center: GLASGOW_CENTER,
      zoom: GLASGOW_DEFAULT_ZOOM,
    });
    expect(getDefaultViewport(true)).toEqual({
      center: GLASGOW_MOBILE_CENTER,
      zoom: GLASGOW_MOBILE_DEFAULT_ZOOM,
    });
    expect(GLASGOW_CENTER).toEqual([-4.25879, 55.8627]);
    expect(GLASGOW_DEFAULT_ZOOM).toBe(14.1);
    expect(GLASGOW_MOBILE_CENTER).toEqual([-4.25505, 55.86295]);
    expect(GLASGOW_MOBILE_DEFAULT_ZOOM).toBe(13.3);
  });
});
