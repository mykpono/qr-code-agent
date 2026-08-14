# Next phases — qrcodeagent.net

Handoff for the next session. Written 2026-07-20, after Phase 1 shipped.

Read `CLAUDE.md` first (golden rules), then this. `BACKLOG.md` is the older
per-item list; where the two disagree, **this file is current**.

---

## Where things stand

**The site is live at https://qrcodeagent.net and deploys automatically.**

| | |
|---|---|
| Repo | `github.com/mykpono/qr-code-agent`, branch `main` |
| Vercel project | `qr-generator` in scope **`mykola-5698s-projects`** (not `balloonbay-project`) |
| Deploy trigger | merge to `main` → production. `main` is protected: PR + green CI (`verify`) required, no direct pushes (set 2026-07-21, see §2.3) |
| Live pages | 44 (34 of the 48-page taxonomy + 10 `/learn` articles) |
| Tests | 58, `npm test` |
| Backup of the old prototype | branch `pre-astro-backup` (`358e000`) |

Verified live: generator renders, codes decode, 4-module quiet zone, vector SVG
export, `role="img"` canvas, zero console errors.

### Start-of-session sanity check

```bash
cd qrcodeagent-app
npm ci
npm run verify        # 58 tests + build + 17 dist checks
npm run dev           # then OPEN THE GENERATOR IN A BROWSER (see the warning below)
```

---

## Read this before touching the generator

On 2026-07-20 a refactor took the generator off **every page of the live site**
for ~18 minutes. `lib/qr.js` was extracted from `Generator.jsx` but two helpers
(`drawMod`, `drawFinderReal`) were left unexported, so the island threw
`ReferenceError` during hydration and React unmounted it.

**Everything green-lit it:** `npm run build` passed (Astro never evaluates the
island at build time), all tests passed (they import `lib/qr.js` directly and
never load the component), and `check-build.mjs` passed (it reads static HTML;
the SSR markup was fine — the crash is client-side).

Two rules follow, and they are not optional:

1. **After any change to `Generator.jsx` or `lib/qr.js`, load a tool page in a
   browser and confirm the generator renders with no console errors.** Use a
   *fresh tab* — the console buffer persists across navigations and will show
   you stale errors, or stale silence.
2. **A green unit suite is not by itself evidence the app runs** — it is evidence
   the code it imports behaves. As of 2026-07-20, CI does now boot the app:
   `npm run test:e2e` (Playwright, `e2e/smoke.spec.mjs`) loads the built site in a
   real browser and asserts the generator hydrates on three archetypes. Rule 1
   still stands — the smoke test covers three pages and one class of failure, not
   every change you might make.

Two backstops now fail on this bug: the guard test
(`lib/qr.js exports everything Generator.jsx imports`) catches the specific
missing-export case at the unit level, and the e2e smoke test catches the general
case — any runtime throw during hydration, however caused — because it actually
mounts the island in a browser.

---

## Phase 2 — do these first

### 2.1 Environment variables — RESOLVED 2026-08-03

**Umami is live and firing.** This section previously read "the site has recorded
zero analytics since launch"; that is no longer true. Verified on production in a
real browser:

- `typeof window.umami` → `object` (`track`, `identify`)
- `POST /stats/api/send` → **200** on `en`, `de` and `es`, zero console errors
- the response is a signed session token carrying the correct `websiteId`, so
  pageviews are **recorded**, not merely accepted
- the script tag with the right id is present on **150/150** production URLs
  (50 en · 50 de · 50 es); the `/stats/` rewrite in `vercel.json` serves
  `script.js` at 200

```
PUBLIC_STRIPE_SUPPORT_URL=https://buy.stripe.com/cNi9AU4zI3w31Fw2KudUY01   ✅ set
PUBLIC_UMAMI_WEBSITE_ID=2ab771b5-…                                        ✅ set
PUBLIC_GA4_MEASUREMENT_ID=G-71ZTRB01CK                                    ✅ set (Prod + Preview)
```

**Decision REVERSED 2026-08-03: GA4 is installed.** This section previously said
"no GA4, permanently" per plan task A3. The owner created property
`G-71ZTRB01CK` and chose to install it; that later decision stands. Umami remains
primary and ungated.

**Google's raw gtag snippet was deliberately not pasted in.** `Base.astro`
already had a better implementation — GA loads only after explicit consent and
sets `anonymize_ip`, where Google's copy-paste snippet fires on page load with no
consent. Installing was an env-var change, not a markup change. Do not add the
snippet on top of it; that would double-fire GA and bypass the gate.

Verified live end to end: before consent, no GA and no `googletagmanager` script;
after **ALLOW**, consent stored, script injected, and a real
`google-analytics.com/g/collect?tid=G-71ZTRB01CK` hit.

- **The cookie banner now appears, and that is correct.** `Base.astro` gates it on
  the GA id existing. It is no longer a bug *or* an absence to preserve — it is
  the consequence of running GA4. Do not remove it while GA4 is set.
