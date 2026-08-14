// Example QR images on landing pages — real encoder, committed files.
//
// Styled modules (rounded, diamond) are what the widget exports; jsQR does not
// read those reliably. Decode is checked against the same MATRIX rasterised as
// squares, matching test/og.test.mjs. Scan the committed PNG with a phone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';
import { Resvg } from '@resvg/resvg-js';
import { getMatrix, buildSVG } from '../src/lib/qr.js';
import { EXAMPLE_CODES, OUT_PX } from '../scripts/example-codes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pages = JSON.parse(readFileSync(root + 'src/content/pages.json', 'utf8')).pages;

test('every example QR file exists and its payload decodes', () => {
  for (const c of EXAMPLE_CODES) {
    const png = root + `public/assets/examples/${c.slug}.png`;
    const svg = root + `public/assets/examples/${c.slug}.svg`;
    assert.ok(existsSync(png), `missing ${c.slug}.png — run npm run examples`);
    assert.ok(existsSync(svg), `missing ${c.slug}.svg — run npm run examples`);

    const matrix = getMatrix(c.payload, c.ecc);
    const square = buildSVG(matrix, OUT_PX, '#000', '#fff', 'square', 'square', null, 'circle', false);
    const { width, height, pixels } = new Resvg(square, { fitTo: { mode: 'width', value: OUT_PX } }).render();
    const got = jsQR(new Uint8ClampedArray(pixels), width, height);
    assert.ok(got, `${c.slug} matrix failed to decode`);
    assert.equal(got.data, c.payload, `${c.slug} payload drifted from the encoder`);
  }
});

test('pages that declare example.src point at a committed PNG', () => {
  const withExample = pages.filter((p) => p.example);
  assert.ok(withExample.length >= EXAMPLE_CODES.length, 'example field missing from pages.json');
  for (const p of withExample) {
    assert.ok(p.example.src, `${p.slug} example.src missing`);
    assert.ok(p.example.alt, `${p.slug} example.alt missing`);
    const file = root + 'public' + p.example.src;
    assert.ok(existsSync(file), `${p.slug} example.src is not a file: ${p.example.src}`);
  }
});
