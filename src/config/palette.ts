/**
 * Centralized Google Material / pastel-modern colour palette for Glasgow Cycling Map.
 *
 * Tuned for high legibility and clear infrastructure-tier differentiation over
 * Carto Voyager's warm basemap.
 */
export const PALETTE = {
  /** Primary cycling brand teal */
  brand: '#0F766E',
  brandHover: '#115E59',

  /** Cycleway infrastructure hierarchy (Lines) */
  cycleSegregated: '#0D9488', // Deep Teal — protected / segregated City Ways & cycle tracks
  cycleTrafficFree: '#16A34A', // Botanical Green — canals, parks, off-road shared paths
  cycleOnRoad: '#2563EB', // Cobalt Blue — painted on-road lanes & bus/cycle lanes
  cycleQuietway: '#7C3AED', // Soft Violet — advisory / quiet neighbourhood routes
  ncnRoute: '#DC2626', // Sustrans Crimson — National Cycle Network (NCN 7, 75, 754, 756)
  lineCasing: '#FFFFFF',

  /** Bike Share (OVO Bikes / Nextbike Glasgow) */
  ovoAvailable: '#059669',
  ovoLow: '#F59E0B',
  ovoEmpty: '#94A3B8',

  /** Parking, Storage & Support (Points) */
  bikeParking: '#1E50B5', // Material Cobalt — public Sheffield stands & racks
  bikeHangar: '#7E57C2', // Material Iris — residential Cyclehoop / GCC hangars
  railCycleHub: '#4F46E5', // Indigo — ScotRail & Subway cycle hubs
  repairStation: '#EA580C', // Warm Orange — public pumps & repair stands

  /** Reference landmark dots & labels */
  landmarkDot: '#334155',
  landmarkLabel: '#1E293B',

  /** Map pins for geocoded search & user geolocation */
  searchPin: '#E05363',
  userLocation: '#1987BD',
} as const;
