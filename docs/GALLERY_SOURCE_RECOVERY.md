# Gallery Source Recovery — Subsystem Classification

**Phase 2 · read-only · 2026-11-29**
Top-priority deliverable: classify **every gallery subsystem** 1–5, with evidence offsets into `vendor/original/DZyj3ghP.js` (1,144,471 B; identical to `public/_nuxt/DZyj3ghP.js`). Offsets are byte positions of the minified class/method definitions, recorded for reference-only reading. **No code was extracted to files; no runtime was modified.**

Classification key: **1** original editable recovered · **2** readable authorized source · **3** decompiled/reconstructed reference · **4** compiled only · **5** missing. "1-text" = original source *text* recoverable verbatim from a string literal inside a category-4 artifact.

---

## 1. Master classification table

| # | Subsystem | Cat | Minified symbol / offset | Evidence |
|---|-----------|-----|--------------------------|----------|
| 1 | Gallery controller (folio) | **4** | `class jB` @ **1045514** | 140+ methods; state in constructor |
| 2 | Surface/card registration | **4** | `class UF` @ **1042561** | `ensure/attach/held/run/sweep/retire/clear`; `data-flip` modes `auto/none/hold` |
| 3 | Render core (renderer/scenes/camera) | **4** | `class BU` @ **879296** | fov 53.4, z 41.18, near .1, far 2000; DPR cap 2 |
| 4 | Post-processing (lens/bloom/ball) | **4** + 1-text | `class gU` @ **860235**; frag `pU` @ 841270 | 20 uniforms; trail feedback `mU` @ 857977 |
| 5 | Wipe / sheet transition | **4** + 1-text | `class NU` @ ~872404; frag `_U` @ 862814 | two-slot crossfade, 21 uniforms |
| 6 | Idle / frame-skip | **4** | `class FU` @ **877310** | FNV-style hash of uniforms; `wake/fold/value` |
| 7 | Reflection pass | **4** | inside `BU.tick` | layer `CS`, scale `N0`, reflect target recreated on resize |
| 8 | Ribbon/sheet deformation | **4** + 1-text | chunk `Yu` (21,532 B); vertex `QU`/`tF`/`pF`/`CF` | `SHEET_PI`, roll/twist/bow/avoid/tunnel |
| 9 | Materials — image plane | **4** + 1-text | `dF` factory; frag `fF` @ 980444 | corner/border/clip |
| 10 | Materials — sheet | **4** + 1-text | `gF` factory; frag `mF` @ 985571 | shade/white/wash/scrim |
| 11 | Materials — pill HUD | **4** + 1-text | `yF` factory; frag `vF` @ 991889 (16,966 B) | ring/cross/arrow/hover disc, 25 uniforms |
| 12 | Materials — ring | **4** + 1-text | `bF` factory; frag `wF` @ 1010044 | draw/spin/track |
| 13 | Materials — sky / ground | **4** + 1-text | `RF`/`kF`; frag `AF` @ 1021053 / `PF` @ 1024504 | flat `u_c0`; grid + reflection |
| 14 | Materials — blast/hud morph | **4** + 1-text | `NF` factory; frag `LF` @ 1032820 | texA/texB fade/morph |
| 15 | Textures (KTX2/Basis + fallback) | **4** | `compressed/paintTexture/texture/ktx2/manifest` @ 1053006–1053908 | exact-variant manifest keying |
| 16 | WebGL text (curve coverage) | **4** + **2** | `class qn` @ **909283**; frag `eF`/`nF`; measure ~910500 | atlas width 1024; **MIT dom-gpu-text reference** |
| 17 | Glyph atlas build step | **2 (≈1)** | MIT `glyphs.mjs` (skill zip) | schema matches `sans-400.json` |
| 18 | Animation / choreography | **4** + 1-text | GSAP 3.15.0 core; `Kp` @ **871699** | flight/back/stack/title/text/pills/cards timings |
| 19 | Spring/flip/drag primitives | **4** + **2** | `class KU` @ **912777** (= `SpringSet`); `YU` @ 912236 | **`@alpacka/motion` MIT** confirmed bundled |
| 20 | Pointer / wheel / scroll | **4** | entry scroll plugin (~1099000); `CSMsEA09.js` | touch/wheel/keydown + GSAP ticker; custom, **not JScroll** |
| 21 | Drag / inertia / scrub | **4** | `grab/scrubTo/release/syncScrub/setVelocity/dragBow` @ 1083816–1086230 | velocity handoff |
| 22 | Project open/close | **4** | `select/selectTitle/landTitle/titleFlight/releaseTitle/simple/spawn/settle/scan/strand/landSheet/grow/paint/fly/stampClip` | shared-element flights |
| 23 | Hole / ball overlays | **4** | `openHole/bindHole/retargetHole/syncHole` @ 1056814–1058185; `watchBall/showBall/syncBall` | lens hole + ball |
| 24 | Project-to-project transitions | **4** | `depart/enterSlot/retire/sheetOf/scrubPose/fadeLeaving/syncLeaving/drop/releaseHero`; `planNav/kill/use/live/returning/pose` @ 1049914–1051127 | slot-based navigation |
| 25 | Full Index | **4** | page `DNYapgHJ.js` (`__name:"full"`); rail `class OF` @ **1036350** | `rail.point/pick`, `selectTitle`, per-row `u_alpha` |
| 26 | Keyboard navigation | **4** | Escape close-stack `VS` (~1105323); `ArrowUp/Down` @ 1099041/1099068 | layered close, input guard; **no ArrowLeft/Right** |
| 27 | Responsive layout | **4** | `$resize` service; `BU.resize` @ ~880094 | camera aspect, reflect target dispose/recreate, DPR cap |
| 28 | Lifecycle / GPU cleanup | **4** | `disposeMesh/sweepDisconnected/syncRegistry/retire/clear`; `BU.destroy` @ 882088 | 110 × `dispose()`; listener removal |
| 29 | Preloader / boot | **4** | `app` setup (~1137000); `boot/bootSlots/bootTargets/introFlight/bootRelease` @ 1061073–1062708 | 3 bars `data-gl=bar`; progress GSAP `bootP` |
| 30 | Video textures | **4** | `video/wakeVideos/applyVideo/playVideo/watchTab` @ 1051778–1052879 | detached `<video>`, rVFC wake, visibility pause |
| 31 | Rain easter egg | **4** | `class Rain` in `CHzWqGxK.js`; `warmRain` @ 1046924 | lazy-loaded `llamaRain` |
| 32 | Navigation / state composable | **4** | `CSMsEA09.js` | lerp smoothing, grab classes, `[COL] measure` |
| 33 | Link prefetch plugin | **4** | `D6Jn8M47.js` | route payload prefetch |
| 34 | Page components (home/project/full/newsletter/catch-all) | **4** | `mriNB3Nt/rY37MP56/DNYapgHJ/C4m1BJfK` + entry | `__name` literals |
| 35 | Original Vue/TS source, configs, source maps | **5** | — | all 404; no maps (see `EDITABLE_SOURCE_RECOVERY.md`) |

