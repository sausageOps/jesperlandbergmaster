# COMPLETE_MIGRATION_AUDIT.md

Forensic investigation of the target and the migration scope. All findings below
were confirmed by direct inspection of the live site, its SSR HTML, its Nuxt
payloads, its compiled JavaScript bundles, and its CMS GraphQL API (using the
site's own public read-only content token, with the owner's authorization).

## 1. Target identity

- **URL:** https://jesperlandberg.com/
- **Owner/author:** Jesper Landberg (Swedish design engineer; Awwwards Independent
  of the Year 2022 & 2024). Portfolio of motion-driven, WebGL-heavy client work.
- **Authorization:** Full asset/code reuse authorized by the requester (confirmed
  before implementation). Original media, fonts, content and recoverable runtime
  code are mirrored locally under that authorization.

## 2. Observable architecture (confirmed)

| Layer | Technology | Evidence |
|---|---|---|
| Framework | **Nuxt 3 / Vue 3**, fully prerendered (SSG) | `window.__NUXT__`, `__NUXT_DATA__`, `/_payload.json`, route table in bundle |
| Hosting | Cloudflare (Pages/CDN) | `server: cloudflare`, `cf-cache-status` headers |
| CMS | **DatoCMS** (headless) | `datoToken` in public config, `graphql.datocms.com` client in bundle, `datocms-assets.com` media |
| 3D / rendering | **three.js r185** WebGL, DOM-mirrored | `qm="185"` in bundle; `.gl canvas` fixed overlay; glyph-instanced SDF text; KTX2 textures |
| Animation | **GSAP** | `gsap.com` reference, tween choreography in bundle |
| Scroll | Custom scroll controller (body `position:fixed; overflow:hidden; touch-action:none`) | global CSS; wheel/drag-driven rail |
| Video | **Mux** MP4 renditions (`stream.mux.com/<id>/high.mp4`) played via `THREE.VideoTexture` | payload `video` fields; `createElement("video")` muted/loop/playsInline |
| Textures | **KTX2 / Basis Universal** GPU textures + transcoder WASM | `/textures/manifest.json`, `/basis/basis_transcoder.{js,wasm}` |
| Text rendering | Custom glyph-band SDF pipeline (`/glyphs/sans-{400,500}.{json,bin}`) | `qn.load()` in bundle |
| 3D models | `award.glb`, `llama.glb` (GLTF) | `/models/*.glb`, GLTFLoader chunk |
| Font | at capture: ABC Diatype Plus Variable (woff2, weight 200–1000), family `sans`. **Now: Geist Sans** (OFL-1.1), family `Geist Variable` — see `FONT_REPLACEMENT_GEIST.md` | `@font-face` in inline CSS |
| Styling | Tailwind (custom breakpoints 650/1100/1300/1400) + custom global CSS | inline `<style>` blocks |
| Newsletter | Nitro server route `POST /api/subscribe` (double opt-in, honeypot) | bundle submit handler; live 400 probe |
| Content negotiation | Every route also serves Markdown (`.md` suffix / `Accept: text/markdown`) | `link rel=alternate`, `llms.txt` |

### Rendering model (the important part)

The site is **not** a conventional DOM page. Ordinary HTML layout exists but is
visually `invisible`; a fixed WebGL canvas (`.gl`, `z-index:10`, `pointer-events:none`)
mirrors the DOM rects and draws:

- the **ribbon/sheet carousel** — cards on a curved, banking, sheared height-field
  with a perspective camera, depth shading, specular sheen and a reflected floor grid;
- **text** as instanced glyph quads sampled from a band-table SDF texture (per-weight
  glyph sets `sans-400`, `sans-500`), with line-mask reveals and a rolling-digit award reel;
- **pills** as SDF rounded boxes with drawn close/arrow marks and progress rings;
- **images/video** as planes textured from KTX2 (images) or `VideoTexture` (Mux mp4).

Hover is a *pose* (card moves forward in z), not a recolour. Page transitions are
shared-element flights driven by the same controller. This is why a from-scratch
reimplementation would not achieve parity: the observable experience **is** this
runtime. The migration therefore preserves the original compiled runtime verbatim
(one documented string patch) and localizes everything it loads.

## 3. Route & section inventory (confirmed via sitemap, bundle route table, manifests)

