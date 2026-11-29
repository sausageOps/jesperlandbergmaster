# Source Provenance & Licenses

**Phase 2 · read-only · 2026-11-29**
Every artifact in the migration is bucketed by provenance and license. **Public availability ≠ permission.** No authentication or access restriction was bypassed; all probes were public GET/HEAD. The user's confirmed **full authorization covers the migration mirror only** — it does not extend to claiming proprietary source as ours, relicensing it, or reusing it in the user's own portfolio without a separate license.

---

## Bucket A — Author-published, verified-permission source (MIT)

Explicit MIT grants from the rights-holder (Jesper Landberg). These are legitimately reusable, including in the user's own portfolio, subject to retaining the copyright notice.

| Artifact | Location | License | Notes |
|----------|----------|---------|-------|
| **dom-gpu-text skill** | `https://domgl-text.jesperlandberg.com/dom-gpu-text-skill.zip` (34,157 B) | **MIT © 2026 Jesper Landberg** | `LICENSE` + `SKILL.md` + `reference/{shaders.ts, glyphs.mjs, layer.ts, font.ts, measure.ts}`. WebGPU/WGSL reference + WebGL2/three.js porting guide + atlas build script. **Fonts excluded** from the grant. Slug mode: credit Lengyel (public domain since Mar 2026). |
| **@alpacka/motion** | `github.com/jesperlandberg/alpacka` `packages/motion` (0.1.0) | **MIT © 2026** | TS source: `core/{spring,spring-set,ticker,velocity-tracker,guard}.ts`, `dom/{drag,pointer,style}.ts`, `flip/{flip,flight,dom,rect}.ts` + tests. **Confirmed bundled** in the site (`SpringSet`=`KU`). Not published on npm; GitHub is authoritative. |
| **@alpacka/split** | same repo `packages/split` (0.2.0) | **MIT © 2026** | text splitting primitive |
| **@alpacka/sticky** | same repo `packages/sticky` (0.2.1); npm `@alpacka/sticky` | **MIT © 2026** | published; `npx skills add jesperlandberg/alpacka@sticky` |
| **JScroll** | `github.com/jesperlandberg/JScroll` | **MIT** | older smooth-scroll lib; **not used** by this site (0 bundle hits) |

Repo `alpacka` root: name `lama`, workspaces `packages/*`, devDeps `typescript ^5`, `vitest ^2.1.0`.

---

## Bucket B — Open-source dependencies (identified licenses)

Reusable under their respective licenses. Versions verified from bundle strings / npm registry.

| Dependency | Version | License | Evidence |
|------------|---------|---------|----------|
| three.js | r185 / 0.185.0 | **MIT** | `qm="185"`; npm |
| Vue | 3.5.40 | **MIT** | `iE="3.5.40"`; npm |
| Nuxt | 3.21.10 | **MIT** | `versions.nuxt`; npm |
| Tailwind CSS | v3-family | **MIT** | inline `--tw-*` preflight; npm |
| graphql | (AST inlined) | **MIT** | npm |
| ofetch / ufo / unhead | Nuxt-bundled | **MIT** | npm |
| opentype.js | 2.x | **MIT** | glyph build (skill); npm |
| Basis Universal transcoder | Emscripten UMD | **Apache-2.0** | `github.com/BinomialLLC/basis_universal` LICENSE |
| zstddec | (KTX2 chunk) | **MIT AND BSD-3-Clause** | npm; `DJ70QaFT.js` |
| KTX2Loader / GLTFLoader | three.js examples | **MIT** | three.js repo |

---

## Bucket C — Third-party proprietary (free-but-not-OSS)

| Dependency | Version | License | Terms |
|------------|---------|---------|-------|
| **GSAP** | 3.15.0 (core) | **Standard "no charge" license** | npm license field: `Standard 'no charge' license: https://gsap.com/standard-license`. The license page permits no-charge commercial/non-commercial use **unless end users are charged a usage/access/license fee** for the product. Not OSI open-source. A personal portfolio qualifies; a paid product would need a commercial license. No GSAP plugins are bundled. |

For the user's own portfolio, GSAP is usable under these terms, or swap for an MIT alternative (e.g. motion.dev) during reimplementation.

---

## Bucket D — Compiled production bundles (author's copyright, no license)

The author's copyrighted application code, minified. **No reuse license.** Covered **only** by the user's migration-mirror authorization.

