// Site haritası: arama motorlarına tüm sayfaları, dil eşlerini ve en son ne zaman değiştiklerini bildirir.
// Tarihler: src/data/updated.ts (sayfalar), yazıların kendi günü, commit gezegeninin verisinin günü.
import type { APIRoute } from 'astro';
import { listPath, loadSky, postPath } from '../data/sky';
import { planetCopy } from '../data/planet';
import { workshop } from '../data/workshop';
import { colophon } from '../data/colophon';
import { loadPlanet } from '../data/planet';
import { newer, updated } from '../data/updated';
import { SITE, xml } from '../data/seo';

export const GET: APIRoute = async () => {
  const posts = await loadSky();
  const last = posts[0]?.date;
  // gezegenin sayıları her gece değişir; veri okunamazsa sayfanın kendi tarihi kalır
  const planetDay = (await loadPlanet())?.generatedAt.slice(0, 10);
  const pair = (tr: string, en: string, lastmod: string) =>
    [tr, en]
      .map(
        (loc) =>
          `  <url>\n    <loc>${xml(SITE + loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n` +
          `    <xhtml:link rel="alternate" hreflang="tr" href="${xml(SITE + tr)}"/>\n` +
          `    <xhtml:link rel="alternate" hreflang="en" href="${xml(SITE + en)}"/>\n` +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${xml(SITE + tr)}"/>\n  </url>`,
      )
      .join('\n');
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    pair('/', '/en/', newer(updated.home, last)) +
    '\n' +
    `  <url>\n    <loc>${SITE}/galaxy/</loc>\n    <lastmod>${newer(updated.galaxy, last)}</lastmod>\n  </url>\n` +
    pair(listPath('tr'), listPath('en'), newer(updated.posts, last)) +
    '\n' +
    pair(planetCopy.tr.path, planetCopy.en.path, newer(updated.planet, planetDay)) +
    '\n' +
    pair(workshop.tr.path, workshop.en.path, updated.workshop) +
    '\n' +
    pair(colophon.tr.path, colophon.en.path, updated.colophon) +
    '\n' +
    posts.map((p) => pair(postPath(p, 'tr'), postPath(p, 'en'), p.date)).join('\n') +
    `\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
