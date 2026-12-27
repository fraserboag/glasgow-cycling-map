import { describe, expect, it, vi } from 'vitest';
import { GUIDES } from '../../../lib/guidesConfig.mjs';
import {
  renderAboutPage,
  renderGuidePage,
  renderGuidesIndexPage,
  renderNotFoundPage,
} from '../../../lib/ssrRenderer.mjs';

const TEST_SITE_URL = 'https://glasgowcyclingmap.boag.online';

describe('SSR page renderer', () => {
  it('renders /about with author, email, data sources, green theme, and JSON-LD', async () => {
    const res = await renderAboutPage(TEST_SITE_URL);
    expect(res.status).toBe(200);
    expect(res.html).toContain('Fraser Boag');
    expect(res.html).toContain('fraser.boag@gmail.com');
    expect(res.html).toContain('https://www.boag.online');
    expect(res.html).toContain(`${TEST_SITE_URL}/about`);
    expect(res.html).toContain('application/ld+json');
    expect(res.html).toContain('Data Accuracy');
    expect(res.html).toContain('Get in touch');
    expect(res.html).toContain('#15803D');
    expect(res.html).toContain('Sustrans');
    expect(res.html).toContain('Great British Toilet Map');
    expect(res.html).toContain('Other maps');
    expect(res.html).toContain('Glasgow Parking Map');
    expect(res.html).toContain('https://glasgowparkingmap.boag.online');
  });

  it('renders /guides index linking to every configured guide', async () => {
    const res = await renderGuidesIndexPage(TEST_SITE_URL);
    expect(res.status).toBe(200);
    expect(res.html).toContain('Glasgow Cycling Guides');
    for (const guide of GUIDES) {
      expect(res.html).toContain(`/guides/${guide.slug}`);
    }
  });

  it('renders every SEO guide page with snapshot listings and map deep links', async () => {
    for (const guide of GUIDES) {
      const res = await renderGuidePage(guide.slug, TEST_SITE_URL);
      expect(res.status).toBe(200);
      expect(res.html).toContain(guide.title);
      expect(res.html).toContain(`${TEST_SITE_URL}/guides/${guide.slug}`);
      expect(res.html).toMatch(/\/\?(id|layers)=/);
      expect(res.html).toContain('application/ld+json');
    }
  });

  it('renders the cycle networks comparison guide with all four route networks', async () => {
    const res = await renderGuidePage('glasgow-cycle-networks-explained', TEST_SITE_URL);
    expect(res.status).toBe(200);
    expect(res.html).toContain('Official Cycle Routes');
    expect(res.html).toContain('National Cycle Network (NCN)');
    expect(res.html).toContain('Named City Ways &amp; Quietways');
    expect(res.html).toContain('Glasgow Core Paths');
    expect(res.html).toContain('Cycling by Design 2021');
    expect(res.html).toContain('Walk Wheel Cycle Trust');
    expect(res.html).toContain('Land Reform (Scotland) Act 2003');
  });

  it('injects Vercel Analytics script on SSR pages when VERCEL env is set', async () => {
    vi.stubEnv('VERCEL', '1');
    try {
      const res = await renderAboutPage(TEST_SITE_URL);
      expect(res.html).toContain('/_vercel/insights/script.js');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('returns 404 for unknown guide slugs', async () => {
    const res = await renderGuidePage('non-existent-guide', TEST_SITE_URL);
    expect(res.status).toBe(404);
    expect(res.html).toContain('Page not found');

    const direct404 = renderNotFoundPage('/nope', TEST_SITE_URL);
    expect(direct404.status).toBe(404);
  });
});
