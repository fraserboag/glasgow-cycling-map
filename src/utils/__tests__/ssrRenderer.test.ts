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

  it('renders intro sections before the table and follow-up sections after it', async () => {
    const cityWaysRes = await renderGuidePage('city-ways-quietways', TEST_SITE_URL);
    expect(cityWaysRes.status).toBe(200);
    const introIdx = cityWaysRes.html.indexOf('How the City Ways work');
    const tableStartIdx = cityWaysRes.html.indexOf('<table>');
    const tableEndIdx = cityWaysRes.html.indexOf('</table>');
    const followUpIdx = cityWaysRes.html.indexOf('Filtering out on-road painted lanes');
    expect(introIdx).toBeGreaterThan(-1);
    expect(tableStartIdx).toBeGreaterThan(introIdx);
    expect(followUpIdx).toBeGreaterThan(tableEndIdx);
    expect(cityWaysRes.html).not.toContain('<th>Operator</th>');
    expect(cityWaysRes.html).not.toContain('data-label="Operator"');
    expect(cityWaysRes.html).not.toContain('Ref:');

    for (const guide of GUIDES) {
      const res = await renderGuidePage(guide.slug, TEST_SITE_URL);
      const tStart = res.html.indexOf('<table>');
      const tEnd = res.html.indexOf('</table>');
      if (guide.hideTable) {
        expect(tStart).toBe(-1);
        for (const sec of [...(guide.introSections ?? []), ...(guide.sections ?? [])]) {
          const idx = res.html.indexOf(sec.heading.replace(/&/g, '&amp;'));
          expect(idx).toBeGreaterThan(-1);
        }
        continue;
      }
      expect(tStart).toBeGreaterThan(-1);
      for (const sec of guide.introSections ?? []) {
        const idx = res.html.indexOf(sec.heading.replace(/&/g, '&amp;'));
        expect(idx).toBeGreaterThan(-1);
        expect(idx).toBeLessThan(tStart);
      }
      for (const sec of guide.sections ?? []) {
        const idx = res.html.indexOf(sec.heading.replace(/&/g, '&amp;'));
        expect(idx).toBeGreaterThan(tEnd);
      }
    }
  });

  it('renders the bike shops directory table and the Loch Lomond and canal leisure guides', async () => {
    const shopsRes = await renderGuidePage('bike-shops-workshops', TEST_SITE_URL);
    expect(shopsRes.status).toBe(200);
    expect(shopsRes.html).toContain('<table>');
    expect(shopsRes.html).toContain('Billy Bilsland');
    expect(shopsRes.html).toContain('Bike for Good');

    const lomondRes = await renderGuidePage('glasgow-to-loch-lomond-by-bike', TEST_SITE_URL);
    expect(lomondRes.status).toBe(200);
    expect(lomondRes.html).not.toContain('<table>');
    expect(lomondRes.html).toContain('Balloch');

    const canalRes = await renderGuidePage('forth-and-clyde-canal-cycling', TEST_SITE_URL);
    expect(canalRes.status).toBe(200);
    expect(canalRes.html).not.toContain('<table>');
    expect(canalRes.html).toContain('Stockingfield Bridge');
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
