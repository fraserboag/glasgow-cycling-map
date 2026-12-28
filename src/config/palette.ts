/**
 * Centralized Google Material / pastel-modern colour palette for Glasgow Cycling Map.
 *
 * Tuned for high legibility and clear infrastructure-tier differentiation over
 * Carto Voyager's warm basemap.
 */
export const PALETTE = {
  /** Primary brand Forest Green (distinct cycling identity) */
  brand: '#15803D',
  brandHover: '#166534',

  /** Cycleway infrastructure hierarchy (Lines) */
  cycleSegregated: '#0E7490', // Deep Petrol Teal - protected / segregated City Ways & cycle tracks
  cycleTrafficFree: '#16A34A', // Botanical Green - canals, parks, off-road shared paths
  cycleOnRoad: '#2563EB', // Cobalt Blue - painted on-road lanes (dashed, secondary weight)
  cycleQuietway: '#D97706', // Warm Amber - mixed traffic / calmed neighbourhood streets (dashed, secondary weight)
  ncnRoute: '#DC2626', // Sustrans Crimson - National Cycle Network overlay & shields
  ncnHalo: '#FCA5A5', // Opaque soft crimson border - frames GCC routes without alpha-overlap blobs
  cityWay: '#7C3AED', // Soft Violet - Named Glasgow City Ways overlay & labels
  cityWayHalo: '#C4B5FD', // Opaque soft violet border - frames GCC routes without alpha-overlap blobs
  corePath: '#A16207', // Warm Trail Ochre - Glasgow Core Paths (avoids green collision with Traffic-free)
  grittedCycleway: '#0EA5E9', // Soft Ice Blue - Winter Gritted Cycleways attribute overlay
  streets20mph: '#94A3B8', // Muted Cool Slate - 20mph Streets background attribute overlay
  lineCasing: '#FFFFFF',

  /** Parking & Storage (Points) */
  bikeParking: '#1E50B5', // Material Cobalt - Free public Sheffield stands & racks
  bikeHangar: '#7E57C2', // Material Iris - Cyclehoop Trips, residential hangars & lockers

  /** Rail & Subway (Points) */
  railStation: '#4F46E5', // Indigo - ScotRail stations
  subwayStation: '#EA580C', // Clockwork Orange - SPT Glasgow Subway

  /** Rider Support & Leisure (Points) */
  repairStation: '#D97706', // Amber - Public pumps & repair stands
  bikeShop: '#0891B2', // Cyan - Bike shops & workshops
  drinkingWater: '#0284C7', // Sky Blue - Drinking water refills
  publicToilet: '#475569', // Cool Slate - Public toilets
  muralTrail: '#DB2777', // Magenta - Glasgow Mural Trail

  /** Reference landmark dots & labels */
  landmarkDot: '#334155',
  landmarkLabel: '#1E293B',

  /** Map pins for geocoded search & user geolocation */
  searchPin: '#E05363',
  userLocation: '#1987BD',
} as const;

/**
 * Cycling-focused neutral basemap tokens for Carto Voyager.
 * Desaturates motor roads into a calm cool-grey hierarchy so coloured cycle
 * networks read cleanly as the primary figure, while keeping parks and water
 * softly tinted for geographic orientation.
 */
export const BASEMAP_PALETTE = {
  background: '#f1f4f7',
  residential: '#eaeff4',
  park: '#ddebd8',
  water: '#c4dbe6',
  waterShadow: '#d3e5ee',
  building: '#e3e8ee',

  roadMinorCase: '#dde3eb',
  roadMinorFill: '#ffffff',
  roadServiceCase: '#e2e7ee',
  roadServiceFill: '#ffffff',

  roadSecCase: '#d4dce6',
  roadSecFill: '#fafbfc',

  roadPriCase: '#c9d2de',
  roadPriFill: '#f4f6f9',

  roadMajorCase: '#bcc6d4',
  roadMajorFill: '#e4e9f0',

  tunnelMinorCase: '#e0e5ec',
  tunnelMinorFill: '#f1f4f7',
  tunnelSecCase: '#d8dfe8',
  tunnelSecFill: '#f5f7fa',
  tunnelPriCase: '#ced6e1',
  tunnelPriFill: '#eef2f6',
  tunnelMajorCase: '#c3ccd8',
  tunnelMajorFill: '#e8edf3',

  labelMajor: '#334155',
  labelSecondary: '#3f4c5e',
  labelMinor: '#475569',
  labelHalo: 'rgba(255, 255, 255, 0.94)',
} as const;
