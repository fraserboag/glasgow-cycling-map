import type { FeatureCollection, Geometry, Position } from 'geojson';

export declare const STATIC_LAYER_IDS: readonly string[];
export declare const OVERPASS_LAYER_IDS: ReadonlySet<string>;
export declare function isValidStaticLayerId(id: string): boolean;
export declare function fetchCyclingLayerGeoJson(layerId: string): Promise<FeatureCollection>;
export declare function simplifyLineCoords(coords: Position[], toleranceMeters?: number): Position[];
export declare function simplifyGeometry(geometry: Geometry, toleranceMeters?: number): Geometry;
