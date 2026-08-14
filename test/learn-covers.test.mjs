// Learn cover examples — real codes from src/lib/qr.js, committed PNGs.
//
// scripts/gen-learn-covers.mjs writes these. They must stay scannable: a fake
// matrix on a QR product site is a trust failure (CLAUDE.md 2–3, D-020).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';
import { Resvg } from '@resvg/resvg-js';

const root = fileURLToPath(new URL('../', import.meta.url));

const EXAMPLES = [
  {
    slug: 'coffee-shop-qr-code-guide',
    payload: 'https://qrcodeagent.net/menu-qr-code',
    page: 'learn/coffee-shop-qr-code-guide',
    hubHref: '/learn/coffee-shop-qr-code-guide',
  },
  {
    slug: 'add-logo-without-breaking-qr-code',
    payload: 'https://qrcodeagent.net/qr-code-with-logo',
    page: 'learn/add-logo-without-breaking-qr-code',
    hubHref: '/learn/add-logo-without-breaking-qr-code',
  },
];

function pngSize(buf) {
  assert.equal(buf.slice(1, 4).toString(), 'PNG', 'not a PNG');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function decodePng(buf) {
  const href = `data:image/png;base64,${buf.toString('base64')}`;
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<image href="${href}" width="${w}" height="${h}"/></svg>`;
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { loadSystemFonts: false } }).render();
  return jsQR(new Uint8ClampedArray(img.pixels), img.width, img.height);
}

const pages = JSON.parse(readFileSync(root + 'src/content/pages.json', 'utf8'));
const bySlug = Object.fromEntries(pages.pages.map((p) => [p.slug || 'home', p]));
const hub = bySlug.learn;

test('Page.astro swaps the stripe for an img when cover is set', () => {
  const src = readFileSync(root + 'src/components/Page.astro', 'utf8');
  assert.match(src, /art\.cover/, 'hub cards should render art.cover');
  assert.match(src, /page\.cover/, 'articles should render page.cover');
  assert.match(src, /page\.featured\.cover/, 'featured should keep a stripe fallback');
});

for (const ex of EXAMPLES) {
  test(`${ex.slug}: committed QR decodes to the documented URL`, () => {
    const f = root + `public/assets/learn/${ex.slug}-qr.png`;
    assert.ok(existsSync(f), `missing ${f} — run npm run learn-covers`);
    const buf = readFileSync(f);
    const { w, h } = pngSize(buf);
    assert.equal(w, 1024);
    assert.equal(h, 1024);
    const got = decodePng(buf);
    assert.ok(got, `${ex.slug} failed to decode`);
    assert.equal(got.data, ex.payload);
  });

  test(`${ex.slug}: feature and thumb frames are the right size`, () => {
    const feature = pngSize(readFileSync(root + `public/assets/learn/${ex.slug}-feature.png`));
    const thumb = pngSize(readFileSync(root + `public/assets/learn/${ex.slug}-thumb.png`));
    assert.deepEqual(feature, { w: 1200, h: 900 });
    assert.deepEqual(thumb, { w: 1200, h: 675 });
  });

  test(`${ex.slug}: pages.json points at the committed files`, () => {
    const article = bySlug[ex.page];
    assert.equal(article.cover, `/assets/learn/${ex.slug}-feature.png`);
    const card = hub.articles.find((a) => a.href === ex.hubHref);
    assert.ok(card, `hub card missing for ${ex.hubHref}`);
    assert.equal(card.cover, `/assets/learn/${ex.slug}-thumb.png`);
  });
}

test('MANIFEST documents the same payloads the files encode', () => {
  const md = readFileSync(root + 'public/assets/learn/MANIFEST.md', 'utf8');
  for (const ex of EXAMPLES) {
    assert.match(md, new RegExp(`payload: \`${ex.payload.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\``));
  }
});
