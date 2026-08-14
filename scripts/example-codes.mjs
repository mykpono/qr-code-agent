// Example QR codes shown on landing pages.
//
// These are the same payloads and styles the widget would emit if you typed
// the URL, picked the matching use-case template, set ECC to Q, and hit
// Download SVG. The encoder is src/lib/qr.js — never a mock matrix.
//
// Refresh committed files with: node scripts/gen-examples.mjs
// Kept out of `npm run build` on purpose (same reason as gen-og.mjs): the
// PNGs are committed so Vercel does not have to regenerate them.

export const OUT_PX = 512;

export const EXAMPLE_CODES = [
  {
    slug: 'google-maps-qr-code',
    // Public Maps search URL — a scan opens Times Square, proving the type.
    payload: 'https://www.google.com/maps/search/?api=1&query=Times+Square+New+York',
    ecc: 'Q',
    fg: '#6d4dff',
    bg: '#ffffff',
    dot: 'square',
    finder: 'square',
  },
  {
    slug: 'qr-codes-for-reviews',
    payload: 'https://qrcodeagent.net/google-review-qr-code',
    ecc: 'Q',
    // USECASE "reviews" template in Generator.jsx
    fg: '#2f7d32',
    bg: '#eff7ef',
    dot: 'rounded',
    finder: 'rounded',
  },
  {
    slug: 'qr-codes-for-flyers-posters',
    payload: 'https://qrcodeagent.net/?utm_source=flyer&utm_medium=print&utm_campaign=example',
    ecc: 'Q',
    // USECASE "flyer" template
    fg: '#9d174d',
    bg: '#fdf2f8',
    dot: 'diamond',
    finder: 'leaf',
  },
  {
    slug: 'qr-codes-for-table-tents',
    payload: 'https://qrcodeagent.net/menu-qr-code',
    ecc: 'Q',
    // USECASE "tableTent" template
    fg: '#9a3412',
    bg: '#fdf3ec',
    dot: 'square',
    finder: 'square',
  },
];
