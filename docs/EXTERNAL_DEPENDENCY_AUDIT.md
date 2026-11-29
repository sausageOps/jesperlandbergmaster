# EXTERNAL_DEPENDENCY_AUDIT.md

Complete inventory of every external dependency discovered in the target and in
the local implementation. Discovery methods: SSR HTML parsing, Nuxt payload
decoding (devalue), compiled-bundle string/import analysis, CMS GraphQL queries,
live HTTP probes, and a full browser Network-panel audit (Playwright) across all
routes and interactions.

Classification key: **ERD** essential runtime · **MED** media · **VIS** visual ·
**FUNC** functional integration · **AN** analytics/tracking · **NAV** external
navigation · **OPT** optional.

## 1. Target dependency matrix

| Resource | Original host | Purpose | Used by | Class | Migration status | Local replacement |
|---|---|---|---|---|---|---|
| Entry bundle `DZyj3ghP.js` (1.1 MB) | jesperlandberg.com | Vue/Nuxt app, three.js, GSAP, shaders, scroll, controllers | all routes | ERD | ✅ migrated | `public/_nuxt/DZyj3ghP.js` (1 documented string patch) |
| Route chunks `mriNB3Nt / DNYapgHJ / rY37MP56 / BkQn8csq / C4m1BJfK` | jesperlandberg.com | home / full / project / newsletter / catch-all components | routes | ERD | ✅ migrated | `public/_nuxt/*.js` (pristine) |
| Shared chunks `CSMsEA09 / D6Jn8M47 / CHzWqGxK` | jesperlandberg.com | scroll/rail helpers, shaders | routes | ERD | ✅ migrated | `public/_nuxt/*.js` |
| KTX2 loader `DJ70QaFT.js` | jesperlandberg.com | Basis/KTX2 texture loading + embedded ZSTD wasm | WebGL images | ERD | ✅ migrated | `public/_nuxt/DJ70QaFT.js` |
| GLTF loader `Dhdylg00.js` | jesperlandberg.com | GLB model loading | award/llama models | ERD | ✅ migrated | `public/_nuxt/Dhdylg00.js` |
| `basis_transcoder.o4Hde_L7.js` | jesperlandberg.com | Basis transcoder (prefetch) | KTX2 | ERD | ✅ migrated | `public/_nuxt/` + `public/basis/basis_transcoder.js` |
| `basis_transcoder.wasm` (527 KB) | jesperlandberg.com/basis/ | Basis transcoder WASM | KTX2 | ERD | ✅ migrated | `public/basis/basis_transcoder.wasm` |
| `basis_transcoder.VXdx5NbI.wasm` | jesperlandberg.com | transcoder fallback URL | KTX2 | ERD | ✅ migrated | `public/_nuxt/basis_transcoder.VXdx5NbI.wasm` |
| Font `ABCDiatypePlusVariable.woff2` | jesperlandberg.com | ABC Diatype Plus Variable (200–1000), family `sans` | all text | VIS | ⛔ **removed** (commercial) | replaced by OFL Geist Sans: `public/_nuxt/GeistVariable.woff2` |
| Inline CSS (Tailwind + global) | jesperlandberg.com | layout, tokens, breakpoints | all routes | VIS | ✅ migrated | inline in each localized HTML (pristine) |
| `/_payload.json` + 10 route payloads | jesperlandberg.com | prerendered app data (projects/site/featured) | hydration + client nav | ERD | ✅ migrated | `public/**/_payload.json` (URLs localized) |
| `/_nuxt/builds/latest.json` | jesperlandberg.com | Nuxt deploy-update check | app plugin | OPT | ✅ migrated | `public/_nuxt/builds/latest.json` |
| `/_nuxt/builds/meta/<id>.json` | jesperlandberg.com | prerendered-route manifest | app plugin | ERD | ✅ migrated | `public/_nuxt/builds/meta/<id>.json` |
| `/textures/manifest.json` | jesperlandberg.com | image-path → KTX2 map | WebGL texture loader | ERD | ✅ migrated | `public/textures/manifest.json` |
| 65 × `*.ktx2` | jesperlandberg.com | GPU-compressed image textures | WebGL cards | VIS | ✅ migrated | `public/textures/*.ktx2` |
| `/models/award.glb`, `/models/llama.glb` | jesperlandberg.com | 3D award trophy + llama | award reel / easter egg | VIS | ✅ migrated | `public/models/*.glb` |
| `/glyphs/sans-400.{json,bin}`, `sans-500.{json,bin}` | jesperlandberg.com | SDF glyph band tables | WebGL text | ERD | ✅ migrated | `public/glyphs/*` |
| DatoCMS images (tile/small/card/original) | www.datocms-assets.com | project artwork, favicons, share image | cards, SEO, fallback | MED | ✅ migrated (260 files) | `public/_media/dato/*` via manifest |
| Mux thumbnails + card crops | image.mux.com | video posters | cards | MED | ✅ migrated (44 files) | `public/_media/mux/*__{thumb,card}.jpg` |
| Mux `high.mp4` (22) | stream.mux.com | **played video rendition** | project media | MED | ✅ migrated | `public/_media/mux/*__high.mp4` |
| Mux `medium.mp4` (22) | stream.mux.com | spare lower rendition | not used by runtime | MED | ✅ migrated (archival) | `public/_media/mux/*__medium.mp4` |
| DatoCMS original `.mp4` uploads (22, ~251 MB) | www.datocms-assets.com | source uploads | **never requested by runtime** | MED | ⚠️ not downloaded (documented) | runtime uses localized Mux high.mp4; `fetch:assets --include-source-videos` archives them |
| DatoCMS GraphQL API | graphql.datocms.com | content source (prerender); client fallback | data plugin | FUNC | ✅ neutralized | bundle endpoint patched → `/api/graphql`; local shim serves identical data from `content/*.json` |
| Newsletter signup | jesperlandberg.com/api/subscribe | email collection (double opt-in + honeypot) | newsletter overlay | FUNC | ✅ reimplemented | `server/subscribe.mjs` (local storage, same contract) |
| Instagram / X / LinkedIn / mailto | instagram.com, x.com, linkedin.com | social links | profile/footer | NAV | ✅ kept external (destinations, not dependencies) | unchanged outbound links |
| 15 client project links (nrly.co, casadisolare.com, …) | various | outbound project sites | full index / tags / open pill | NAV | ✅ kept external | unchanged outbound links |
| `ingrao.jesperlandberg.com` | jesperlandberg.com subdomain | outbound project (Ingrao) | full index | NAV | ✅ kept external | outbound link only |
| Cloudflare Insights beacon | static.cloudflareinsights.com | edge-injected analytics (Cloudflare hosting artifact, not in origin bundle) | page load | AN | ✅ removed | not reproduced — non-essential tracking; confirmed present on original via live request capture, absent locally |
| Other analytics / tracking | — | — | — | AN | ✅ none found | none in origin bundle; none added |
| Service workers / Web workers (remote) | — | KTX2 transcoder worker is a **local Blob** | KTX2 | ERD | ✅ local | worker built from local transcoder JS via `URL.createObjectURL` |
| WebAssembly (remote) | — | none remote; ZSTD wasm embedded base64, Basis wasm local | — | ERD | ✅ local | embedded / `public/basis/*.wasm` |
| Iframes / external players / widgets | — | none | — | — | ✅ none | none |