- `public/_nuxt/*.js` (12 chunks) + `vendor/original/` pristine copies: entry `DZyj3ghP.js` (1,144,471 B), pages, nav/state, prefetch, Rain, KTX2Loader, GLTFLoader, basis transcoder, app re-export.
- Inline compiled CSS (`<style>`, 15,629 chars).
- **Verbatim-recoverable original text inside these bundles** (GLSL ~16 programs + chunks, GraphQL documents, choreography/render-order constants): original *source text*, but still the author's copyright; extraction does not confer a license. Reuse for the mirror is authorized; reuse in the user's own portfolio requires independent reimplementation or an explicit license from `jesper@alpacka.studio`.

---

## Bucket E — Our wrapper code (created in this project)

Owned by this project; freely editable.
- `scripts/{build,fetch-assets,verify,package,static-test-server}.mjs`, `asset-urls.json`, `cms-*.graphql`.
- `server/{index,subscribe,graphql-shim}.mjs`.
- `content/*.json` scaffolding (structure ours; **content values** are the author's — Bucket F).
- `package.json`, `README.md`, `.gitignore`, `docs/` (all reports).
- Build localization logic (CDN-host stripping, manifest re-keying).

---

## Bucket F — Author's copyrighted content & media (to be replaced)

The author's identity, copy, photography, and video. **Not licensed for reuse in the user's own portfolio.** Present in the mirror under the migration authorization; must be replaced for the user's own site.
- Project titles/descriptions/awards/tags/links, site SEO/copy, social profiles (`instagram.com/jesperlandberg222`, `x.com/jesper_alpacka`, `linkedin.com/in/jesper-landberg-ba2984256`), email `jesper@alpacka.studio`.
- 300 media files (`public/_media/`), 65 KTX2 textures, 2 GLB models — derived from the author's project photography/video (Mux + DatoCMS assets).

---

## Bucket G — Commercial font (third-party, restrictive) ⚠️

| Artifact | Provenance | License |
|----------|-----------|---------|
| `ABCDiatypePlusVariable.DURmIfav.woff2` (115,148 B) | **ABC Diatype Plus Variable**, Dinamo GmbH (Johannes Breyer, Fabian Harb), © 2020 | **Commercial / paid.** Font metadata: *"Lawful use… excludes modifying, reassembling, renaming, storing on publicly available servers, redistributing and selling."* [1](https://eng.m.fontke.com/font/133660648/detail/) [2](https://fontchecker.vercel.app/font/abc-diatype) |
| `public/glyphs/sans-{400,500}.{json,bin}` | glyph atlases **derived from this font's outlines** | Inherits the font's restrictions. dom-gpu-text `SKILL.md`: *"Fonts are not part of it: whatever face you bake keeps its own licence."* |

**Implication:** the mirror serves the author's licensed font under the migration authorization. For the user's **own** portfolio, they must **license their own font** (or use an open-license face) and **regenerate the glyph atlas** from it. Do not redistribute ABC Diatype or its derived atlases.

---

## Bucket H — Unknown / unlicensed provenance (do not reuse)

- **Author's gists** (30 public): historical prototypes (`Plane.js`, `GlObject.js`, `Smooth.js`, `shaders.js`, `frag.frag`/`vertex.vert`, etc.). **No license stated** → all rights reserved by default. Reference/lineage only; not verified permission.
- **`jesper-font-browser` repo:** no license.
- **Third-party mirrors/recreations** (all unlicensed, NOT original source): `hiiD4vd/interactive-webgl-portfolio`, `sausageOps/{httpsjesperlandberg.com, jesperlandbergv2, jesperlandbergmaster, jesperlandberg-portfolio-reconstruction}`, `2Anblo/jesperlandberg-reproduction`, `mayurswork1-web/anti1`, `Cursed-Coder777/jesper-landberg`, `Fengmei-designer/fengmei-designer.github.io`. Vendored compiled bundles or independent recreations — **excluded from authorized reuse**.
- Exact `@alpacka/motion` version used by the site, exact Vite/Tailwind versions, DatoCMS client package identity: **not recoverable** (no lockfile).

---

## Provenance rules applied
1. **Never label reconstructed/de-minified code as original.** Only verbatim string literals and author-published MIT files are called original text/source.
2. **Public availability ≠ permission.** Gists, mirrors, and compiled bundles carry no reuse grant.
3. **Migration authorization ≠ ownership.** The user may mirror; they may not claim the author's proprietary source/content as theirs or reuse it in their own portfolio without a license.
4. **No auth/DRM bypass.** All recovery was via public endpoints; every restricted path returned 404 and was not circumvented.
5. **Font licensing is separate from code licensing.** The MIT skill explicitly excludes fonts; ABC Diatype is commercial and must be replaced for the user's own site.
