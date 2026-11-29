# Content & Media Pipeline

**Phase 2 · read-only · 2026-11-29**
How content and media flow from the CMS into the gallery, and how to swap in your own media **without touching rendering code**. All mechanisms verified against `content/`, `server/graphql-shim.mjs`, `scripts/build.mjs`, and the folio engine offsets.

---

## 1. Project schema (verified from `content/app-data.json`)

Top level: `{ data: { projects, site, featured }, prerenderedAt }`.

**Project record** (keys in CMS order):
```
id, slug, featured, title, description, awards, link, outlined, tags[],
src, thumb, card, width, height, alt, video, images[]
```
**Image record** (each entry of `images[]`, and the project's own hero):
```
src, thumb, card, width, height, alt, video
```
**Site record:** `{ favicon, seo, noIndex }`.
**featured:** an ordered array of project records (the home strip's editorial selection).

Field semantics:
- `src` — full-resolution image (or Mux video thumbnail). Canonical URL.
- `thumb` — small variant (e.g. `?w=600`); used for preloads/thumbnails.
- `card` — social/OG crop (`?w=1200&h=630&fit=crop` / Mux `fit_mode=crop`).
- `width`/`height` — intrinsic pixel dimensions; **load-bearing** for aspect-correct plane geometry (`uvCover`).
- `video` — optional Mux `high.mp4`; becomes a detached `VideoTexture`. `null` for still images.
- `outlined` — boolean; the author's recovered comment documents the wiring: *"shape() in cms.js normalizes it, [slug].vue passes it to each Simple, simple() puts it on the mesh, and both border sites read it."* Controls the outline-vs-fill text/material treatment.
- `awards` — integer count (or null); drives the award HUD.
- `tags[]` — `{id, title, url}`; studio/year/credit chips.
- `featured` — integer index (0-based) ordering within the home strip; `featured` array is the curated list.

**Media sources are mixed:** Mux (`image.mux.com` thumbnails, `stream.mux.com` videos) and DatoCMS assets (`www.datocms-assets.com/223669/…`). 23 projects, 8 featured.

---

## 2. GraphQL documents (verbatim-recovered, category 1-text)

Recovered as string literals in `DZyj3ghP.js` with author comments intact:
- **`ProjectFragment`** (`V2` @ 257701, 566 chars): `#import './asset.graphql'`; selects `id, slug, title, description, link, …` on `ProjectRecord`. Comment: *"A fragment rather than the same selection typed into two queries… a shape declared twice is a shape that drifts."* Contains a `# ── NOT YET REQUESTED ──` note about the `outlined` API key.
- **`Projects` catalogue query** (`q2` @ 262166, 1,245 chars): `query Projects($first: IntType = 30){ projects: allProjects(first:$first){ ...ProjectFragment } }`. Comment: *"EVERY project, in CMS order… Two routes read this under the same useAsyncData key, so navigating full ↔ project is a cache hit and the detail page can compute its own prev/next from the same list… The home strip does NOT read this — it takes home.featured… an editorial choice rather than 'the first N of everything'."*
- **`asset.graphql`** fragment (referenced by `#import`) and **`home.graphql`** (featured selection) — referenced in comments; the asset fragment selection is inlined in the AST.

These are original source *text*, but reuse is rights-limited to the mirror authorization (see provenance report).

---

## 3. Registration & content→gallery mapping

1. **Data fetch:** `$dato.projects()` runs the `Projects` query under `useAsyncData("projects")`. Home reads `home.featured`; Full Index and project detail read the full catalogue (shared cache key → prev/next resolvable before mount).
2. **App boot** (`app` setup): `folio.mount(glEl)` → `folio.boot(projects, bars)` → `nextPaint()` race vs timeout → `folio.preload(projects.map(p=>p.src), progressCb)` (GSAP `bootP{p}`) → min-duration check → `bootRelease()` → `warmRain()` → `preloadAll(projects)`.
3. **Card registration:** home strip renders `article[data-gl=card]` elements; `folio.scan()` / `UF.ensure({id,el,make})` measures each rect (`V0`) and creates a GL plane. `data-flip` (`auto/none/hold`) controls shared-element flight behaviour.
4. **Project detail:** `[slug].vue` renders `Simple` (image planes), `Text`, `Pill`, `Award`, `Progress` components; each registers via `folio.simple/text/pill/award`. `outlined` flows to the mesh.
5. **Full Index:** `folio.scan(rows)` + `rail.point/pick` hover; click → `folio.selectTitle(plane, slug)` + router push.
6. **Navigation:** `selectTitle` → `titleFlight` → route change → `planNav` → `depart/enterSlot` slot transition → next project's `simple/spawn/settle`. Prev/next computed from the shared catalogue order.

---

## 4. Media loading & texture pipeline (verified)

### Localization mechanism (our migration)
- Content JSON keeps **canonical full CDN URLs**.
- `scripts/build.mjs` strips CDN host prefixes (`datocms-assets.com`, `image.mux.com`, `stream.mux.com`) from HTML/payloads — including the devalue `\u002F`-escaped form (`ESCAPED_HOSTS`) — leaving **path+query** (e.g. `/223669/…jpg?auto=format&fit=max&w=1200`). Result: **0 CDN references**.
- `server/graphql-shim.mjs` `localize()` does the same when serving GraphQL-shaped data from `content/`.
- The server resolves **path+query** via `public/_media/manifest.json` (**348 entries**: `path+query → {file, contentType, bytes, sourceUrl}`), serving from `public/_media/` (300 files, mux/ + datocms/ subdirs).

### WebGL textures
- `folio.compressed(src)` @ 1053425: `new URL(src, location.href).pathname` (**query stripped**) → lookup in `public/textures/manifest.json` (**65 keys**: `pathname → /textures/<slug>.ktx2`) → `KTX2Loader.loadAsync` → `paintTexture(tex, true)` (no mipmap generation, max anisotropy) → `renderer.initTexture`.
- **Fallback:** if no manifest entry or KTX2 fails, `texture()` loads the plain image (resolved via `_media` manifest). **KTX2 is optional.**
- `paintTexture`: wrap ClampToEdge, mag Linear, min LinearMipmapLinear, colourSpace sRGB.
- `preloadThumbs` / `preloadAll` / `indexCut` stage texture uploads; `manifest()` lazily fetches the texture manifest.

### Video
- `folio.video(src)` @ 1051778: detached `<video muted loop playsInline crossOrigin="anonymous" preload="auto">` → `VideoTexture` (Linear, no mipmaps, sRGB). `requestVideoFrameCallback` wake loop; `watchTab` pauses on `visibilitychange`. Videos live in `$folio.videos` (Map), **not the DOM**.

### Responsive / lazy / caching
- Variants: `thumb` (small) for preloads, `src` (full) for detail, `card` (OG crop) for meta. Selection is by variant URL, not runtime DPR switching.
- Lazy chunks: KTX2Loader (`DJ70QaFT`), GLTFLoader (`Dhdylg00`), Rain (`CHzWqGxK`), basis transcoder.
- Caching: hashed `_nuxt/*` immutable; `_payload.json` per route; basis wasm unhashed (`/basis/`); no service worker.

---

## 5. How to swap in YOUR OWN media (no rendering code changes)

This is the supported edit path. The rendering engine reads only the schema fields above; it never hardcodes content.

1. **Edit content:** replace entries in `content/projects.json`, `content/home.json`, `content/site.json` (and regenerate `content/app-data.json`). For each project/image set your own `src`, `thumb`, `card`, `video` (or null), `width`, `height`, `alt`, `title`, `description`, `tags`, `link`, `awards`, `outlined`, `featured`. Keep `width`/`height` accurate — they drive plane aspect.
2. **Add files:** place images/videos under `public/_media/` and add entries to `public/_media/manifest.json` keyed by the **path+query** your content references → `{file, contentType, bytes}`. (Or reference already-local paths directly.)
3. **Textures (optional):** for KTX2, compress your images with Basis `basisu`/`toktx` (Apache-2.0), place in `public/textures/`, and add `pathname → .ktx2` entries to `public/textures/manifest.json`. **Skip this to use the plain-image fallback** — no rendering change needed.
4. **Rebuild:** `node scripts/build.mjs` (from-content mode) regenerates routes/payloads with your content localized. `node scripts/verify.mjs` re-runs QA.
5. **Font/glyphs:** done — the commercial face and its derived atlases were removed and replaced with **Geist Sans** (OFL-1.1), a variable woff2 plus regenerated atlases baked by the repo's own `scripts/build-glyph-atlas.py`. To swap the face again: put the new woff2 in `vendor/original/` + `public/_nuxt/`, point the `@font-face` in each route at it, and run
   `python3 scripts/build-glyph-atlas.py <font.ttf> public/glyphs/sans-400.json public/glyphs/sans-400.bin 400` (repeat for 500; pass a codepoint list to control coverage). Update `Yf` face ids in the bundle only if you change the weights. See `FONT_REPLACEMENT_GEIST.md`.

**Nothing in `vendor/original/`, `public/_nuxt/`, or the folio engine needs to change to swap content/media.** The content layer is fully decoupled from rendering.

---

## 6. Newsletter pipeline
- Original client: `fetch("/api/subscribe", {method:"POST", body:{email, company}})` — `company` is a **honeypot**. The backend handler is **not recoverable** (category 5).
- Our migration reimplements it: `server/subscribe.mjs` double opt-in (subscribe → `{pending:true}` → confirm → `confirmed`), honeypot drops bots (`{pending:false}`, not stored). Data in `data/subscriptions.json` + `data/outbox/` (reset to empty after QA).

---

## 7. Limitations
- The DatoCMS schema is only partially recovered (GraphQL SDL, Phase 1); the full CMS model/build-time token flow is not exposed.
- Responsive variant selection is URL-based (thumb/src/card), not a runtime `srcset`/DPR ladder — match this when authoring your own variants.
- The texture manifest is keyed by **pathname** (query stripped) while the media manifest is keyed by **path+query**; keep both consistent when adding assets.
