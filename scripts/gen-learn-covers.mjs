// Generate Learn cover + in-article example QRs from the real encoder.
//
//   node scripts/gen-learn-covers.mjs
//
// OUT of `npm run build` on purpose (same reason as gen-og.mjs / D-009): the
// PNGs are committed, so Vercel does not need this script. The codes themselves
// come from src/lib/qr.js — the same qrcode-generator path the widget uses.
// Never hand-draw a matrix. Refresh after changing encoder defaults or presets.
//
// Approach B from docs/BRIEF-learn-cover-images.md: styled QR on brand paper.
// Each article gets a 1200×900 feature, a 1200×675 thumb, and a square master.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import jsQR from 'jsqr';
import { getMatrix, buildSVG } from '../src/lib/qr.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = `${ROOT}public/assets/learn`;

const PAGE = '#eceef2';       // --page, Paper
const WASH = '#ece7ff';       // --brand-soft
const SURFACE = '#ffffff';
const BRAND = '#6d4dff';      // --brand-mark (non-text)

const QR_PX = 1024;
const FEATURE = { w: 1200, h: 900 };
const THUMB = { w: 1200, h: 675 };

/** Coffee-cup mark — our own icon, not a QR, not a third-party logo. */
function coffeeCupSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
<rect width="256" height="256" fill="#ffffff"/>
<path d="M104 36c0 12 10 12 10 24s-10 12-10 24" fill="none" stroke="#6f4e37" stroke-width="10" stroke-linecap="round"/>
<path d="M140 36c0 12 10 12 10 24s-10 12-10 24" fill="none" stroke="#6f4e37" stroke-width="10" stroke-linecap="round"/>
<path d="M70 100h104l-11 88c-2 16-16 28-33 28h-16c-17 0-31-12-33-28z" fill="#6f4e37"/>
<path d="M174 116c32 4 36 52 4 58" fill="none" stroke="#6f4e37" stroke-width="16" stroke-linecap="round"/>
<ellipse cx="122" cy="228" rx="70" ry="11" fill="#6f4e37"/>
</svg>`;
}

function pngDataUrl(buf) {
  return `data:image/png;base64,${Buffer.from(buf).toString('base64')}`;
}

function raster(svg, width) {
  return new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  }).render().asPng();
}

function buildCode({ payload, ecc, fg, bg, dot, finder, logoDataUrl, logoShape, logoBorder }) {
  const matrix = getMatrix(payload, ecc);
  const svg = buildSVG(matrix, QR_PX, fg, bg, dot, finder, logoDataUrl, logoShape, logoBorder, 1);
  return { matrix, png: raster(svg, QR_PX) };
}

function composeCard(qrHref, { w, h }) {
  const q = Math.round(Math.min(w, h) * 0.72);
  const cx = w / 2, cy = h / 2;
  const pad = Math.round(q * 0.08);
  const card = q + pad * 2;
  const cardX = cx - card / 2, cardY = cy - card / 2;
  const qx = cx - q / 2, qy = cy - q / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="${PAGE}"/><stop offset="1" stop-color="${WASH}"/>
  </linearGradient>
  <filter id="sh" x="-25%" y="-25%" width="150%" height="150%">
    <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1c1238" flood-opacity="0.14"/>
  </filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#wash)"/>
<rect x="${cardX}" y="${cardY}" width="${card}" height="${card}" rx="28" fill="${SURFACE}" filter="url(#sh)"/>
<image href="${qrHref}" x="${qx}" y="${qy}" width="${q}" height="${q}"/>
</svg>`;
  return raster(svg, w);
}

function tryDecodePng(png, label) {
  const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" width="${QR_PX}" height="${QR_PX}">
<image href="${pngDataUrl(png)}" width="${QR_PX}" height="${QR_PX}"/>
</svg>`;
  const img = new Resvg(wrapped, { fitTo: { mode: 'width', value: QR_PX }, font: { loadSystemFonts: false } }).render();
  const got = jsQR(new Uint8ClampedArray(img.pixels), img.width, img.height);
  if (got) console.log(`  jsQR read ${label}: ${got.data}`);
  else console.log(`  jsQR could not read ${label} (styled/logo — phone scanners are the real test)`);
  return got;
}

const coffeeLogo = pngDataUrl(raster(coffeeCupSvg(), 256));
const brandLogo = pngDataUrl(readFileSync(`${ROOT}public/assets/logo.png`));

// Coffee shop industry preset from Generator.jsx INDUSTRY[], plus a cup mark.
// Logo article: the None reset (plain violet, square modules) with the
// Organization mark — the example the logo guide is teaching.
const ARTICLES = [
  {
    slug: 'coffee-shop-qr-code-guide',
    payload: 'https://qrcodeagent.net/menu-qr-code',
    ecc: 'H',
    fg: '#6f4e37',
    bg: '#f3e9dd',
    dot: 'square',
    finder: 'leaf',
    logoDataUrl: coffeeLogo,
    logoShape: 'circle',
    logoBorder: true,
    note: 'Coffee shop industry preset + coffee-cup centre mark',
  },
  {
    slug: 'add-logo-without-breaking-qr-code',
    payload: 'https://qrcodeagent.net/qr-code-with-logo',
    ecc: 'H',
    fg: BRAND,
    bg: SURFACE,
    dot: 'square',
    finder: 'square',
    logoDataUrl: brandLogo,
    logoShape: 'circle',
    logoBorder: true,
    note: 'None (plain violet) + Organization logo.png, ECC H, plate border on',
  },
];

mkdirSync(OUT, { recursive: true });

const manifest = [
  '# Learn example QR codes',
  '',
  'Generated by `scripts/gen-learn-covers.mjs` from `src/lib/qr.js` (the same',
  'encoder the widget uses). Do not replace these with AI-drawn matrices.',
  '',
  'Regenerate: `node scripts/gen-learn-covers.mjs`',
  '',
];

for (const a of ARTICLES) {
  const { png } = buildCode(a);
  const href = pngDataUrl(png);
  writeFileSync(`${OUT}/${a.slug}-qr.png`, png);
  writeFileSync(`${OUT}/${a.slug}-feature.png`, composeCard(href, FEATURE));
  writeFileSync(`${OUT}/${a.slug}-thumb.png`, composeCard(href, THUMB));
  tryDecodePng(png, a.slug);
  const kb = (name) => Math.round(readFileSync(`${OUT}/${a.slug}-${name}.png`).length / 1024);
  console.log(`wrote ${a.slug}  qr ${kb('qr')} KB  feature ${kb('feature')} KB  thumb ${kb('thumb')} KB`);
  manifest.push(`## ${a.slug}`, '');
  manifest.push(`- payload: \`${a.payload}\``);
  manifest.push(`- ECC: ${a.ecc}`);
  manifest.push(`- fg/bg: ${a.fg} on ${a.bg}`);
  manifest.push(`- pattern/finder: ${a.dot} / ${a.finder}`);
  manifest.push(`- logo: ${a.note}`);
  manifest.push(`- files: \`${a.slug}-qr.png\`, \`${a.slug}-feature.png\` (1200×900), \`${a.slug}-thumb.png\` (1200×675)`);
  manifest.push('');
}

writeFileSync(`${OUT}/MANIFEST.md`, manifest.join('\n'));
console.log('wrote public/assets/learn/MANIFEST.md');