**Aggregate:** the gallery is **category 4 (compiled only)** as an application. Two subsystems have **category-2 authorized editable source** available for reimplementation: **WebGL text** (dom-gpu-text MIT) and **spring/flip/drag motion** (@alpacka/motion MIT). ~20 custom GLSL programs and all choreography constants are **1-text** (verbatim-recoverable original text, rights-limited to the mirror authorization).

---

## 2. Controller state (folio `jB` constructor @ 1045514)

Verbatim field inventory (minified names): `ctx, core(BU), cache(Map), resolved(Map), videos(Map), items(Map), booted(Promise), declared(Promise), bootP{p:0}, bootN, cards[], reg(UF), texts[], hud[], hudA{v:1}, pendingTitle, tl, c(Kp choreo), flights[], titleFly, titleHero, clock, vel, content[], page[], overlay[], pills[], rings[], awards[], scrollP, leaving[], leaveFade, hole{p,s,g,m}, holeEl/holeFrom/holeGroup, ball{p,on,seen,tx,ty,sx,sy,e,w}, ballShield[], ballScan, llamaRain, sky, ground, rail(OF), repel, blastNav/blastRows/blastHeld, origin, flipP, bulge, scrollV, hero, scrub{p}, scrubParts, dragBow`. `core.onTick = t => this.tick(t)`.

