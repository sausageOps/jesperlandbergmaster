# Siena gallery grain effect audit

## Scope and conclusion

Read-only investigation of the local Siena reference at `http://localhost:3001/`, with browser-only diagnostic overrides; neither application nor preview server was changed. The existing Voyagerscape worktree was not modified for this investigation. The dominant added grain is **animated, additive monochrome procedural noise in Siena's full-scene WebGL post-process**, not a panel-specific CSS overlay or a noise texture. It also affects uncovered WebGL background. DOM text and interface layers above the canvas are not processed by that shader. Some texture remains in the panel imagery with the added noise disabled: it must not all be attributed to the post-process. The local clone has missing media and video source errors at some desktop widths, so this is not proof about every original source asset.

## Source trace

Siena's bundled source is minified, so these are identifiers and searchable anchors rather than stable source line numbers:

- `/home/user/siena.film/public/site/app.js`, `gm` (around line 473): fragment shader computes a hash from normalized full-screen `v_uv` and `u_time`; it adds `noise * u_NOISE_AMOUNT` equally to RGB and outputs alpha 1. `pe.post.noise_amount` is `.07`. The generated value is nonnegative: the nominal pre-clamp per-channel addition is 0–0.07, or up to about 18/255; a uniform distribution would have mean 0.035, but neither uniformity nor an exact displayed pixel delta is established. Clipping, color conversion and content affect actual results. This is a brightness lift with random variation, not a centered ± noise or a 7% opacity layer. `mdf` and `v_grad` are not used to scale this noise.
- Same file, `Ca`, `Oh`, `ym`, `Ma`: scene is rendered to a viewport-sized render target, then a fullscreen quad samples it and runs `gm`. `Ma.isActive` defaults true. The target uses viewport size times DPR capped at 2. The grain coordinates are screen-space UV, not panel/image UV. Consequently grain does not travel with the image as a texture would. Its hash uses normalized coordinates and nonlinear sine rather than a fixed bitmap or pixel grid, so there is no single asset grain dimension or reliable constant CSS-pixel diameter to report; perceived structure depends on viewport, DPR, GPU and display scaling.
- `at.render` advances time by `.1` each render tick, passed through the post-process. Grain evolves frame to frame; speed depends on actual rendered frame rate, not measured wall-clock time. Scroll speed feeds separate blur/brightness behavior (`u_a_speed`, `u_FILM_POWER=.5`), not the `.07` noise amount. Source inspection predicts the moving panel passes behind a screen-space animated field; a controlled scroll/noise correlation test was not completed.
- Panel shaders `Mf` and `Ff` (around lines 462–465) sample `u_diff` and `u_mask`, apply color/dodge and gradients, and contain no independent noise function. These treatments, media content, lighting and masking must be distinguished from the post-process.
- Searches of `public/site/styles/main.css`, `public/assets/site/css/siena-work-space.webflow.5a4c7c0c2.min.css`, home markup `src/content/pages/home.html`, and the reference source for grain/noise, turbulence, filters, background images and blend modes found no additional panel grain overlay or `feTurbulence`. Relevant CSS includes dark `.grad-bg`, blurred `.panel-shadow`/`.mobile-shadow`, and difference/screen blends on other named elements; these are distinct from grain. This is a source-search finding, not a guarantee about every remote asset.
- Runtime computed styles show the fixed `.canvas` has `z-index:auto` and `.w` has `z-index:1`; gallery DOM images have opacity 0 in the tested state. Canvas pixels receive the post-process, while DOM content painted above it does not. The visible panel can therefore combine WebGL-treated media and unprocessed DOM typography; do not assume all text has grain baked into it.

## Runtime checks and evidence

Headless Chromium with software WebGL, DPR 1, loaded the Siena home page and entered the gallery. Viewports tested (width × height in CSS pixels):

| Class | Viewports |
| --- | --- |
| Mobile portrait | 320×640, 360×800, 375×812, 390×844, 414×896, 430×932 |
| Tablet portrait | 600×960, 768×1024, 834×1194, 1024×1366 |
| Landscape / desktop | 844×390, 1024×768, 1280×800, 1440×900, 1920×1080 |

The canvas backing dimensions matched each viewport at DPR 1. The sampled DOM rotation notice had computed `display:flex` at 600×960 and `none` in the other tested cases. The 844×390 case used a touch/mobile user agent; the larger sizes used desktop emulation, so this is not a complete real-device orientation matrix. No responsive branch changing noise amount was found in the traced shader/post settings. This is source evidence, not a measured `.07` uniform at every size.

At 390, 834 and 1440 a corrected WebGL instrumentation captured the active post program's noise uniform as **0.07**, and successive recorded `u_time` values advanced by approximately 0.1 per render. To compare, the diagnostic changed only the active post-program uniform to zero in the browser's GL context; the normal page and server files were untouched. Screenshots:

- [390 normal](siena-grain-audit/390-normal.png), [on](siena-grain-audit/390-on.png), [off](siena-grain-audit/390-off.png)
- [834 normal](siena-grain-audit/834-normal.png), [on](siena-grain-audit/834-on.png), [off](siena-grain-audit/834-off.png)
- [1440 normal](siena-grain-audit/1440-normal.png), [on](siena-grain-audit/1440-on.png), [off](siena-grain-audit/1440-off.png)

The on images show fine, high-frequency light speckling, especially on dark areas; with the uniform set to zero the canvas background becomes markedly cleaner while visible texture remains in the filmed imagery. The comparisons are **qualitative, not pixel-difference measurements**: they were taken at different animation times and the gallery/text can move between captures. No frozen-frame or matched-frame subtraction was achieved, and no quantitative distribution or spatial size was measured. Runtime values are in [uniform-log.txt](siena-grain-audit/uniform-log.txt); the [compare diagnostic](siena-grain-audit/compare-diagnostic.cjs) documents the ephemeral intervention.

Viewport sweep details are in [small JSONL](siena-grain-audit/viewport-small.jsonl) and [large JSONL](siena-grain-audit/viewport-large.jsonl), with the [sweep diagnostic](siena-grain-audit/viewport-diagnostic.cjs). **Important instrumentation caveat:** that first sweep tried to identify the post shader at attach time, but this application attaches shaders before supplying source; its `grain:[]`, `time:[]`, and `programs:0` fields are instrumentation failure, not evidence that grain was absent. The corrected comparison diagnostic identifies it after source upload. Gallery layout and animation mean logged panel positions are incidental snapshots, not steady-state geometry measurements. At several desktop sizes Chromium also reported `The element has no supported sources`, consistent with unavailable local media; screenshots should not be used to assess all original videos.

## Recommendation for a future Voyagerscape implementation

If a similar appearance is wanted, first choose deliberately whether to grain only the gallery media or the full WebGL scene: Siena uses the latter, with DOM overlays outside it. Design an original, lightweight procedural treatment rather than copying Siena code or assets, and preserve existing gallery geometry, mobile gestures, scroll/controller, typography, masks, lighting and navigation. Test a tunable, restrained luminance grain on dark and bright content, consider whether positive-only lift is desirable, and independently tune desktop/mobile and DPR behavior. Validate with matched frozen-frame on/off captures, multiple actual DPRs and GPUs, motion/scroll and performance checks, and accessible reduced-motion behavior. Do not infer a precise grain size or transfer `.07` as an opacity specification from these observations.
