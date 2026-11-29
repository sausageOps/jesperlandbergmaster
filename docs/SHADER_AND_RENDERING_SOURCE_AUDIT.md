# Shader & Rendering Source Audit

**Phase 2 · read-only · 2026-11-29**
Audit of the rendering stack in `vendor/original/DZyj3ghP.js` (1,144,471 B). All offsets are byte positions in that file. **GLSL source text survives minification verbatim** (template-literal contents are untouched by the minifier, author comments included). Extraction yields *original shader text*; the surrounding JS uniform-wiring is compiled-only. No shader was extracted to a file; no runtime was modified.

---

## 1. Rendering dependencies (verified)

| Library | Version | Evidence | License |
|---------|---------|----------|---------|
| **three.js** | **r185** (`0.185.0`) | `qm="185"`; `data-engine="three.js r${qm}"`; `window.__THREE__` guard | **MIT** |
| **GSAP** | **3.15.0** (core only) | `nn.version=$n.version=ni.version="3.15.0"` | Standard "no charge" (proprietary-but-free) |
| **@alpacka/motion** | bundled (version n/a) | `SpringSet` = `KU` @ 912777, field-for-field match to MIT `spring-set.ts` | **MIT © 2026** |
| **Basis Universal** transcoder | Emscripten UMD | `public/basis/basis_transcoder.js` + `public/_nuxt/basis_transcoder.o4Hde_L7.js` | **Apache-2.0** |
| **zstddec** | in KTX2 chunk | 3 `ZSTD` hits in `DJ70QaFT.js` | **MIT AND BSD-3-Clause** |
| **KTX2Loader / GLTFLoader** | three.js examples | `DJ70QaFT.js` / `Dhdylg00.js` (lazy chunks) | **MIT** |

**GSAP plugins:** none bundled. `ScrollTrigger` (2 hits) is core's lazy-registration hook `vi.ScrollTrigger||Im("scrollTrigger",t)`; `Flip` hits are core's `isFlip` revert check + the unrelated `tFlip` cube uniform; `Observer` hits are DOM `MutationObserver`/`IntersectionObserver`. `registerPlugin` appears 5× (core machinery) but no plugin version strings exist. **Scroll/drag/flip are custom + alpacka springs, not GSAP plugins.**

three.js is bundled **monolithically** into the entry (no separate three chunk). Its ~24 built-in `ShaderLib`/PMREM/shader-pass GLSL literals (offsets 602760–731117) are three.js r185 MIT source.

---

## 2. Custom GLSL program inventory (author's own shaders)

The chunk assembler is `xi=(n,...e)=>n.replace("#include <chunks>", e.join("\n"))` @ **909067**. Vertex/fragment pairs are composed from shared chunks. `Yp` is the shared fullscreen-quad vertex used by post/wipe/trail.

