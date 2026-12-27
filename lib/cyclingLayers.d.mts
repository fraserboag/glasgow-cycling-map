import type { FeatureCollection } from 'geojson';

export declare const STATIC_LAYER_IDS: readonly string[];
export declare const OVERPASS_LAYER_IDS: ReadonlySet<string>;
export declare function isValidStaticLayerId(id: string): boolean;
export declare function fetchCyclingLayerGeoJson(layerId: string): Promise<FeatureCollection>;