This is a single god-object coordinating ~30 subsystems. An independent reimplementation should decompose it (see plan).

---

## 3. Render core (`BU` @ 879296) — verified constants

- Camera: `PerspectiveCamera(53.4, 1, 0.1, 2000)`, `position.z = 41.18`.
- Scenes: `scene` (world) + `over` (overlay/HUD), both rendered with the same camera.
- Renderer: `antialias:true, alpha:true, powerPreference:"high-performance"`, `autoClear:false`, `outputColorSpace = sRGB`, `setClearColor(0,1)`, `setPixelRatio(min(2, devicePixelRatio))`.
- Pre-compiles post/trail/wipe scenes on mount; registers `$resize` + `$event.on("tick")`.
- **Tick pipeline order:** `timer.update` → `onTick(dt)` (folio) → `post.tick/step` → `wipe.tick` → idle gate → optional reflect pass → if no post/wipe: render `scene` then `over` directly; else render `scene`→`post.target` → wipe → post lens pass → `over`. `flushPaint()` resolves `nextPaint` promises.
- `dt` clamped to `1/20`; `timer` is a clock (`oD`).
- **Destroy:** removes resize/tick listeners, disposes reflect target + post + wipe + renderer, removes canvas.

---

## 4. Registration & shared-element flights (`UF` @ 1042561)

`ensure({id,el,make})` creates or re-attaches a plane; `attach` reads `el.dataset.flip` (`auto` → fly from previous rect, `none` → snap, `hold` → defer). `from = V0(el)` (bounding rect). `onFly` → `folio.fly(plane, fromRect)`; `onRetire` → `folio.retire`. `held()/run()/sweep()/retire()/clear()` manage in-flight and retired planes. This is the DOM↔GL shared-element bridge: HTML elements (`article[data-gl=card]`, `data-gl=text`) are measured and mirrored as GL planes that fly between rects.

---

## 5. Motion primitives — confirmed MIT reuse (`KU` @ 912777)

The bundled `KU` class is a field-for-field minified build of **`@alpacka/motion`'s `SpringSet`**: `count/channels/values/velocities/targets` (Float32Array), `awake` (Uint8Array), `coefDt=-1`, `coef`, `activeCount`, `setParams`. The closed-form step `YU` @ 912236 returns `{a,b,c,d}` coefficients (under/critical/over-damped branches); `kS` @ 911870 converts perceptual `{response, dampingRatio, bounce, mass}` → physical `{stiffness, damping, mass}`. This matches the MIT `packages/motion/src/core/{spring,spring-set}.ts` on GitHub. **The site's hover/press/drag/flight motion is built on the author's own MIT spring library** — editable authorized source is available for reimplementation.

GSAP **3.15.0 core** drives discrete timelines (`Kp` choreography). **No GSAP plugins are bundled** — `ScrollTrigger`/`Flip`/`Observer` hits are core lazy-hooks and DOM `MutationObserver`/`IntersectionObserver`, not registered plugins. Scroll/drag/flip are custom + alpacka springs.

---

## 6. Text subsystem (`qn` @ 909283) — category 2 recovery available

