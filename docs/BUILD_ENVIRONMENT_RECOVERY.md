# Build Environment Recovery

**Phase 2 · read-only · 2026-11-29**
What is recoverable about the original dev/build environment, whether the current migration is developable from editable source, and every missing development dependency. **No dependency was installed or upgraded; no build pipeline was modified.**

---

## 1. Verified framework / library versions (from bundle strings)

| Component | Version | Evidence in `DZyj3ghP.js` | License |
|-----------|---------|---------------------------|---------|
| **Nuxt** | **3.21.10** | `versions:{get nuxt(){return"3.21.10"}}` | MIT |
| **Vue** | **3.5.40** | `const iE="3.5.40"` | MIT |
| **three.js** | **r185 / 0.185.0** | `qm="185"`, `data-engine="three.js r${qm}"` | MIT |
| **GSAP** | **3.15.0** (core) | `nn.version=$n.version=ni.version="3.15.0"` | Standard "no charge" |
| **@alpacka/motion** | bundled (exact ver. n/a) | `SpringSet`=`KU` @ 912777 matches MIT source | MIT |
| **Tailwind CSS** | **v3-family** (exact ver. n/a) | inline `<style>` preflight `*,:after,:before{--tw-border-spacing-x:0…}`, 204 `--tw-*` vars; **no** `@layer`/`@property` (v4 markers absent) | MIT |
| **Vite** | via Nuxt (exact ver. n/a) | `__vite__mapDeps` chunk graph + modulepreload polyfill | MIT |
| **graphql** | AST inlined (graphql-tag-style) | `{kind:"Name",value:…}` AST objects; `#import` fragment docs | MIT |
| **DatoCMS client** | custom minimal fetch client | `graphqlEndpointUrl||"https://graphql.datocms.com/"`; generator fetch wrapper | n/a (hand-rolled) |
| **Basis Universal** | Emscripten UMD transcoder | `public/basis/basis_transcoder.js` | Apache-2.0 |
| **zstddec** | in KTX2 chunk | `DJ70QaFT.js` | MIT AND BSD-3-Clause |
| **opentype.js** | 2.x (glyph build, via MIT skill) | `glyphs.mjs` `import opentype from 'opentype.js'` | MIT |

**Not recoverable:** exact Vite/Tailwind/graphql versions, the DatoCMS client package identity (appears hand-rolled, not `@datocms/cma-client`), Node version used by the author, package manager.

---

## 2. Build manifests & chunk graph (recovered)

- **Nuxt build manifest:** `/_nuxt/builds/latest.json` → `{"id":"dae78082-791f-45e5-83d8-7af79c012859","timestamp":1790154674542}` (= **2026-09-23T09:11:14Z**); mirrored at `public/_nuxt/builds/{latest.json, meta/<id>.json}`.
- **Public runtime config:** `datoToken=fc11112cf1e70c9b1c00659c468723` (DatoCMS **read-only** public token, build-time), `buildId=dae78082-…`, `buildAssetsDir="/_nuxt/"`.
- **Vite chunk graph** (`__vite__mapDeps`): entry `DZyj3ghP.js` + lazy chunks `DNYapgHJ` (full), `D6Jn8M47` (prefetch), `mriNB3Nt` (home), `CSMsEA09` (nav/state), `BkQn8csq` (app re-export), `rY37MP56` (project), `C4m1BJfK` (catch-all), `CHzWqGxK` (Rain), `DJ70QaFT` (KTX2Loader), `Dhdylg00` (GLTFLoader), `basis_transcoder.o4Hde_L7.js`.
- **11 routes** (sitemap): `/`, `/full`, `/newsletter`, 8 × `/projects/*`; each with a `_payload.json` and `.md` variant.

---

## 3. What is MISSING (all probed → 404 / not exposed)

| Artifact | Status |
|----------|--------|
| `package.json` / lockfile (npm/pnpm/yarn) | **5** — 404 |
| `nuxt.config.ts` / `.js` | **5** — 404 |
| `tsconfig.json`, `vite.config.*`, `tailwind.config.*`, `postcss.config.*` | **5** — 404 |
| `.env` / `.env.example` | **5** — not exposed |
| Deploy config (netlify/vercel/cloudflare pages), CI workflows | **5** — not exposed (host appears Cloudflare: `cf-cache-status`, cloudflareinsights) |
| Tests / vitest config | **5** — not exposed |
| Font build script (woff2 subset) | **5** — not exposed (no longer needed: the face is now upstream Geist, `public/_nuxt/GeistVariable.woff2`) |
| Glyph atlas build script (site-side) | **5** — but **recoverable via MIT `glyphs.mjs`** (schema-identical) |
| Texture compression script (KTX2/Basis) | **5** — not exposed (reproducible with Basis `basisu`/`toktx` CLI, Apache-2.0) |
| GLTF/model pipeline | **5** — not exposed |
| Codegen (GraphQL types) | **5** — not exposed |
| Source maps | **5** — 12 × `.js.map` 404; no `sourceMappingURL`/`sourcesContent` |
| Newsletter backend (`/api/subscribe` handler) | **5** — only client `fetch("/api/subscribe",{email,company})` visible |

---

## 4. Asset / shader / font processing (reconstructed understanding)

