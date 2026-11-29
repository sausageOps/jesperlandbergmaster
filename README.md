# jesperlandberg.com — self-contained migration

A complete, independently owned, locally editable implementation of
https://jesperlandberg.com/ with verified visual and functional parity. The
original authorized Nuxt/three.js/GSAP runtime is preserved verbatim (one
documented string patch); **every** runtime dependency — scripts, styles, fonts,
images, video, GPU textures, models, glyph data, content — is served locally.
The site does not require the original website's infrastructure to render or
operate.

> Authorization: full asset/code reuse was confirmed by the requester before
> implementation. All media is mirrored under that authorization. All type is now
> **Geist Sans** under the SIL Open Font License 1.1 (`public/fonts/Geist/OFL.txt`);
> the earlier commercial face and the glyph atlases baked from its outlines have
> been removed from the tree — see `docs/FONT_REPLACEMENT_GEIST.md`.

## Quick start

```bash
npm install                 # installs Playwright (dev only, for verification)
npx playwright install chromium   # only needed to run the QA suite
npm run build               # assemble public/ from vendor + content (already built)
npm start                   # serve on http://localhost:3000
```

Open http://localhost:3000. The WebGL ribbon, transitions, video, galleries,
newsletter and navigation all run from local resources.

## Scripts

| Command | What it does |
|---|---|
| `npm start` / `npm run dev` | Zero-dependency Node server (static + routes + payloads + media + API) |
| `npm run build` | Re-assemble `public/` from pristine `vendor/original/` (URL localization + 1 bundle patch) |
| `npm run build:content` | Regenerate payloads from the **editable** `content/app-data.json` |
| `npm run fetch:assets` | Re-download media from upstream into `public/_media/` (authorized) |
| `npm run verify` | Full QA: network audit, offline test, functional, responsive, visual parity |
| `npm run package` | Build a deployable Node bundle in `dist/` |
| `npm run package -- --static` | Build a pure static export in `dist/` (media paths rewritten) |

## Architecture

```
content/            Editable canonical data (raw CMS records + resolved app data)
vendor/original/    Pristine downloaded runtime/HTML/payloads (rebuild reference)
vendor/PATCHES.md   The single documented bundle patch
public/             The self-contained served site
  _nuxt/            Original compiled runtime + Geist Sans woff2 + transcoder wasm
  _media/           Localized images/video + manifest.json (URL path+query -> file)
  textures/         65 KTX2 GPU textures + manifest
  models/           award.glb, llama.glb
  glyphs/           WebGL curve atlases baked from Geist (sans-400/500)
  fonts/Geist/      Geist Sans licence (OFL-1.1)
  basis/            Basis transcoder js + wasm
  **/index.html     11 localized SSR routes
  **/_payload.json  11 localized Nuxt payloads
server/             Node server + independent newsletter backend + GraphQL shim
scripts/            build / fetch-assets / verify / package
docs/               The six mandatory audit reports + qa/ (screenshots, report.json)
data/               Local newsletter subscriptions + outbox (runtime)
```

### How localization works

CDN asset URLs are rewritten by **stripping the host while preserving path+query**
(e.g. `https://www.datocms-assets.com/223669/x.jpg?w=1200` → `/223669/x.jpg?w=1200`).
This keeps the WebGL texture-manifest lookup (`new URL(src).pathname`) intact. The
server resolves the exact variant via `public/_media/manifest.json`.

### Editing content

1. Edit `content/app-data.json` (projects, site, featured) — plain JSON.
2. `npm run build:content` regenerates every payload via the devalue serializer.
3. To swap media, drop files into `public/_media/` and point manifest entries at them.
4. Colors/layout/animation live in the preserved runtime; the global CSS tokens are
   inline in each HTML route (`--size`, breakpoints 650/1100/1300/1400, font `sans`).

### Newsletter backend

`POST /api/subscribe {email, company}` preserves the original contract:
invalid → `400 {message}`, valid → `{pending:true}` (double opt-in) with local
storage in `data/subscriptions.json`. The confirmation email is written to
`data/outbox/*.eml` and the confirm URL logged; `GET /api/confirm?token=…` confirms.
Set `SUBSCRIBE_MODE=immediate` to skip double opt-in. Replace `deliver()` in
`server/subscribe.mjs` with your SMTP/provider to send real email.

## Verification

`docs/qa/report.json` + screenshots are produced by `npm run verify`. Highlights
(confirmed): **0 external requests** across all 11 routes + interactions; offline
(clean context, all non-local network blocked) renders home/project/full, loads the
local variable font, plays local video, and supports reload + back/forward;
newsletter contract matches; all 14 responsive widths render without overflow.

See `docs/MIGRATION_FINAL_REPORT.md` for the honest acceptance status and the
documented limitations (original `.mp4` source uploads not archived; real email
delivery requires a provider; canonical/OG URLs default to the original domain).
