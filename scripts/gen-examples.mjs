// Generate the in-page example QR images from the live widget encoder.
//
//   node scripts/gen-examples.mjs  →  public/assets/examples/{slug}.{svg,png}
//
// Same path as Download SVG in the generator: getMatrix + buildSVG in
// src/lib/qr.js, then resvg for the PNG. Do not AI-draw these matrices.

import { writeFileSync, mkdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { getMatrix, buildSVG } from '../src/lib/qr.js';
import { EXAMPLE_CODES, OUT_PX } from './example-codes.mjs';

const DIR = 'public/assets/examples';
mkdirSync(DIR, { recursive: true });

for (const c of EXAMPLE_CODES) {
  const matrix = getMatrix(c.payload, c.ecc);
  const svg = buildSVG(matrix, OUT_PX, c.fg, c.bg, c.dot, c.finder, null, 'circle', false);
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: OUT_PX },
    font: { loadSystemFonts: false },
  }).render().asPng();
  writeFileSync(`${DIR}/${c.slug}.svg`, svg);
  writeFileSync(`${DIR}/${c.slug}.png`, png);
  console.log(`wrote ${c.slug}  ${matrix.length}×${matrix.length}  ${Math.round(png.length / 1024)} KB png`);
}
