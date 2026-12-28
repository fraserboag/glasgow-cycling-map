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
      expect(res.html).not.toMatch(/<a[^>]*href="\/(?:\?[^"]*)?"[^>]*target="_blank"/);
      expect(res.html).toContain('application/ld+json');
      expect(res.html).not.toContain('\u2014');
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

    const mapLinks = [...cityWaysRes.html.matchAll(/href="(\/\?[^"]+)"/g)].map((m) =>
      m[1].replace(/&amp;/g, '&'),
    );
    expect(mapLinks.length).toBeGreaterThan(2);
    for (const href of mapLinks) {
      const params = new URLSearchParams(href.slice(2));
      expect(params.get('layers')).toBe('city-ways');
    }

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

  it('renders the winter gritted guide with clear corridor names, intro first, and accurate map links', async () => {
    const res = await renderGuidePage('winter-gritted-cycleways', TEST_SITE_URL);
    expect(res.status).toBe(200);
    // Intro section explains gritting before the table
    const introIdx = res.html.indexOf('How cycleway gritting works in Glasgow');
    const tableStartIdx = res.html.indexOf('<table>');
    const tableEndIdx = res.html.indexOf('</table>');
    expect(introIdx).toBeGreaterThan(-1);
    expect(tableStartIdx).toBeGreaterThan(introIdx);

    const tableHtml = res.html.slice(tableStartIdx, tableEndIdx);
    // Should never list raw "Multihog" as a corridor name or raw GIS treatment codes
    expect(tableHtml).not.toContain('<span class="item-name">Multihog</span>');
    expect(tableHtml).not.toContain('Seg - Deicing');
    expect(tableHtml).not.toContain('NCN Treated');
    expect(tableHtml).not.toContain('Segrtegated');
    expect(tableHtml).toContain('South City Way (Victoria Rd &amp; Pollokshaws Rd)');
    expect(tableHtml).toContain('Other segregated cycleways (unnamed in council data)');
    expect(tableHtml).toContain('View all on map →');
    // Unnamed sections row should link to the city-wide gritted view, not a single segment ID
    expect(tableHtml).not.toContain('id=gritted-5761');
    expect(tableHtml).toContain('layers=gritted-cycleways,gcc-cycle-routes&amp;lat=55.8627&amp;lng=-4.2588&amp;z=12.5');
  });

  it('cleans up NCN links, repair stand names, hangar addresses, and bike shop data across guides', async () => {
    const ncnRes = await renderGuidePage('national-cycle-network', TEST_SITE_URL);
    expect(ncnRes.status).toBe(200);
    expect(ncnRes.html).toContain('/?layers=sustrans-ncn&amp;route=ncn-7');
    expect(ncnRes.html).toContain('/?layers=sustrans-ncn&amp;route=ncn-75');

    const repairRes = await renderGuidePage('repair-stands-bike-shops', TEST_SITE_URL);
    expect(repairRes.status).toBe(200);
    expect(repairRes.html).not.toContain('<span class="item-name">returnable pound coin to open</span>');
    expect(repairRes.html).not.toContain('<span class="item-name">Public Bike Repair Stand</span>');
    expect(repairRes.html).toContain('Repair Stand (Near Glasgow Queen Street Station)');
    expect(repairRes.html).toContain('Returnable £1 coin required');

    const hangarsRes = await renderGuidePage('bike-hangars-shelters', TEST_SITE_URL);
    expect(hangarsRes.status).toBe(200);
    expect(hangarsRes.html).not.toContain('George StreetG1 1RX');
    expect(hangarsRes.html).not.toContain('Welington Street');
    expect(hangarsRes.html).toContain('Exchange House, George Street, G1 1RX');
    expect(hangarsRes.html).toContain('Wellington Street, G2 6NL');

    const shopsRes = await renderGuidePage('bike-shops-workshops', TEST_SITE_URL);
    expect(shopsRes.status).toBe(200);
    expect(shopsRes.html).not.toContain('Repairî');
    expect(shopsRes.html).toContain('Willy Bain&#39;s Bicycle Repair');
    expect(shopsRes.html).toContain('Kirkintilloch, G66 1NG');

    const muralRes = await renderGuidePage('glasgow-mural-trail-by-bike', TEST_SITE_URL);
    expect(muralRes.status).toBe(200);
    expect(muralRes.html).toContain('<th>Street</th>');
    expect(muralRes.html).toContain('George Street');
    expect(muralRes.html).toContain('High Street');
    expect(muralRes.html).toContain('Mitchell Street');
    expect(muralRes.html).toContain('Argyle Street');
    expect(muralRes.html).not.toContain('Argyle Street 4');
  });

  it('renders the bike shops directory table and the Loch Lomond and canal leisure guides', async () => {
    const shopsRes = await renderGuidePage('bike-shops-workshops', TEST_SITE_URL);
    expect(shopsRes.status).toBe(200);
    expect(shopsRes.html).toContain('<table>');
    expect(shopsRes.html).toContain('<th>Area</th>');
    expect(shopsRes.html).not.toContain('From George Sq');
    expect(shopsRes.html).not.toContain('<th>Services</th>');
    expect(shopsRes.html).toContain('Billy Bilsland');
    expect(shopsRes.html).toContain('Bike for Good');
    expect(shopsRes.html.indexOf('Alpine Bikes (Tiso)')).toBeLessThan(
      shopsRes.html.indexOf('Billy Bilsland'),
    );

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
