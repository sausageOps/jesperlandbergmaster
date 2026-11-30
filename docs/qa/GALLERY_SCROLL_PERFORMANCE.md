# Gallery scroll performance: investigation and desktop/tablet fix

Scope: home gallery, desktop/tablet (`clientWidth >= 650`) versus mobile (`<= 649`).
Mobile is the behavioural and performance reference and was not modified.

## 1. What was measured, and how

Everything below was measured in headless Chromium (Playwright) against the
production build (`npm run build`, `npm start`) at 1280x800, 1440x900, 768x1024,
834x1112 and 390x844, three runs per configuration, medians reported.

Two independent instrument sets were used:

1. **Frame-rate independent work counters.** `Element.prototype.closest`,
   `Element.prototype.getBoundingClientRect`, `window.getComputedStyle` and
   `document.querySelectorAll` are wrapped before any page script runs, and the
   counts are divided by the number of `folio.tick` calls, so the numbers do not
   depend on the frame rate of the machine doing the measuring.
2. **Per-tick self timing** of the shared `folio.tick` and of the home-only hooks
   (`cardPose`, `syncTitles`, `syncPill`, `syncEnv`), plus CDP
   `Performance.getMetrics` (script, style recalc, layout), `Profiler` sampling
   for GC time, and `longtask` observations.

GPU-side work was measured with GL command counters (`drawElements`, `useProgram`,
uniform uploads, texture uploads per frame) and by comparing the scene contents
of both paths. Re-run any of it with `node scripts/perf-scroll.mjs`.

## 2. What the numbers said

| per render tick | 1280 | 1440 | 768 | 834 | 390 (mobile) |
|---|---|---|---|---|---|
| `closest()` before | 43.94 | 43.62 | 43.30 | 43.11 | 20.00 |
| `closest()` after | 20.00 | 20.00 | 20.00 | 20.00 | 20.00 |
| `getBoundingClientRect` before | 32.58 | 32.30 | 32.43 | 32.42 | 32.95 |
| `getBoundingClientRect` after | 31.33 | 31.29 | 31.65 | 31.56 | 32.95 |
| `getComputedStyle` (shared code) | 6 | 6 | 6 | 6 | 6 |

| per frame | 1280 | 834 | 390 |
|---|---|---|---|
| whole `folio.tick` (scene update) | 0.66 ms | 0.63 ms | 0.56 ms |
| of which home-only hooks, before | ~0.30 ms | ~0.33 ms | 0.13 ms |
| of which home-only hooks, after | ~0.16 ms | ~0.21 ms | 0.13 ms |
| draw calls | 9.9 | 9.1 | 8.2 |
| uniform uploads | ~58 | ~58 | ~63 |

Conclusions that the data supports:

* **The main thread was never the bottleneck.** The entire scene update costs
  0.6 ms per frame on both paths; scrolling never produced a long task
  (`longtask` count 0 at every width, before and after).
* **The desktop/tablet path did have avoidable per-frame work**, and it was all
  inside `scripts/gallery-vertical.mjs`: ~24 extra DOM ancestor walks per frame,
  one forced `getBoundingClientRect()` layout read per frame in the floor anchor,
  ~40 short-lived objects per frame (sheet objects, quaternions, a spread copy of
  the sheet), and eight unconditional `translate3d` writes per frame even after
  the eased position had settled.
* **The remaining difference is GPU fill, not JavaScript.** Compared with mobile
  the desktop/tablet path shades 3.1x the pixels (1280x800 vs 390x844, and at
  DPR 2 that is 4.1 M vs 1.3 M pixels) and draws one extra full-screen plane: the
  floor is visible at `>=650px` and hidden on mobile (`ground.visible = !small`),
  i.e. roughly 4x the fragment work per frame. Removing the floor or the veil
  changes 82% / 84% of the pixels (mean channel delta 66 / 73), so both are
  visually essential and cannot simply be dropped as dead passes.

## 3. What changed

`scripts/gallery-vertical.mjs` (home-only, `>=650px` only; the build regenerates
`public/_nuxt/mriNB3Nt.js` from it):

1. The controller tags the panels it owns at measure time (`_gvTrack`), so the
   per-frame hooks test track membership with a property read instead of one
   `closest('.gallery-vertical-track')` per card, title and pill — 43.9 -> 20.0
   ancestor walks per tick.
2. `cardField` reads the rect the controller already publishes (`_vrect`) instead
   of falling back to layout, derives the half-height straight from the camera
   instead of allocating a sheet, and memoises its result per panel per frame
   (one card asks for it three times a frame).
3. `followCard` and `cardPose` reuse two scratch quaternions instead of cloning
   per title, per pill and per card.
4. `syncTitles` passes a plain 6-field sheet object instead of spreading the live
   sheet every frame.
5. `syncPill` caches the pill's track membership and its card ancestor once per
   element instead of twice per frame.
6. The floor anchor in `syncEnv` uses the measured `_vrect` instead of forcing a
   layout read every frame.
7. A settled panel no longer rewrites an identical `translate3d`: the controller
   skips the write (and the `_vrect` rebuild) when the eased position has not
   changed.

Nothing else moved: panel dimensions, spacing, flat geometry, media, typography,
shadows, background, project order, wheel/touch input, easing constants, parking
margin, wrapping and interactions are untouched. The mobile column controller
(`at`), the shared folio, renderer and shaders are byte-for-byte unchanged.

## 4. Verification

* Production build (`npm run build`) passes both gates: 1 documented bundle
  string patch, and `gate: 0 outbound destinations, 0 personal-identity
  occurrences in shipped files`.
* Deterministic state comparison before/after at 1280, 1440, 768, 834 and 390:
  normalised panel `translate3d` values identical, card uniforms identical, pill
  uniforms identical, floor uniforms identical, no page errors.
* Interaction: wheel scroll down, reverse scroll, project open (Casa Di Solare
  from the centre card), browser back to `/` — all succeed at every width, with
  no uncaught page errors.
* Mobile metrics are unchanged (`closest()` 20.0/tick, `getBoundingClientRect`
  32.95/tick, same hook timing), confirming the fix is confined to `>=650px`.
* Draw-call and uniform counts per frame are unchanged within noise, confirming
  the visual output was not altered.

## 5. Honest limits

This environment has no GPU: WebGL runs on SwiftShader, and frame intervals
swing from 3 to 16 fps between identical runs, so it cannot certify real-device
smoothness. The work above is validated by frame-rate independent counters and by
identical geometry/uniform state, not by a frame-time improvement — and the data
shows the main thread had little to give (0.6 ms/frame).

If desktop/tablet scrolling still stutters on real hardware, the measured
evidence points at fragment throughput, and the remaining levers all change
appearance, so they need a decision rather than a silent patch:

* render the scene at a lower `setPixelRatio` cap than 2 on wide viewports
  (softer images, large fill saving);
* drop the floor pass on the home route at `>=650px`, where its grid and
  reflections are already disabled (changes the base tone behind the cards);
* skip the veil pass while its alpha is 0 on routes that do not use it.

Run `node scripts/perf-scroll.mjs` on the target machine (with a real GPU, no
`--isolate`) to get frame intervals that mean something before choosing one.