- Faces `Yf = [{id:"sans-400",weight:400},{id:"sans-500",weight:500}]`; `idFor` picks nearest weight.
- `qn.load(id)` fetches `/glyphs/{id}.json` + `.bin`, builds a `DataTexture` (RGBA/Float, width 1024, nearest filter, no mipmaps, sRGB).
- Glyph record `{c,n,a,b[4],t,k}` = first curve, count, advance, ink box, band-table texel, band counts — **curve-based quadratic Bézier coverage, not MSDF**.
- Measurement (~910500) reads glyph rects via DOM `Range` (NFC-normalized, per-line span), matching dom-gpu-text `measure.ts`.
- Fragment shaders `eF` @ 928494 (outline, `u_curves`) / `nF` @ 954978 (fill, `u_texture` = curve atlas); vertex `QU`/`tF` carry ribbon deformation so text rides the sheet.
- **MIT dom-gpu-text skill** provides the editable build script (`glyphs.mjs`), the algorithm reference (WGSL), and an explicit WebGL2/three.js porting guide. This is the authorized path to reimplement the text subsystem.

---

## 7. Navigation, transitions, Full Index

- **Open/close:** `select/selectTitle` → `titleFlight` (shared-element title fly) → `simple/spawn/settle` (image planes) → `scan/strand/landSheet/grow/paint/fly/stampClip` (sheet reveal). `openHole/bindHole/retargetHole/syncHole` manage the lens "hole"; `watchBall/showBall/syncBall` the ball overlay.
- **Project-to-project:** `planNav(e,t)` plans the move; `depart/enterSlot/retire/sheetOf/scrubPose` slot the leaving/entering sheets; `fadeLeaving/syncLeaving/drop/releaseHero` clean up. `use/live/returning/pose` track nav state.
- **Full Index** (`DNYapgHJ.js`, `__name:"full"`): reads `$dato.projects()` (CMS order), `folio.scan(el)` registers rows, `rail.point(x,y)`/`rail.pick(e)` drive the hover rail (`OF` @ 1036350, geometry `nd`, blank `Zp`, bulge `Ba`), per-row `u_alpha` synced from row rects; click → `folio.selectTitle(plane, slug)` + router push `/projects/{slug}`. `depart()/fadeLeaving()` on mount.
- **Keyboard:** Escape uses a layered close-stack (`VS`, input/textarea/select guard, `n.repeat` guard); ArrowUp/ArrowDown feed the scroll plugin. No left/right arrow navigation.

---

## 8. Scroll / pointer / drag

Custom Nuxt scroll plugin in the entry (~1099000): `touchstart/touchmove/touchend/touchcancel` (passive), `wheel`, `keydown`; `gsap.config({autoSleep:false})`, `gsap.ticker.lagSmoothing(0)`; a `requestAnimationFrame` loop emits `tick{time,ratio}`; provides `scroll{stop,start,push}`. **Not JScroll** (0 bundle hits) — JScroll is the author's older MIT library, available but unused here. `CSMsEA09.js` adds frame-rate-independent lerp smoothing (`1-Math.pow(d,g)`), grab/grabbable document classes, and a `[COL] measure` warning helper. Drag/inertia: `grab/scrubTo/release/syncScrub/setVelocity/dragBow` with velocity handoff (alpacka `drag.ts`/`velocity-tracker.ts` is the MIT reference).

---

## 9. Lifecycle / GPU cleanup (verified)

`disposeMesh`, `sweepDisconnected`, `syncRegistry`, `retire`, `UF.clear`, `BU.destroy`; **110 `dispose()` call sites**; video `watchTab` pauses on `visibilitychange`; `wakeVideos`/`playVideo` manage detached video elements; KTX2/GLTF/Rain are lazy-loaded chunks. Reflect target disposed + recreated on resize. This is a complete, deliberate cleanup system — an independent reimplementation must match it to avoid GPU leaks.

---

## 10. What must be independently reimplemented

Every category-4 subsystem above. The two category-2 recoveries (text, motion) plus OSS three.js/GSAP give a legitimate foundation; the folio controller, sheet/ribbon deformation, post/wipe/trail, HUD materials, scroll plugin, transitions, preloader, and pages must be written fresh against the behavioural spec (offsets here are the reference). See `INDEPENDENT_REIMPLEMENTATION_PLAN.md` for the proposed file tree, dependency graph, and phasing. **Do not merge recovered bundle text into the migration; the migration stays frozen.**