- Env vars bake in at **build time**, so changing one still requires a redeploy.
- The Stripe CTA also works via the `pages.json` fallback; the var just moves
  control to Vercel so the link can change without a commit.

Still outstanding in workstream A: **GSC and Bing (A4–A6)**. Analytics collection
is solved; search-side measurement is not.

### 2.2 Print and scan the test sheet (blocking, 20 minutes, needs you)

```bash
npm run scan-sheet     # -> dist/scan-test.html
```

Print **at 100% scale** (turn off "fit to page") and scan all ten codes.

This is the only check software cannot do: ink spread, laminate glare, room
lighting and old phone cameras are all outside the test suite. Two codes are
deliberate traps — **#10 is 12 mm** (below the 15 mm minimum; if it scans
instantly everywhere your conditions are too favourable) and **#7 contains
accented characters** (if it decodes to an empty string, the UTF-8 fix has
regressed — see below).

### 2.3 Deploy is gated on CI — DONE (2026-07-21)

**Resolved: `main` is protected and deploys are gated on CI.** Previously `git
push` → production with nothing in between; the CI workflow ran but did not gate
the deploy, so Vercel shipped regardless of whether tests passed. That is how a
broken commit reached users within a minute.

The chosen mechanism (of the three options that were on the table) is **PR +
required status check** — no Vercel secrets, no CI-owned deploy. Branch
protection on `main`:

- **Require a PR before merging** (0 approvals — solo self-merge is fine).
- **Require the `verify` status check to pass** before merge.
- **Require the branch to be up to date** (`strict`) before merge.
- **Enforced for admins** — the owner is who pushes, so without this the gate
  would not bite.

`main` therefore only ever receives CI-passing commits, and Vercel's push-to-prod
stays but only fires on green commits. This did **not** require a PR-review
culture; it required moving off direct pushes.

**What changed for you day to day:**

- No more `git push origin main`. Branch → PR → `verify` goes green → merge →
  Vercel deploys prod. Vercel builds a preview for every PR to verify first.
- Emergency bypass (admin): `gh api -X DELETE
  repos/mykpono/qr-code-agent/branches/main/protection`, push, then re-apply.
- Undo entirely: same DELETE command. Relax just the up-to-date rule if `strict`
  causes friction with concurrent work.

Not chosen, for the record: *CI-owned deploy* (disable Vercel Git auto-deploy via
`vercel.json`, add a `vercel deploy --prod` job gated on CI) would keep direct
push-to-main but needs `VERCEL_TOKEN`/`ORG_ID`/`PROJECT_ID` as GitHub secrets.
Revisit only if the PR flow becomes the bottleneck.

---

## Phase 3 — localization (the biggest growth lever)

The infrastructure is **built and proven**; this is a content job, not an
engineering one.

- 11 locales are declared in `pages.json → site.languages`:
  en (default), es, pt-BR, de, fr, it, ja, id, uk, pl, ru.
- `src/content/i18n/` is **empty** — EN only today.
- `LIVE_LOCALES` in `lib/content.js` is derived from the bundles actually
  present, so **hreflang and the sitemap can never advertise a locale that
  404s.** Dropping a bundle in is all it takes to go live.

**Rollout order (validated demand, SEO-BRIEF §8): DE → ID → PT-BR → JA → PL →
IT → FR → UK → ES, then RU after its keyword pull.**

Rules that matter:
- **Do not machine-translate keywords.** Per §8.2, titles in DE/ID/JA should
  lead with the English head term, because that is what people search.
- Translate `pages.json` copy per locale into `src/content/i18n/<code>.json`.
- Do **one locale first (DE)** and review it before scaling — this is the most
  token-expensive work remaining.
- After the first locale ships, switch to `docs/sitemap-528-full.xml` only if
  the generated sitemap proves insufficient (it currently scales correctly on
  its own, so this is probably dead weight).

---

## Phase 4 — remaining content

### 14 taxonomy pages deliberately not built — **D-023, do not start**

SEO-BRIEF §11 marks these delay/demote. **D-023 (2026-08-14) forbids building them** until the
Week-9 GSC gate shows English URLs indexing and ranking. Highest leftover is
`/google-maps-qr-code` at 110 MSV; each new page now costs six locale bundles. Learn guides for
a vertical may ship without the matching ICP hub.

```
/svg-qr-code-generator      /colored-qr-code-generator   /email-qr-code
/google-maps-qr-code        /qr-codes-for-bars           /qr-codes-for-coffee-shops
/qr-codes-for-gyms          /qr-codes-for-salons-spas    /qr-codes-for-nonprofits
/qr-codes-for-food-trucks   /qr-codes-for-promotions     /qr-codes-for-reviews
/qr-codes-for-flyers-posters /qr-codes-for-table-tents
```

`/qr-codes-for-reviews` is the notable one: demand lives on
`/google-review-qr-code` (1,900 MSV), so merge or keep it thin — never let it
target the review head term.