| Role | Fragment (offset / bytes / #uniforms) | Vertex | Factory | Key uniforms |
|------|----------------------------------------|--------|---------|--------------|
| Depth prepass | `rU` @ 784563 / 379 / 3 | `sU` @ 785303 | — | depthColor, depthWidth, depthHeight |
| **Post lens/bloom/ball** | `pU` @ 841270 / **16,701** / 20 | `Yp` | `gU` @ 860235 | u_scene, u_lens, u_radius, u_reach, u_orbit, u_wave, u_aberr, u_squash, u_breath, u_ballA, u_ballWarp, u_ballShade, u_ballEdge, u_trail, u_trailTexel |
| **Trail feedback** | `mU` @ 857977 / 2,248 / 8 | `Yp` | `gU` | u_prev, u_texel, u_decay, u_diff, u_pos, u_amp, u_rad, u_aspect |
| **Wipe / sheet transition** | `_U` @ 862814 / **8,497** / 21 | `Yp` | `NU` @ ~872404 | u_a, u_b, u_live, u_kind, u_p, u_full, u_lens, u_emax, u_reach, u_wave, u_aberr, u_bulge, u_shift, u_band, u_glint, u_glintW, u_px, u_dim |
| **Text outline** | `eF` @ 928494 / **15,878** / 22 | `QU` @ 915627 (12,861 B) | text material @ 967251 | u_curves, u_alpha, u_dim, u_maskM, u_maskCam, u_maskShape, u_maskRes, u_mask, u_c0, u_c1 |
| **Text fill** | `nF` @ 954978 / **11,300** / 17 | `tF` @ 944378 (10,594 B) | text material @ 967251 | u_texture (curve atlas), u_alpha, u_dim, u_mask* |
| Image plane ("simple") | `fF` @ 980444 / 1,358 / 10 | `hF` | `dF` @ 981825 | u_texture, u_size, u_res, u_alpha, u_corner, u_border, u_borderColor, u_clip, u_clipR, u_clipOn |
| Sheet | `mF` @ 985571 / 4,413 / 14 | `pF` @ 982250 (3,315 B) | `gF` @ 990007 | u_texture, u_size, u_res, u_alpha, u_shade, u_shadeS, u_corner, u_white, u_wash, u_scrim |
| **Pill HUD** | `vF` @ 991889 / **16,966** / 25 | `_F` @ 990673 | `yF` @ 1008938 | u_res, u_alpha, u_corner, u_rest, u_lit, u_ring, u_ringW, u_cross, u_arrow, u_arrowR |
| Ring | `wF` @ 1010044 / 6,733 / 14 | `xF` (119 B) | `bF` @ 1016787 | u_res, u_alpha, u_corner, u_border, u_p, u_out, u_outEnd, u_draw, u_spin, u_track |
| Award / metal (3D) | inline @ 1018609 / 1,601 / 6 | inline (normalMatrix) | — | u_color, u_light, u_alpha, u_clip, u_clipR, u_clipOn |
| Sky | `AF` @ 1021053 / 1,009 / 2 | `EF` (571 B) | `RF` @ 1022072 | u_c0 (flat colour), from |
| Ground | `PF` @ 1024504 / 7,260 / 10 | `CF` @ 1022192 (2,306 B) | `kF` @ 1031913 | u_c0, u_c1, u_alpha, u_grid, u_gridF, u_refl, u_reflA, u_reflVP, u_reflSpread, u_reflLX |
| Blast / HUD morph | `LF` @ 1032820 / 2,949 / 11 | `DF` (519 B) | `NF` @ 1035963 | u_texA, u_sizeA, u_texB, u_sizeB, u_fade, u_res, u_alpha, u_corner, u_reveal, u_shadeY |
| Env / edge | inline @ 1048243 / 312 / 3 | — | `mountEnv` @ 1047689 | u_alpha, u_edge, u_max |

**Total custom fragment programs: ~16**, plus shared vertex programs and chunks. The largest (`pU`, `vF`, `eF`) are 15–17 KB each with full author comments — substantial, deliberate shader engineering.

### Shared GLSL chunks (assembled via `xi`)
| Chunk | Bytes | Purpose |
|-------|-------|---------|
| `fg` @ 882307 | — | `uvCover(planeSize, imageSize, uv)` — aspect-correct cover |
| `_a` | 144 | `roundedBox` SDF |
| `ko` | 402 | `clipMask(box, radius)` — u_clipBow, u_clipWarp |
| `PS` | 307 | `pillDisc` — u_pillDisc (centre/radius), u_pillA |
| `Jl` | 267 | bulge — u_bulgeA (signed amplitude), u_bulgeH (frustum half-height) |
| `Vl` | 1,402 | lean — u_leanA (signed depth at frustum edge), u_leanW |
| **`Yu`** | **21,532** | **ribbon/sheet math** — `SHEET_PI`, roll about long axis, twist, bow, avoid, tunnel |
| `HU` | 594 | ribbon "across" coordinate (−0.5…0.5 over the ribbon) |
| `IS` | 537 | lens — u_lens (xy centre, z radius world), u_lensA |
| `zU` | 988 | door lean (strip lean away from viewer) |

Author comments reference original filenames (`gl/index.js`, `reflow.js`, `choreo.js`, `chunks.js`, `./index.js`) — these are **comment cross-references**, not recoverable files (category 5).

---

## 3. Render pipeline (verified from `BU.tick` @ ~879757)

```
timer.update → folio.onTick(dt) → post.tick/step → wipe.tick → idle gate (FU)
  ├─ reflect pass (if reflectOn): layer CS → reflectTarget (scale N0)
  ├─ no post & no wipe: render(scene, camera) → render(over, camera) → flushPaint
  └─ else: render(scene)→post.target
           → wipe.render(renderer, post.target, wipe.target?)   [if wipe.active]
           → post lens pass (u_scene = target.texture)          [if post.active]
           → render(over, camera) → flushPaint
```

- **Renderer:** antialias, alpha, high-performance; `autoClear:false`; output sRGB; clear colour black/alpha 1; DPR capped at 2.
- **Camera:** fov 53.4, z 41.18, near 0.1, far 2000 (comment: "fov 75 at camZ 27" is a *historical* note in `gl/index.js`; the live values are 53.4 / 41.18).
- **Two scenes:** `scene` (world) + `over` (HUD/overlay), same camera.
- **Idle (`FU` @ 877310):** FNV-style hash (`Math.imul(e^UU[0],16777619)`) over uniform values/textures/colors/matrices; skips frames when nothing changed; `wake()` forces a draw. Video textures always wake (version-less).
- **Render order `Lt` @ 909123:** `{backdrop:-2, floor:-1, card:0, sheet:1, flipSide:1.5, flip:2, content:3, caption:3.25, veil:3.5, title:4}`.
- **Layers `DU` @ 872404:** `{live:3, dom:4}`; reflection uses layer `CS`.
- **dt clamp:** `min(delta, 1/20)`.

---

## 4. Text rendering — curve-based coverage (not MSDF)

- Atlas: `public/glyphs/sans-{400,500}.json` + `.bin`; JSON `{width:1024, height:25, curves:6529, ascent:.968, descent:.268, glyphs:{cp → {c,n,a,b[4],t,k}}}`.
- Loader `qn` @ 909283: `DataTexture` (RGBA/Float, width 1024, nearest filter, no mipmaps). The `.bin` is a flat curve buffer + per-glyph band tables.
- Coverage: quadratic Bézier outlines solved per pixel (exact-area box filter, or Slug two-ray). **MIT dom-gpu-text skill** (`reference/shaders.ts` WGSL + `SKILL.md` "Porting to WebGL2 / three.js": RGBA32F width 1024, `texelFetch`) is the authorized editable reference; the site is a GLSL port of the same technique.
- Measurement via DOM `Range` (NFC-normalized, per-line span) — matches `measure.ts`.
- Slug mode: credit Lengyel (public domain since March 2026). Fonts are **excluded** from the skill's MIT grant.

---

## 5. Textures, models, video

- **KTX2/Basis:** `compressed(src)` @ 1053425 → `manifest()` lookup by **exact pathname (incl. query variant)** → `KTX2Loader.loadAsync` → `paintTexture(tex, true)` (compressed: `generateMipmaps=false`, anisotropy=max) → `renderer.initTexture`. Fallback `texture()` loads a plain image. `paintTexture` sets wrap ClampToEdge, mag Linear, min LinearMipmapLinear, colourSpace sRGB. 65 textures + manifest in `public/textures/`. Transcoder Apache-2.0; zstddec MIT+BSD-3.
- **GLTF:** 2 `.glb` models in `public/models/`; `GLTFLoader` lazy chunk `Dhdylg00.js`.
- **Video:** `video(src)` @ 1051778 creates a **detached** `<video muted loop playsInline crossOrigin="anonymous" preload="auto">`, wraps a `VideoTexture` (`kk`, Linear filter, no mipmaps, sRGB). `requestVideoFrameCallback` wake loop calls `core.wake()`; fallback `blind` flag if rVFC absent. `watchTab` pauses on `visibilitychange`; `wakeVideos/applyVideo/playVideo` manage playback. Videos are **not** in the DOM (`$folio.videos` map) — confirmed by Phase-1 QA (52 mp4 requests, videoPlaying:true).

---

## 6. Colour management & cleanup
- `outputColorSpace = sRGB` (`bo`); image/video textures `colorSpace = sRGB` (`En`); data/curve atlas nearest/float/no-mipmaps.
- **110 `dispose()` sites**; `BU.destroy` removes listeners + disposes reflect/post/wipe/renderer + removes canvas; reflect target disposed/recreated on resize; `disposeMesh/sweepDisconnected/syncRegistry` prune disconnected planes.

---

## 7. Recovery verdict for rendering
- **Custom GLSL:** original *text* verbatim-recoverable at the offsets above (category 1-text), embedded in category-4 JS. Reuse for the mirror is covered by the user's authorization; for the user's **own** portfolio, write independent shaders informed by the technique, or obtain an explicit license from the author (`jesper@alpacka.studio`).
- **Text technique + atlas build:** category 2 MIT (dom-gpu-text) — legitimately reusable, including the `glyphs.mjs` build script.
- **Motion:** category 2 MIT (@alpacka/motion).
- **three.js / KTX2Loader / GLTFLoader / Basis / zstddec:** OSS, reusable under their licenses.
- **GSAP:** proprietary-but-free Standard license; reusable for a portfolio under its terms, or swap for an MIT alternative (e.g. motion.dev) in the reimplementation.
- **Engine JS (uniform wiring, pipeline, folio):** category 4 — must be reimplemented.
