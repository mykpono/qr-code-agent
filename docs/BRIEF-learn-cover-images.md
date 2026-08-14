# Design Brief — Learn Article Cover Images

**For:** Content + design (AI image gen + QR Code Agent generator + light compositing)
**Product:** QR Code Agent — Learn hub + article cards (`https://qrcodeagent.net/learn`)
**Deliverable:** Unique cover art for every Learn guide (featured + grid), wired into the site
**Status:** Ready to produce · Created 2026-08-03
**Related:** live hub placeholders in `Page.astro` / `app.css`; OG pipeline in `scripts/gen-og.mjs` (D-009); CLAUDE.md rules 2–3 (never fake a QR)

---

## 1. Context & problem

### What we have today

The [Learn hub](https://qrcodeagent.net/learn) ships **12 guides** (1 featured cornerstone + 11 grid cards). Every cover is a CSS striped placeholder:

- Featured: `.feat .art .stripe` → label `ARTICLE COVER`
- Grid: `.art-card .thumb .s` → label `COVER`

There is **no image asset pipeline** for Learn covers. Site-wide social share art is a single committed product shot (`public/assets/og.png` via `gen-og.mjs`) — deliberately one image for all pages, not per-article art.

### What's wrong with that

1. **The hub looks unfinished** — striped placeholders read as “coming soon,” which undercuts topical authority the Learn cluster is meant to build.
2. **Cards don’t differentiate** — category chips alone don’t help a scanner pick the right guide.
3. **Missed brand proof** — every cover is a chance to show a *real* code from our generator in a real context (menu, poster, phone, packaging).

### Goal

Ship a **coherent cover system** that:

1. Looks editorial and on-brand on `/learn` and (optionally) at the top of each article.
2. Uses **our generator** for any QR that appears in the frame — never an AI-drawn matrix.
3. Is cheap to extend when new Learn articles ship.

**Success looks like:** a visitor on `/learn` sees distinct, scannable-feeling covers; zooming a QR in a cover still opens a real destination (or a documented demo URL).

### Non-goals

- Per-locale cover variants (i18n titles stay in HTML; art is locale-agnostic).
- Replacing the site-wide `og.png` product shot (D-009 stays). Per-article OG can be a later phase.
- Photoreal stock of competitors’ UIs, fake “Best of 2026” screenshots, or logos we don’t own.
- Hand-drawing QR motifs (forbidden — CLAUDE.md rule 2–3).

---

## 2. Recommended approach: hybrid (AI scene + real QR)

### Why not “just AI”?

Image models invent QR-like noise. On a QR product site, **fake codes are a trust failure** — even if the card is decorative. Our own rules already say: mock matrices are only for tiny decorative swatches; anything that looks like a real code must come from the encoder.

### Why not “just screenshot the widget”?

Full-widget shots work for OG (`gen-og.mjs`). For Learn cards they are repetitive (same chrome every time) and don’t illustrate the article’s *situation* (restaurant table tent, print ruler, logo overlay, etc.).

### The hybrid pipeline (recommended)

```
┌─────────────────────┐     ┌──────────────────────┐     ┌────────────────────┐
│ 1. AI background    │     │ 2. Real QR from      │     │ 3. Composite +     │
│    (NO QR in prompt)│  +  │    qrcodeagent.net   │  →  │    export WebP/PNG │
│    scene / props    │     │    (PNG or SVG)      │     │    commit assets   │
└─────────────────────┘     └──────────────────────┘     └────────────────────┘
```

1. **Generate a scene** with AI (or photo + light edit) that leaves a clear **quiet zone** where a code will sit — empty table tent face, blank sticker, phone screen rectangle, poster panel, packaging panel.
2. **Export a real QR** from our generator with article-appropriate style (preset, colors, ECC, optional logo).
3. **Composite** the PNG/SVG onto the scene (Figma, Photoshop, Affinity, or a small Node/resvg script). Optionally add a soft paper/shadow so it feels printed, not pasted.
4. **Crop** to the two required frames (featured + thumb) and commit under `public/assets/learn/`.

### Alternative approaches (ranked)

| Approach | Pros | Cons | When to use |
|----------|------|------|-------------|
| **A. Hybrid (recommended)** | Real codes; unique scenes; on-brand | Needs compositing step | Default for all covers |
| **B. Product-only** — styled QR on brand soft violet / paper with subtle props | Fast, consistent, zero AI risk | Less “editorial,” more product tile | Fill gaps / basics articles |
| **C. Full AI including QR** | One click | Unscannable fake codes; brand risk | **Do not use** |
| **D. Pure photography** | Highest credibility | Cost, licensing, slow | Cornerstone only if budget allows |

---

## 3. Visual system

### Brand anchors (from shipped tokens)

| Token | Value | Use in covers |
|-------|-------|----------------|
| Paper page | `#eceef2` | Soft studio backdrops |
| Surface white | `#ffffff` | Cards, table tents, device bezels |
| Brand soft | `#ece7ff` | Accent washes (replaces current stripe fill) |
| Brand mark (non-text) | `#6d4dff` | QR foreground default, accent edges |
| Brand text | `#5d3ff0` | Avoid large type blocks in art; titles live in HTML |
| Gradients | `#7b5cff → #a24dff` | Sparse — CTA energy, not full-bleed purple |

Typography on covers: **prefer none**. Titles and categories already sit in the card body. If a tiny caption is needed (e.g. “2.5 cm”), use IBM Plex Mono–like mono, not Inter/Roboto.

### Composition rules

1. **One job** — each cover illustrates *one* idea from the article (comparison, size rule, logo, WiFi tent, etc.).
2. **QR is the subject or a clear secondary** — not a tiny watermark in the corner.
3. **Quiet zone** — leave ≥4 modules of clear margin around any composited code (same rule we teach).
4. **Contrast** — dark modules on light ground by default; if colored, keep dark-on-light and avoid inverted “white on dark” unless the article is specifically about color pitfalls (and then show the *failure* carefully labeled, or show a good vs bad pair).
5. **No fake UI chrome** of our generator unless it is a real screenshot (see §5 for the “generators 2026” article).
6. **Avoid** purple-glow AI clichés, floating holographic QR cubes, and dense dashboard collages.
7. **Atmosphere over flat fill** — soft gradient, paper grain, shallow depth of field, or a real surface (wood, laminate, kraft). Flat single-color fills are allowed only for the “product tile” fallback (Approach B).

### Motion (optional later)

Not required for v1. If we add hover later: gentle scale on `.thumb img` only — no animated QR noise.

---

## 4. Technical specs

### Frame sizes (2 exports per article)

| Slot | CSS today | Export size | Aspect | File |
|------|-----------|-------------|--------|------|
| **Featured** (cornerstone) | `.feat .art` ~ square-ish panel | **1200 × 900** | 4:3 | `public/assets/learn/{slug}-feature.webp` |
| **Grid thumb** | `.art-card .thumb` height 130px | **1200 × 675** | 16:9 | `public/assets/learn/{slug}-thumb.webp` |

Also keep a master **1600 × 1200 PNG** (or SVG+PNG stack) as the working file if we want print/social crops later.

**Format:** WebP primary (quality ~82), PNG fallback optional. Keep files under ~120 KB thumb / ~220 KB feature where possible.

**Naming:** slug matches `pages.json` without `learn/` prefix, e.g. `restaurant-qr-code-guide-thumb.webp`.

### Wiring (implementation note — after assets exist)

Today:

```astro
<div class="art"><div class="stripe">{t.section.articleCover}</div></div>
<div class="thumb"><div class="s">{t.section.cover}</div></thumb>
```

Target:

- Add optional `cover` (and featured `cover`) paths on learn hub entries in `pages.json`.
- Render `<img>` with width/height, `loading="lazy"` (eager for featured), `alt` from article title.
- Keep striped placeholder as CSS fallback when `cover` is missing so WIP articles don’t break the layout.
- Article pages themselves: optional hero image under the byline (same feature asset) — nice-to-have, not blocking hub ship.

Do **not** invent new card layouts; swap the hatch for an image inside the existing `.art` / `.thumb` frames.

### Accessibility & SEO

- `alt` = article title (or short descriptive: “Restaurant table tent with menu QR code”).
- Decorative-only variants: empty alt only if the adjacent heading already names the piece (prefer descriptive alt).
- No text-as-image for H1s.

---

## 5. Generator recipe (how we make the “real QR” layer)

Use the live tool: [qrcodeagent.net](https://qrcodeagent.net) (or local `npm run dev`).

### Shared defaults for Learn covers

| Setting | Value | Why |
|---------|-------|-----|
| Content | Stable demo URL (see per-article) | Codes should scan to something we control |
| ECC | **Q** default; **H** if logo on code | Matches our teaching |
| Style | Preset matching article, or plain violet `#6d4dff` on white | Brand-consistent |
| Export | **PNG** for photo composites; **SVG** if the scene is flat/vector | Sharp at any size |
| Logo on code | Only when the article is about logos | Don’t clutter every cover |

### Demo destinations (suggested)

Prefer encoding URLs we own so a curious scan isn’t weird:

| Use | URL |
|-----|-----|
| Generic | `https://qrcodeagent.net/` |
| Menu / restaurant | `https://qrcodeagent.net/menu-qr-code` |
| WiFi article | WiFi payload *or* link to `/wifi-qr-code` (WiFi payloads show SSID — use a fictional guest network) |
| Logo article | `https://qrcodeagent.net/qr-code-with-logo` |
| Safe / trust | `https://qrcodeagent.net/learn/are-qr-codes-safe` |

Document the exact payload in a small `public/assets/learn/MANIFEST.md` when exporting so regenerations stay consistent.

---

## 6. Per-article creative brief

Prompts below are for **background/scene only**. Always append the negative constraint:

> **No QR codes, no barcodes, no matrix patterns, no pixel grids that look like QR codes, no fake phone UI with codes.** Leave a clear empty rectangular area for a code to be added later.

### Featured — Restaurant guide  
`learn/restaurant-qr-code-guide`

- **Concept:** Laminated table tent on a restaurant table (warm wood, soft bokeh dining room). Front panel blank/cream for the code.
- **QR layer:** Menu-style preset or violet-on-cream; optional small “Menu” frame CTA; link to menu tool page.
- **Mood:** Hospitality, practical, not fancy-foodstock.
- **Priority:** P0 — hub hero.

### Basics — QR vs barcode  
`learn/qr-code-vs-barcode`

- **Concept:** Split composition — left: classic UPC bars on a product package edge; right: empty square quiet zone for our QR. Soft packaging paper texture.
- **QR layer:** High-contrast black/violet on white, no logo.
- **Mood:** Technical comparison, clean studio.

### Basics — QR vs short link  
`learn/qr-code-vs-short-link`

- **Concept:** Phone browser address bar with a short path *beside* a blank sticker on a postcard — two halves of one problem.
- **QR layer:** URL code to homepage.
- **Mood:** Digital + print meeting.

### Basics — Best free generators 2026  
`learn/best-free-qr-code-generators-2026`

- **Concept:** Prefer **Approach B** or a **real screenshot** of *our* widget (Playwright, same spirit as `gen-og.mjs`) cropped to preview + download — not AI fake competitor UIs.
- **QR layer:** Built into the screenshot (already real).
- **Mood:** Product-honest; avoid “versus logos” collage.

### Printing — Print size  
`learn/qr-code-print-size`

- **Concept:** Desk ruler / scale next to blank print squares at different sizes (business card vs poster callout). Soft paper gray.
- **QR layer:** Same design at 2–3 physical sizes in the composite (still one encoded URL).
- **Mood:** Measurement, craft, clarity.

### Basics — Static vs dynamic  
`learn/static-vs-dynamic-qr-codes`

- **Concept:** Two paths metaphor without tech jargon — a fixed stone path vs a switchable signpost; or a locked URL slug vs a redirect arrow. Keep abstract and light.
- **QR layer:** One solid static-looking code (no “analytics dashboard” fake UI).
- **Mood:** Conceptual, calm.

### Design — Logo without breaking  
`learn/add-logo-without-breaking-qr-code`

- **Concept:** Close-up of a QR with a **real** center logo plate from our generator (export with logo on, ECC H). Background: brand-soft wash + paper.
- **QR layer:** *Is* the hero — generate entirely in-product; light AI only for backdrop if needed.
- **Mood:** Design craft, scannability.

### Basics — PNG or SVG  
`learn/png-or-svg-qr-code`

- **Concept:** File-type metaphor — pixel magnifier vs clean vector paths; two download tiles. Or Approach B with “PNG / SVG” mono labels *outside* the code.
- **QR layer:** Pair of exports (raster vs vector look) of the same payload.
- **Mood:** Practical geeky.

### Design — Colors that scan  
`learn/qr-code-colors-that-scan`

- **Concept:** Swatch strip of good dark-on-light combos; one muted “fail” swatch (light-on-light) clearly secondary.
- **QR layer:** 2–3 real colored codes from the generator (not AI color blobs).
- **Mood:** Design system / swatches.

### By industry — WiFi cafes & hotels  
`learn/wifi-qr-codes-cafes-hotels`

- **Concept:** Cafe table tent or hotel desk card saying guest WiFi context (props: cup, key card) with blank panel for code.
- **QR layer:** Real WiFi payload (`WIFI:T:WPA;S:GuestDemo;P:…;;`) *or* URL to wifi tool — prefer WiFi payload for authenticity; fictional network only.
- **Mood:** Hospitality, helpful.

### Basics — QR vs NFC  
`learn/qr-code-vs-nfc`

- **Concept:** Phone hovering over a sticker (QR side) next to a small NFC tag / tap icon on a card — hardware vs print.
- **QR layer:** URL code on the sticker area.
- **Mood:** Side-by-side tech choice.

### Basics — Code stopped working  
`learn/qr-code-not-working`

- **Concept:** Weathered / wrinkled print, coffee ring near (not on) a code, or faded laminate — “what went wrong” atmosphere. Don’t destroy the quiet zone in the final composite.
- **QR layer:** Clean real code; damage is in the *scene*, or a second inset “damaged” crop that is clearly illustrative.
- **Mood:** Troubleshooting, empathetic.

### Basics — Are QR codes safe?  
`learn/are-qr-codes-safe`

- **Concept:** Lock / shield metaphor kept light — phone scan preview showing a clear HTTPS URL, not malware tropes or skulls.
- **QR layer:** Code pointing at the safety article or homepage.
- **Mood:** Trust, calm, no fearmongering.

---

## 7. AI prompt template

Copy-paste base (Midjourney / Flux / Ideogram / ChatGPT Images — adjust syntax):

```
Editorial product photo for a tech blog cover, soft natural light, shallow depth of field.
Subject: [SCENE FROM §6].
Surface: [paper / wood / laminate]. Color grade: cool gray #eceef2 and soft violet #ece7ff accents,
white cards, no neon, no holographic effects, no purple glow.
Leave a large empty light rectangle / panel / sticker area in [position] for a QR code to be
composited later. Minimal text, no logos of real brands, no watermarks.
Style: clean modern editorial, not stock-photo cheesy, not cyberpunk.
-- negative: QR code, barcode, datamatrix, pixel matrix, UI screenshot, watermark, unreadable text
```

**After generation:** reject any frame where the model drew a code anyway; regenerate or inpaint the panel clean before compositing.

---

## 8. Production workflow (checklist)

### Batch order

1. P0 featured restaurant  
2. P1 high-traffic / distinctive: print size, logo, static vs dynamic, WiFi  
3. P2 comparisons: barcode, short link, NFC, colors, PNG/SVG  
4. P3: generators 2026 (screenshot path), not working, safe  

### Per cover

- [ ] Scene approved (no accidental QR)
- [ ] Real QR exported; payload recorded in MANIFEST
- [ ] Phone camera scan test of composited PNG (yes, really)
- [ ] Feature 1200×900 + thumb 1200×675 WebP
- [ ] Filenames match slug
- [ ] Hub wired (`cover` field) + visual check desktop/mobile
- [ ] Optional: article hero

### Engineering follow-up (small PR)

1. `pages.json` — `cover` / `coverFeature` paths on learn hub + featured  
2. `Page.astro` — `<img>` with fallback stripe  
3. `app.css` — `object-fit: cover` on thumb/feature images  
4. Tests — optional assert files exist when `cover` set (check-build style)

Estimate: **~0.5 day** engineering once assets exist; **~1–2 days** art for all 12 if hybrid batching is tight.

---

## 9. Decision summary

| Decision | Choice |
|----------|--------|
| Method | **Hybrid: AI/photo scene + real QR from our generator** |
| Forbidden | AI-generated QR matrices as final art |
| Locales | One art set for all languages |
| OG unfurls | Keep global `og.png` for now; per-article OG later if needed |
| Fallback | Keep CSS stripe when `cover` missing |
| Source of truth for QR look | Live generator presets / tokens — not redrawn |

---

## 10. Open questions for owner

1. **Scan policy:** Should every cover QR scan to a real URL, or is a clearly non-interactive crop OK for thumbs under 130px? (Recommendation: still real; tiny thumbs remain scannable when opened.)
2. **Article heroes:** Hub-only first, or hub + article top image in the same PR?
3. **Tooling:** Manual Figma composite vs a small `scripts/gen-learn-covers.mjs` that pastes QR PNGs onto approved backgrounds?
4. **Generators 2026 cover:** Confirm real widget screenshot (honest) vs abstract product tile.

Once those are answered, production can start with the restaurant featured cover as the visual pilot.