## 2. Hidden-dependency search results (local codebase)

Searched `public/`, `server/`, `scripts/`, `content/` and compiled bundles for:
original domain, CDN domains, remote asset/font URLs, external imports, dynamic
asset URLs, `fetch()`, `XMLHttpRequest`, `WebSocket`, video `src`, iframe URLs,
external CSS imports, env-based endpoints.

- `grep` for `datocms-assets.com | image.mux.com | stream.mux.com` in served HTML
  and payloads: **0** runtime references (all localized). Remaining occurrences
  exist only in `content/*.json` (provenance/source URLs), `vendor/original/*`
  (pristine reference), `scripts/asset-urls.json` + `fetch-assets.mjs` (re-fetch
  tooling), and these docs.
- `graphql.datocms.com` in served bundle: **0** (patched to `/api/graphql`).
- `jesperlandberg.com` in served HTML: only canonical/OG/JSON-LD metadata and
  outbound links — **not** runtime resource loads. `siteUrl` in `__NUXT__.config`
  is metadata used for canonical URL construction.
- No `XMLHttpRequest`, no `WebSocket`, no remote iframes, no remote workers/WASM,
  no external CSS `@import`, no CDN `<script>`/`<link>` tags. The original's only
  analytics (Cloudflare Insights) is edge-injected by the host and is **not**
  reproduced locally (non-essential tracking, removed per scope).
- Browser Network audit (all 11 routes + scroll + navigation + newsletter submit):
  **0 external requests, 0 failed requests, 0 console errors** (see
  `LOCAL_RUNTIME_NETWORK_AUDIT.md` and `docs/qa/report.json`).

## 3. Remaining external references — justified

| Reference | Why it remains | Runtime dependency? |
|---|---|---|
| Social links (Instagram/X/LinkedIn/email) | legitimate outbound destinations | No |
| 15 client project URLs | legitimate outbound destinations | No |
| Canonical / OG / JSON-LD URLs | SEO metadata identifying the site | No |
| `content/*.json` source URLs | provenance for re-fetching/editing | No (served data is localized) |
| `vendor/original/*` | pristine reference for rebuild/audit | No (not served) |

**Conclusion:** zero essential external runtime dependencies remain. Every
essential script, stylesheet, font, image, video, texture, model, glyph set,
shader, payload and content query resolves locally. The only backend integration
(newsletter) is independently implemented and documented.
