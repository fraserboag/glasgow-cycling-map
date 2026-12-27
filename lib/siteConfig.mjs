/**
 * Shared site identity and canonical URL helpers
 * used by Vite build plugins, SSR pages, and API routes.
 */

export const DEFAULT_SITE_URL = 'https://glasgowcyclingmap.boag.online';
export const SITE_NAME = 'Glasgow Cycling Map';

export const AUTHOR = {
  name: 'Fraser Boag',
  email: 'fraser.boag@gmail.com',
  website: 'https://www.boag.online',
  websiteLabel: 'boag.online',
};

export const OTHER_MAPS = [
  {
    name: 'Glasgow Parking Map',
    url: 'https://glasgowparkingmap.boag.online',
    description:
      'Interactive map of Glasgow parking zones, car parks, disabled bays, EV charge points, and controlled parking areas.',
    accentColor: '#1E50B5',
  },
];

export function resolveSiteUrl(env = typeof process !== 'undefined' ? process.env : {}) {
  const vercelProd = env?.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${String(env.VERCEL_PROJECT_PRODUCTION_URL).replace(/^https?:\/\//, '')}`
    : '';
  const raw = env?.VITE_SITE_URL || vercelProd || DEFAULT_SITE_URL;
  return String(raw).replace(/\/+$/, '');
}