| Route | Type | Sections / behavior |
|---|---|---|
| `/` | Home | Preloader → ribbon of 8 featured projects; header (JESPER LANDBERG / PROFILE); footer (FEATURED / FULL / NEWSLETTER); profile overlay; newsletter overlay; award reel |
| `/full` | Full index | All 23 projects (8 featured → internal case study; 15 external links); drag/scroll rail |
| `/newsletter` | Newsletter | Reuses home component; centered disc overlay with email input + send pill + honeypot |
| `/projects/nathan-riley` | Case study | Title, credits/tags, awards, stacked media (images + video), prev/next, open-link pill |
| `/projects/casa-di-solare` | Case study | same |
| `/projects/the-lookback` | Case study | same (video-heavy) |
| `/projects/book-of-happiness` | Case study | same |
| `/projects/dogelon-mars` | Case study | same |
| `/projects/gil-huybrecht` | Case study | same |
| `/projects/discoveryland` | Case study | same |
| `/projects/griflan` | Case study | same |
| `*.md` variants | Markdown | every route above |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt` | Text | SEO / agent metadata |
| unknown path | Real 404 | styled 404 with navigation hints (no soft-200) |

Navigation hierarchy: home ribbon ↔ full index ↔ case studies; profile and
newsletter are overlays reachable from any route; browser history (back/forward)
and direct route loads are supported by the prerendered routes + payloads.

## 4. Content model (confirmed from CMS + payloads)

One global dataset drives every route (shared `useAsyncData` keys `projects`,
`site`, `featured`):

- **23 projects**, each: `id, slug, featured, title, description, awards, link,
  outlined, tags[{id,title,url}], src, thumb, card, width, height, alt, video,
  images[≤5]`. Media items are DatoCMS `FileField` (image) or video (Mux).
- **8 featured** (curated `home.featured` order): Nathan Riley, Casa Di Solare,
  The Lookback, Book of Happiness, Dogelon Mars, Gil Huybrecht, Discoveryland, Griflan.
- **site**: favicon (17 variants), global SEO (siteName, fallback title/description/
  image, social handles), `noIndex:false`.
- Project pages resolve their record by slug from the shared `projects` list and
  compute prev/next from it.

## 5. Migration scope & strategy

**Strategy: preserve the original runtime, localize every dependency.**

1. Mirror all 11 SSR HTML routes + 11 Nuxt payloads + markdown variants.
2. Mirror the complete compiled runtime (`/_nuxt/*`): entry bundle, route chunks,
   KTX2/GLTF loaders, Basis transcoder JS+WASM, variable font.
3. Mirror all authorized media: DatoCMS image variants (tile/small/card/original),
   Mux thumbnails + card crops, Mux `high.mp4` (the played rendition) + `medium.mp4`.
4. Mirror GPU assets: 65 KTX2 textures + manifest, 2 GLB models, glyph sets, Basis.
5. Localize URLs by **stripping the CDN host while preserving path+query** — this
   keeps the WebGL texture-manifest lookup (`new URL(src).pathname`) working and
   lets the local server resolve the exact variant by path+query.
6. Patch exactly **one string** in the entry bundle: DatoCMS GraphQL endpoint →
   `/api/graphql` (local shim serving the identical dataset). Pristine bundle kept
   in `vendor/original/`. This guarantees no upstream CMS call even on a payload miss.
7. Implement an **independent newsletter backend** (`/api/subscribe`, `/api/confirm`)
   preserving the original request/response contract, with local storage.
8. Serve everything with a zero-dependency Node server (clean routes, payloads,
   media manifest resolution, HTTP Range for video, markdown negotiation, real 404).
9. Provide an **editable content layer** (`content/*.json`) + a devalue payload
   serializer so content edits regenerate the payloads (`npm run build:content`).

**Explicitly out of scope / documented limitations:**
- DatoCMS original `.mp4` source uploads (~251 MB) are not downloaded: the runtime
  never requests them (it plays the Mux `high.mp4` rendition, which IS localized).
  A flag (`fetch:assets -- --include-source-videos`) can archive them if desired.
- Real confirmation-email delivery requires an email provider; the local backend
  writes the exact email to `data/outbox/*.eml` and logs the confirmation URL.
- Canonical/OG URLs and `siteUrl` remain the original domain by default (metadata,
  not runtime dependencies); configurable for a new deployment domain.

## 6. Acceptance posture

This is a faithful, independently served reconstruction built on the original
authorized runtime — not a visual approximation. Parity and independence are
verified empirically in `WEBSITE_PARITY_AUDIT.md`, `LOCAL_RUNTIME_NETWORK_AUDIT.md`
and `docs/qa/report.json`. See `MIGRATION_FINAL_REPORT.md` for the honest status.