### More `/learn` articles

Ten exist. Three were added 2026-07-20 — `/learn/qr-code-vs-nfc`,
`/learn/qr-code-not-working` and `/learn/are-qr-codes-safe` — chosen because the
comparison and question formats earn the largest share of AI citations. Their
keywords are **reasoned, not measured**: no Semrush pull was run for them, so
`msv`/`kd` are null as with the original seven.

Remaining candidates: QR vs barcode, QR vs short-link.

Note for anyone writing more: `Page.astro` renders a section's `p` **before** its
`list`, so a paragraph written as a follow-up to a list will appear above it.
Put closing remarks in `callout` (which renders last) — and remember `callout`
text does not count toward the 600-word minimum in `content.test.mjs`.

**Every new article must respect the cannibalization table** in the article spec
— money pages own their head terms; articles take question/comparison intent and
link down.

---

## Phase 5 — product (post-launch, optional)

- **Accounts** (`BACKLOG` P3): Supabase Auth + Google for cross-device saved
  codes. Needs a backend and a Stripe secret key. Deliberately out of scope so
  far; the entire positioning is "no sign-up".
- **Dynamic codes** would be a different product. `/learn/static-vs-dynamic-qr-codes`
  states plainly that this tool makes static codes only and cannot track scans.
  If that ever changes, that article and `/privacy` must change with it.

---

## Known gaps — unresolved, be honest about them

| Gap | Status |
|---|---|
| **No screen-reader pass** | Names, roles, focus and contrast are verified programmatically. Nobody has run VoiceOver/NVDA, so whether the QR announcement is *useful* is unproven. ~20 min to close. |
| ~~**Nothing boots the app in CI**~~ | **Closed 2026-07-20.** `e2e/smoke.spec.mjs` (Playwright) boots the built site and asserts the generator island hydrates, stays mounted and responds to input on three archetypes, with zero page/console errors. Wired into `.github/workflows/ci.yml` as `npm run test:e2e`. Verified it fails on a re-injected hydration crash that the build, the full `npm test` suite and `check-build.mjs` all pass. **Still not gated:** CI runs it but Vercel deploys regardless (Phase 2.3). |
| ~~**No analytics data at all**~~ | **Closed 2026-08-03.** Umami fires on all 150 URLs across all three locales, verified in a real browser (§2.1). Collection is solved; the remaining measurement gap is **GSC/Bing (plan A4–A6)**. Note the baseline starts *now* — there is still no historical data, so the 2026-07-20 outage remains unmeasurable. |
| **Logo in SVG is raster** | Unavoidable — the user supplies a PNG. The QR pattern itself is true vector. |
| **`docs/STRIPE-PLAN.md` slightly stale** | PR #8 removed `offerSupport()` from the SVG download path, so the post-download prompt now fires on PNG only. The doc still says "after a successful download". |

---

## Bugs found this cycle — do not reintroduce

Each has a test. If one of these tests fails, read this list before "fixing" it.

1. **Quiet zone as a fraction of output** (`pad = out * 0.04`) gave ~1.3 modules
   on a typical URL where the spec requires 4. Now `cell = out/(n+8)`,
   `pad = 4*cell`.
2. **Non-ASCII silently broke every code.** `qrcode-generator`'s default byte
   encoder truncates to 8 bits, so "café" decoded to an *empty string*. Fixed by
   selecting `stringToBytesFuncs['UTF-8']` in `lib/qr.js`. Critical for the
   11-language plan — nine of those locales use non-ASCII characters.
3. **SVG export was a PNG in a wrapper**, so it did not scale — while three
   articles tell readers to send SVG to the printer because vector stays sharp.
4. **Empty codes were exportable.** `buildPayload` returns vCard/WiFi
   scaffolding even when blank, so a truthy payload is not proof of content.
   Gate on `hasContent`.
5. **Hydration mismatch on every phone.** `railOpen` read `window.innerWidth` in
   its `useState` initialiser. Never read browser APIs during the first render.
6. **`drawMod` not exported** — the outage described above.

---

## Quick reference

```bash
npm run dev          # localhost:4321
npm test             # unit: real QR decode + content invariants
npm run verify       # test + build + dist checks — run before every push
npm run test:e2e     # Playwright smoke: boots dist/, proves the generator hydrates
                     #   (needs `npm run build` first, and `npx playwright install chromium` once)
npm run scan-sheet   # printable phone-scan test
npm run build

vercel ls qr-generator --scope mykola-5698s-projects     # deploy history
vercel env ls --scope mykola-5698s-projects              # env vars
```

Key files: `src/content/pages.json` (all copy), `src/lib/qr.js` (pure QR logic —
never fork it back into the component), `src/lib/content.js` (hreflang, JSON-LD,
`LIVE_LOCALES`), `src/components/Page.astro` (archetype layouts),
`scripts/check-build.mjs`, `RELEASE.md`.
