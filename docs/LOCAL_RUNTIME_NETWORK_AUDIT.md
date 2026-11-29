# LOCAL_RUNTIME_NETWORK_AUDIT.md

Browser-level network verification of the local implementation. Captured with
Playwright (Chromium, SwiftShader WebGL) by recording every request, response
failure and console error during initial load, preloader, rendering, scrolling,
gallery/project navigation, video playback, newsletter submission and reloads.
Raw data: `docs/qa/report.json`; logs: `docs/qa/verify-core*.log`.

## 1. Per-route request audit (initial load + boot + settle)

| Route | Requests | External | Failed (real) | Console errors |
|---|---:|---:|---:|---:|
| `/` | 57 | **0** | 0 | 0 |
| `/full` | 48 | **0** | 0 | 0 |
| `/newsletter` | 53 | **0** | 0 | 0 |
| `/projects/nathan-riley` | 52 | **0** | 0 | 0 |
| `/projects/casa-di-solare` | 56 | **0** | 0 | 0 |
| `/projects/the-lookback` | 47 | **0** | 0 | 0 |
| `/projects/book-of-happiness` | 55 | **0** | 0 | 0 |
| `/projects/dogelon-mars` | 48 | **0** | 0 | 0 |
| `/projects/gil-huybrecht` | 55 | **0** | 0 | 0 |
| `/projects/discoveryland` | 56 | **0** | 0 | 0 |
| `/projects/griflan` | 56 | **0** | 0 | 0 |
| Interactions (scroll, card click → project, back, newsletter submit) | 154 | **0** | 0 | 0 |

**Total external requests across the entire audit: 0.**

## 2. What the requests are (all local, `http://localhost:3000`)

- **Document** — the route's localized `index.html`.
- **Runtime** — `/_nuxt/DZyj3ghP.js` (entry), route/shared chunks, KTX2 + GLTF
  loader chunks, Basis transcoder JS.
- **Font** — `/_nuxt/GeistVariable.woff2` (Geist Sans, OFL-1.1; status `loaded`,  # was ABCDiatypePlusVariable.DURmIfav.woff2 before the font swap
  weight `200 1000`).
- **Payloads** — `/_payload.json` and per-route `_payload.json` (hydration +
  client-side navigation cache).
- **App manifest** — `/_nuxt/builds/meta/<id>.json`, `/_nuxt/builds/latest.json`.
- **GPU assets** — `/textures/manifest.json` + the `.ktx2` textures for visible
  cards; `/basis/basis_transcoder.{js,wasm}`; `/glyphs/sans-{400,500}.{json,bin}`;
  `/models/award.glb` (and `llama.glb` when triggered).
- **Media** — DatoCMS image variants and Mux thumbnails resolved by path+query via
  `public/_media/manifest.json`; Mux `high.mp4` video with **HTTP 206 Range**
  responses (seekable, preload honored).
- **API** — `POST /api/subscribe` (newsletter) and, only on a payload cache miss,
  `POST /api/graphql` (local shim). Neither reaches an external host.

## 3. Failed-request classification

The only `requestfailed` events observed are `net::ERR_ABORTED` on `.mp4` (and
occasional prefetch) — the browser/folio cancelling a superseded video preload
during scroll/navigation. These are **benign aborts, not missing resources**:

- Network audit: 51 aborts, **0 real failures**.
- Offline test: 5 aborts, **0 real failures**.

Every essential resource returns 200/206. No 404s remain after the app-manifest
path fix (`/_nuxt/builds/…`).

## 4. Controlled offline test (clean context, external network blocked)

A fresh browser context with `context.route('**/*')` aborting every non-local
request (cache not shared with any prior online load). Results:

| Check | Result |
|---|---|
| Home renders (WebGL canvas, h1, 8 featured links) | ✅ |
| Local variable font loaded (`sans`, 200–1000) | ✅ |
| Client-side card click → `/projects/casa-di-solare` (GL transition) | ✅ |
| Project canvas renders | ✅ |
| Local video plays (8 videos; several `playing:true`, `currentTime` advancing; muted/loop; readyState 4) | ✅ |
| 11 local `.mp4` requests served (206) | ✅ |
| Direct route reload re-renders | ✅ |
| Full index lists 26 rows | ✅ |
| Browser back returns to project | ✅ |
| External requests attempted | **0** |
| Real failures / console errors | **0 / 0** |

The offline pass is genuine: the context was created fresh and every non-local
request was blocked at the network layer, so no cached upstream resource could
have been used.

## 5. Remaining network requests — purpose & justification

All remaining requests are to the local origin. There are **no** remaining
external runtime requests. External URLs that still appear in served HTML are
limited to:

- canonical / Open Graph / JSON-LD metadata (site identity, not resource loads);
- outbound navigation links (social profiles, 15 client project sites) — these are
  destinations a user may click, not dependencies the page loads.

The newsletter backend is independently implemented (`server/subscribe.mjs`) and
stores subscriptions locally; it makes no outbound calls. Real confirmation-email
delivery is the only capability that would require an external provider, and it is
documented as a limitation (the exact email is written to `data/outbox/*.eml`).

## 6. Search-based verification

`grep` over served `public/` HTML, payloads and bundles for
`datocms-assets.com`, `image.mux.com`, `stream.mux.com`, `graphql.datocms.com`:
**0 runtime references**. The single DatoCMS endpoint string in the entry bundle
was patched to `/api/graphql` (see `vendor/PATCHES.md`); pristine original kept in
`vendor/original/`. Remaining occurrences of those hosts live only in non-served
provenance/tooling/docs (`content/*.json` source URLs, `scripts/asset-urls.json`,
`vendor/original/`, these reports).

**Conclusion:** the application has zero essential external runtime dependencies.
Independence is verified by per-route network capture, interaction capture, a
clean-context offline test, and source/output search.