- **Shaders:** authored as GLSL template literals with a custom `#include <chunks>` assembler (`xi`). No external `.glsl` files survive; no shader build step is exposed. In a source project these would be `.glsl`/`.ts` files imported via a Vite plugin (e.g. `vite-plugin-glsl`) — **not recoverable**, must be re-authored.
- **Glyph atlas:** font (woff/ttf/otf) → `opentype.js` parse → quadratic curve buffer + band index → `{id}.bin` (Float32 vec4 texels) + `{id}.json`. **Editable MIT build script available** (`glyphs.mjs`). Browser still downloads the woff2 for DOM layout.
- **Textures:** source images → Basis Universal KTX2 compression → `public/textures/*.ktx2` + manifest keyed by exact original URL variant. Reproducible with `basisu`/`toktx` (Apache-2.0). 65 textures.
- **Font:** at capture time `ABCDiatypePlusVariable.DURmIfav.woff2` (115,148 B), `@font-face font-family:sans; font-weight:200 1000; font-display:swap` (commercial Dinamo font). **Superseded:** the licensed face and its derived atlases were removed; the site now serves **Geist Sans** (OFL-1.1) as `Geist Variable` — see `FONT_REPLACEMENT_GEIST.md`.
- **CSS:** Tailwind v3-family utilities compiled to inline `<style>` (15,629 chars across 2 blocks in `index.html`); custom breakpoint `s:`; arbitrary values (`max-w-[90rem]`, `px-20`). No separate `.css` file in `_nuxt`.

---

## 5. Is the current migration developable from editable source?

**YES — at the wrapper/content/server layer. NO — at the engine layer.**

### Developable now (our own code, zero runtime npm deps)
- **Runtime:** `server/index.mjs` (static + API), `server/subscribe.mjs` (double opt-in newsletter), `server/graphql-shim.mjs` (serves DatoCMS-shaped data from `content/`). Node ≥ 18, **no runtime dependencies**.
- **Content:** `content/{projects,home,site,app-data}.json` — fully editable data layer.
- **Build/QA scripts:** `scripts/build.mjs` (pristine-localized: 11 routes / 11 payloads / 1 string patch), `fetch-assets.mjs` (348/348 assets, 99.9 MB, 0 failed), `verify.mjs` (5-section QA: network/offline/functional/responsive/visual), `package.mjs` (`--static` export), `static-test-server.mjs`, `asset-urls.json`, `cms-*.graphql`.
- **Dev dependency:** Playwright `^1.65.1` (QA only; browsers in snapshot-excluded dirs).
- **Static export:** `dist/` tested on :3001 (71 req / 0 external / 29 KTX2).

### NOT developable from source (compiled engine)
The folio engine, page components, scroll plugin, transitions, and shaders-as-JS are **minified compiled output** (`vendor/original/` + `public/_nuxt/`). Editing them is editing compiled artifacts, not source development. Full source editability requires the independent reimplementation.

---

## 6. Every missing development dependency (for a full source rebuild)

To develop the *original-style* application from editable source, the following would be required (**none installed; listed for the reimplementation plan only**):

**Framework/runtime:** `nuxt@3.21.10`, `vue@3.5.40`, `vite` (Nuxt-pinned), `typescript@^5`.
**Rendering:** `three@0.185.0`, `gsap@3.15.0` (or MIT alternative), `@alpacka/motion` (GitHub MIT, unpublished on npm).
**Styling:** `tailwindcss@3.x`, `postcss`, `autoprefixer`.
**Content:** `graphql`, `graphql-tag`, a DatoCMS client (or the existing JSON shim), `ofetch`/`ufo`/`unhead` (Nuxt-bundled).
**Asset build:** `opentype.js@2.x` (glyph atlas), Basis `basisu`/`toktx` CLI (KTX2), a GLTF pipeline (e.g. `gltf-transform`), `vite-plugin-glsl` (shader imports).
**Text technique:** dom-gpu-text MIT reference (port WGSL→GLSL, or adopt WebGPU).
**Testing:** `vitest@^2.1.0` (alpacka's choice), Playwright (already present for QA).
**Optional author primitives:** `@alpacka/split`, `@alpacka/sticky@0.2.1` (MIT), `JScroll` (MIT, unused by this site).

**Missing config artifacts** (must be authored fresh): `package.json` + lockfile, `nuxt.config.ts`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.ts`, `.env.example`, deploy config, CI, shader/asset/font build scripts, GraphQL codegen.

---

## 7. Our migration's build scripts (reference, already delivered)

| Script | Function | Verified result |
|--------|----------|-----------------|
| `build.mjs` | localize pristine vendor → `public/`, rewrite CDN refs, emit routes/payloads | 11 routes / 11 payloads / 1 patch; mode `pristine-localized`; 0 CDN refs |
| `fetch-assets.mjs` | mirror all media/textures/models/glyphs/fonts | 348/348, 99.9 MB, 0 failed |
| `verify.mjs` | 5-section QA, merges into `docs/qa/report.json` | all 5 sections green; 0 external; 14/14 widths; 5/5 textMatch |
| `package.mjs --static` | static export with texture re-key + manifest preservation | 65/65 texture keys match; `dist/` tested |
| `static-test-server.mjs` | serve `dist/` for offline QA | 71 req / 0 external / 29 KTX2 |
| `server/*.mjs` | runtime + newsletter + GraphQL shim | subscribe→pending→confirm→confirmed; honeypot drops bots |

**Conclusion:** the migration is a developable, self-hosted, content-editable mirror with a clean Node toolchain. The *original application's* build environment is not recoverable (no manifests/configs/scripts exposed); its exact framework versions are known, and its asset/shader/font pipelines are understood well enough to rebuild independently using OSS tooling and the two MIT recoveries.
