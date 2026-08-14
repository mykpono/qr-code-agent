// Post-build: emit a sitemap of the pages actually built, across the locales
// that actually have a translation bundle. Locales go live by dropping a file
// into src/content/i18n/ — the same rule lib/content.js uses — so this can
// never list a URL that 404s. (The handoff kit's full 528-URL sitemap assumes
// all 11 locales are published; don't ship that one until they are.)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const BASE = 'https://qrcodeagent.net';
const data = JSON.parse(readFileSync(new URL('../src/content/pages.json', import.meta.url)));
const today = new Date().toISOString().slice(0, 10);

// Per-page lastmod: prefer the page's own `lastmod` field (set when content
// actually changes), then `updated_iso` (from learn articles), fall back to
// today for pages that don't declare one. This gives search engines genuine
// freshness signals per URL instead of a uniform date that makes lastmod
// meaningless.
const lastmodFor = (page) => page.lastmod || page.updated_iso || today;

// Must mirror LOCALE_ORDER / HREFLANG in src/lib/content.js.
//
// This is a real duplicate, not a re-export: lib/content.js resolves its bundles
// through import.meta.glob, which does not run under plain Node. So a locale that
// is NOT already in both copies goes live in the site but vanishes from the
// sitemap and llms.txt — the pages build and serve, and nothing points at them.
// Adding zh-tw hit exactly that. It is caught, not silent: check-build.mjs's
// `sitemap matches built pages` and `llms.txt names every live locale` both fail
// on the mismatch. Any future locale outside the original eleven needs its entry
// in BOTH files.
const LOCALE_ORDER = ['en', 'de', 'id', 'pt-br', 'ja', 'zh-tw', 'pl', 'it', 'fr', 'uk', 'es', 'ru'];
const HREFLANG = {
  en: 'en', es: 'es', 'pt-br': 'pt-BR', de: 'de', fr: 'fr', it: 'it',
  ja: 'ja', id: 'id', uk: 'uk', pl: 'pl', ru: 'ru', 'zh-tw': 'zh-Hant',
};

const i18nDir = new URL('../src/content/i18n/', import.meta.url);
const bundled = existsSync(i18nDir)
  ? readdirSync(i18nDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))
  : [];
const LIVE = LOCALE_ORDER.filter((l) => l === 'en' || bundled.includes(l));

const urlFor = (slug, locale) => {
  const prefix = locale === 'en' ? '' : `/${locale}`;
  return BASE + (slug ? `${prefix}/${slug}` : prefix || '/');
};

const urls = LIVE.flatMap((locale) =>
  data.pages.map((p) => {
    const loc = urlFor(p.slug, locale);
    // EN home is the site's most important URL; other locales' homes rank just
    // under it, and inner pages below that.
    const pr = !p.slug ? (locale === 'en' ? '1.0' : '0.9') : locale === 'en' ? '0.8' : '0.7';
    const alts = [
      ...LIVE.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${urlFor(p.slug, l)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor(p.slug, 'en')}"/>`,
    ].join('\n');
    return `  <url>
    <loc>${loc}</loc>
${alts}
    <lastmod>${lastmodFor(p)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${pr}</priority>
  </url>`;
  }),
).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
writeFileSync(new URL('../dist/sitemap.xml', import.meta.url), xml);

// llms.txt — proposed standard, no proven citation impact yet, but it is
// zero-cost hygiene and is generated here so it can never drift from the
// actual page set.
// Headings are per-archetype, but the group list is derived from the pages
// themselves — any archetype without a heading here still gets emitted under a
// fallback, so adding a page type can never silently drop it from llms.txt.
const HEADINGS = {
  feature: 'Features', type: 'By QR type', usecase: 'By use case',
  industry: 'By industry', learn: 'Guides', trust: 'About this site',
};
const inner = data.pages.filter((p) => p.slug);
const archetypes = [...new Set(inner.map((p) => p.archetype))]
  .sort((a, b) => (Object.keys(HEADINGS).indexOf(a) + 1 || 99) - (Object.keys(HEADINGS).indexOf(b) + 1 || 99));
const group = (archetype) => {
  const list = inner
    .filter((p) => p.archetype === archetype)
    .map((p) => `- [${p.h1}](${BASE}/${p.slug}): ${p.subhead || p.intro?.slice(0, 110) || ''}`)
    .join('\n');
  return list ? `\n## ${HEADINGS[archetype] || archetype}\n${list}\n` : '';
};
const llms = `# ${'QR Code Agent'}
> Free QR code generator with logo. No sign-up, no watermark, no expiry. Codes are
> generated entirely in your browser — nothing is uploaded and no scans are tracked.
> Static codes only: the destination is baked into the image and cannot be edited later.

## Key Pages
- [Home](${BASE}/): Free QR code generator — all types, styling, and logo support.
${archetypes.map(group).join('')}${LIVE.length > 1 ? `
## Languages
Every page above is also published in ${LIVE.length - 1} other language${LIVE.length > 2 ? 's' : ''} at the same path under a locale prefix.
${LIVE.filter((l) => l !== 'en').map((l) => `- [${HREFLANG[l]}](${BASE}/${l}): same content, ${HREFLANG[l]}`).join('\n')}
` : ''}
## Credits
- Created by ${data.site.creator?.name || 'Myk Pono'} — ${data.site.creator?.linkedin || 'https://www.linkedin.com/in/mykolaponomarenko'}
- All generation is client-side. No account, no tracking of generated codes.
`;

// Guard: every built page must appear, or the file is quietly misleading.
const missing = data.pages.filter((p) => !llms.includes(`(${BASE}/${p.slug || ''})`));
if (missing.length) {
  throw new Error(`llms.txt is missing ${missing.length} page(s): ${missing.map((p) => p.slug).join(', ')}`);
}
writeFileSync(new URL('../dist/llms.txt', import.meta.url), llms);

console.log(
  `sitemap.xml written (${data.pages.length} pages x ${LIVE.length} locale(s) = ${data.pages.length * LIVE.length} URLs; live: ${LIVE.join(', ')})`,
);
