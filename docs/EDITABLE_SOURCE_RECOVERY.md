# Editable Source Recovery — Final Investigation

**Phase 2 · read-only investigation · 2026-11-29**
**Scope:** determine whether the original application source of `jesperlandberg.com` is legitimately recoverable in editable form, and what "editable" means for the delivered migration.
**Verdict:** the portfolio application source is **not publicly recoverable**. Two author-published **MIT** codebases *are* recoverable and cover real subsystems (GPU-text technique + build script; spring/flip/drag motion primitives). Everything else is compiled-only, verbatim-string-recoverable, or missing.

No production runtime file, asset, build script, or design element was modified during this investigation. No dependency was installed. Only the seven Phase-2 reports were created.

---

## 1. Classification key (used across all seven reports)

| Cat | Meaning |
|----|---------|
| **1** | Original editable source recovered (author's own source text, editable, with evidence) |
| **2** | Readable authorized source (published by author/rights-holder under an explicit license) |
| **3** | Decompiled / reconstructed reference (derived from compiled output; **never** labelled original) |
| **4** | Compiled only (minified production bundle; no editable source) |
| **5** | Missing (not present anywhere accessible) |

A nuance that matters: **string literals survive minification byte-for-byte.** GLSL shader source, GraphQL documents, and author comments embedded as template literals are *original source text* recoverable verbatim from the bundle. They are category **1-text** (original text) embedded inside a category **4** artifact (the surrounding JS glue is compiled). This is extraction, not decompilation — but it does **not** make the surrounding application editable, and it does **not** confer any reuse license beyond the user's migration authorization.

---

## 2. What was probed (evidence)

### 2.1 Source maps / source paths on the live site — all absent
- `sha256` + grep of all 12 `public/_nuxt/*.js` and `vendor/original/DZyj3ghP.js`: **no `sourceMappingURL`, no `sourcesContent`, no `webpack://`, no `.vue`/`.glsl` file references** (the few `.vue`/`.js` hits are name/string literals and Vite's `__vite__mapDeps` chunk graph).
- HEAD/GET probes on `jesperlandberg.com`: 12 × `/_nuxt/*.js.map` → **404**; `package.json`, `nuxt.config.ts`, `nuxt.config.js`, `tsconfig.json`, `vite.config.*`, `README.md`, `src/main.ts`, `app.vue`, `.git/HEAD` → **all 404**.
- Only `/_nuxt/builds/latest.json` → **200** (build manifest, see `BUILD_ENVIRONMENT_RECOVERY.md`).
- No `@license`/`Copyright` headers survive minification.

**Conclusion:** the original editable app source cannot be recovered from the site. There is no source map, no exposed repo, no config.

### 2.2 Author's GitHub — no portfolio repo
`github.com/jesperlandberg` exposes exactly **3 public repos**:

| Repo | License | What it is | Category |
|------|---------|-----------|----------|
| `alpacka` | **MIT © 2026 Jesper Landberg** | TS monorepo `lama`: `@alpacka/motion` 0.1.0, `@alpacka/split` 0.2.0, `@alpacka/sticky` 0.2.1 | **2** (authorized primitives) |
| `JScroll` | **MIT** | older smooth-scroll library (`src/core/{Smooth,Scrollbar,store,options}.js`) | **2** (not used by this site — 0 bundle hits) |
| `jesper-font-browser` | none | React/Vite font browser | 5 for our purposes (unlicensed) |

**No portfolio / Nuxt / folio repo exists.** `@alpacka/motion` is **not published on npm** (404); its GitHub TS source is the authoritative editable copy. `@alpacka/sticky` 0.2.1 is published (MIT).

### 2.3 Author-published GPU-text skill — the strongest recovery
`https://domgl-text.jesperlandberg.com/dom-gpu-text-skill.zip` → **200**, `application/zip`, **34,157 bytes**. Contents:

```
dom-gpu-text/LICENSE              1,072 B   MIT © 2026 Jesper Landberg
dom-gpu-text/SKILL.md            23,048 B   technique + WebGL2/three.js porting notes
dom-gpu-text/reference/shaders.ts 18,795 B  WGSL coverage shader (exact-area + Slug)
dom-gpu-text/reference/glyphs.mjs  9,074 B  build step: font → curve buffer + band index
dom-gpu-text/reference/layer.ts   20,271 B  instanced DOM-synced text layer
dom-gpu-text/reference/font.ts     2,686 B  curve-table loader
dom-gpu-text/reference/measure.ts  3,960 B  DOM Range glyph measurement
```

- **MIT licensed**, author-published, ~1,100 lines of complete framework-free reference (WebGPU/WGSL).
- `SKILL.md` contains a **"Porting to WebGL2 / three.js"** section: curve buffer → RGBA32F texture **width 1024**, `texelFetch`. The site's atlas (`public/glyphs/sans-400.json`, width **1024**) and glyph loader (`class qn`, DataTexture) match this exactly.
- `glyphs.mjs` output schema `{curves, ascent, descent, glyphs{cp → c n a b t k}}` matches the site's atlas field-for-field (site adds `width`/`height` for the texture layout). **This is the editable build script for the site's text atlas** (or its direct ancestor — not proven byte-identical to the exact revision used).
- `SKILL.md`: *"This skill and its reference code are MIT licensed… Fonts are not part of it: whatever face you bake keeps its own licence."* Slug mode requires crediting Lengyel (public domain since March 2026).

**Category 2** for the text-rendering technique and runtime reference; **category 1-equivalent** for the atlas build step (original editable MIT source). The site's *exact* GLSL text shaders remain category 4/1-text (verbatim-recoverable, see `SHADER_AND_RENDERING_SOURCE_AUDIT.md`).

### 2.4 Author's gists — historical lineage, not the portfolio
30 public gists (`gist.github.com/jesperlandberg`): `Plane.js`, `GlObject.js`, `Core.js/Elem.js/Pool.js`, `Smooth.js`, `virtual-scroll.js`, `carousel.js`, `InfiniteScroll.js`, `clipMenu.js`, `Draggable.js/ImageSlider.js`, `MousePlane.js`, `Stickies.js`, `GlobalRaf/Resize/Scroll.js`, `shaders.js`, `frag.frag`/`vertex.vert`, etc. These are the author's **own public prototypes** showing the lineage of the DOM-synced GL plane engine. **No license is stated** on gists → all rights reserved by default; usable as reference/inspiration, **not verified permission for reuse**. None is the current portfolio source.

### 2.5 Third-party mirrors — NOT original source (do not use)
GitHub search returns only third-party clones/recreations, **all unlicensed**:
`hiiD4vd/interactive-webgl-portfolio`, `sausageOps/{httpsjesperlandberg.com, jesperlandbergv2, jesperlandbergmaster, jesperlandberg-portfolio-reconstruction}`, `2Anblo/jesperlandberg-reproduction`, `mayurswork1-web/anti1`, `Cursed-Coder777/jesper-landberg`, `Fengmei-designer/fengmei-designer.github.io`. These are vendored **compiled bundles** or independent recreations. **None is the author's editable source.** Public availability ≠ permission.

---

## 3. Recovery summary by artifact class

| Artifact | Category | Evidence / location |
|----------|----------|---------------------|
| Vue/Nuxt app components (`app.vue`, pages, `Text/Pill/Simple/Award`) | **4** | compiled in `DZyj3ghP.js` + page chunks; `__name` literals only |
| Folio gallery controller / registry / core | **4** | `jB`/`UF`/`BU` minified classes (offsets in `GALLERY_SOURCE_RECOVERY.md`) |
| Custom GLSL shaders (~20 programs + chunks) | **1-text / 4** | verbatim template literals with author comments; offsets in shader audit |
| GraphQL documents + author comments | **1-text / 4** | `V2` ProjectFragment (566 chars), `q2` catalogue (1,245 chars), asset fragment — verbatim |
| Choreography / render-order / layer constants | **1-text / 4** | `Kp`, `Lt`, `DU`, `Yf` verbatim objects |
| GPU-text **build script** (`glyphs.mjs`) | **2 (≈1)** | MIT skill zip, schema matches site atlas |
| GPU-text **technique / runtime reference** | **2** | MIT skill `reference/*.ts` (WebGPU; WebGL2 port documented) |
| Spring/flip/drag motion primitives | **2** | `@alpacka/motion` MIT TS; `SpringSet` (`KU`) confirmed bundled |
| CSS (Tailwind utility) | **4** | compiled inline `<style>` (15,629 chars), `--tw-*` vars |
| three.js / GSAP / Vue / Nuxt | **2** | OSS/proprietary deps, identifiable versions (see build report) |
| `package.json`, lockfile, `nuxt.config`, `tsconfig`, Vite config, `.env`, deploy, tests, CI | **5** | all 404 / not exposed |
| Font/glyph/texture build scripts (site-side) | **5** | not exposed (glyph build recoverable via MIT skill; texture compression via Basis CLI) |
| Newsletter backend (`/api/subscribe` handler) | **5** | only the client `fetch("/api/subscribe",{email,company})` is visible |
| DatoCMS schema | **3 (partial)** | GraphQL SDL recovered in Phase 1; full schema not exposed |

---

## 4. What "editable" means for the delivered migration today

The migration (`/home/user/jesperlandberg-migration/`) is **developable and editable at three layers**, and **not editable at the engine layer**:

- **Editable now (our wrapper, category 1 — our own code):** `content/*.json` (projects/home/site/app-data), `scripts/*.mjs` (build/fetch/verify/package/static-test), `server/*.mjs` (index/subscribe/graphql-shim), `public/_media/` + manifests, `docs/`. Node ≥ 18, **zero runtime npm dependencies**; Playwright is dev-only for QA.
- **Verbatim-recoverable but rights-limited (category 1-text):** GLSL, GraphQL, constants — extractable from `vendor/original/DZyj3ghP.js` at the recorded offsets. Reuse is covered **only** by the user's migration-mirror authorization, **not** by an OSS license. For the user's *own* portfolio these must be independently reimplemented or explicitly licensed from the author.
- **Not editable (category 4):** the folio engine, page components, scroll plugin, transitions — minified compiled JS. Editing these means editing compiled output, which is fragile and is **not** source development.

**Bottom line:** the migration is a faithful, self-hosted, content-editable **mirror**. It is **not** an editable-source codebase of the original application. Full source editability requires the independent reimplementation in `INDEPENDENT_REIMPLEMENTATION_PLAN.md`, built on the two MIT recoveries (alpacka motion + dom-gpu-text) plus OSS dependencies.

---

## 5. Honest limitations
1. No claim is made that any reconstructed/de-minified code is "original source." Only verbatim string literals and author-published MIT files are called original.
2. The skill's `glyphs.mjs` is schema-identical to the site atlas but is **not proven** to be the exact revision that produced it.
3. `@alpacka/motion` is confirmed bundled by field-for-field match of `SpringSet` (`KU`) to the MIT `spring-set.ts`; the *exact* package version used by the site is not recoverable (no lockfile).
4. Gists and third-party mirrors carry **no reuse license** and are excluded from authorized reuse.
5. The author photography/video/copy remains the author's/third-party's copyrighted content (the commercial ABC Diatype font, Dinamo, has since been removed and replaced with OFL Geist Sans) — see `SOURCE_PROVENANCE_AND_LICENSES.md`.
