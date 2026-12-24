import { describe, expect, it } from 'vitest';
import {
  inferLayerIdFromFeatureId,
  parseInitialLayers,
  parseInitialViewport,
  parseSharedFeatureId,
} from '../urlState';

describe('urlState', () => {
  it('infers cycling layer IDs from feature prefixes', () => {
    expect(inferLayerIdFromFeatureId('cycleway-123')).toBe('cycle-network');
    expect(inferLayerIdFromFeatureId('ovo-42')).toBe('ovo-bikes');
    expect(inferLayerIdFromFeatureId('repair-9')).toBe('repair-stations');
    expect(inferLayerIdFromFeatureId('unknown-1')).toBeNull();
  });

  it('parses valid layer query parameters and ignores unknown ones', () => {
    expect(parseInitialLayers('?layers=cycle-network,ovo-bikes,invalid')).toEqual([
      'cycle-network',
      'ovo-bikes',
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
    expect(parseSharedFeatureId('?id=ovo-12')).toBe('ovo-12');
    expect(parseSharedFeatureId('?selected=rack-99')).toBe('rack-99');
  });
});
