# Desktop/tablet gallery: one continuous ribbon track

Phase 2 of the gallery scrolling work. Phone layout is the reference and is unchanged;
everything below is scoped to `min-width: 650px`, where the home gallery renders as a
vertical ribbon instead of the original horizontal carousel.

## 1. What the mobile column actually does

The phone gallery is driven by the controller `at` in `public/_nuxt/CSMsEA09.js`
(exported as `b`). It is a **track-level** model with no per-panel state:

1. On measure it clears every panel's transform and reads the panels' natural layout rects,
   storing `start = top - innerHeight` and `end = bottom` per panel.
2. It computes **one period**

   ```
   period = track.scrollHeight + rowGap        // (+ lead offset when a lead panel exists)
   ```

   which is the distance after which the column repeats.
3. Per frame it advances **one** eased scroll value `n.c`, and each panel is placed with

   ```
   y = wrap(-(period - end), end, n.c)         // gsap.utils.wrap -> vP
   translate3d(0, -y, 0)
   ```

   The window `[-(period - end), end)` has length exactly `period`, and it is derived from
   the panel's *own* `end`. So every panel receives the same scroll value reduced into its
   own window: **all panels are displaced by the same amount**, and a panel that crosses its
   window edge jumps by exactly one whole period, which is invisible because the ladder is
   periodic with `period`. Relative spacing is therefore constant by construction — there is
   nothing to animate, lag, ease or settle per panel.

Measured periodicity (8 panels everywhere, `period == 8 x pitch`):

| viewport | panel h | row gap | pitch | period |
| --- | --- | --- | --- | --- |
| 1280x800 | 584.0 | 38.4 | 622.4 | 4979.2 |
| 1440x900 | 669.0 | 38.4 | 707.4 | 5659.2 |
| 834x1112 | 849.2 | 38.4 | 887.6 | 7100.8 |
| 768x1024 | 774.4 | 38.4 | 812.8 | 6502.4 |
| 390x844 | 743.6 | 6.4 | 750.0 | 6000.0 |

## 2. Why desktop/tablet behaved differently

Two things differed, and only one of them was the cause.

**Not the cause: the wrap arithmetic.** The desktop controller `ie` (the phase-1
replacement in `mriNB3Nt.js`) already reduced one shared eased value per panel,
`wrap(-(period - end), end, eased)`, i.e. the same residue rule as the phone. Measured
before the phase-2 change, the desktop lattice was already rigid: every live gap was an
exact integer multiple of the pitch, deviation <= 0.056 px, zero slot collisions, in all
scroll patterns (see §6 and `lattice-before` numbers in §6 notes).

**The cause: a per-card copy of the mobile shader bend.** Phase 1 emulated the phone's
continuous ribbon bending as *per-mesh* transforms:

```
v          = tanh(columnDelta / 500)
amplitude  = v*|v| * 0.22 * halfHeight * 1.3
depth      = amplitude * (1 - t*t)          t = cardCentreY / halfHeight
angle      = atan(-2 * amplitude * t / halfHeight)
```

applied to each card as `pos.z += depth` and a quaternion about the camera X axis, plus
`followCard()` offsets/orientations for every title and strip pill, plus a zeroed hover
`u_dent`.

That field is continuous in **screen space** on the phone, where the shader bends one
surface. Applied per card it is sampled at **eight discrete centres** and each card is then
kept perfectly flat. Neighbouring cards therefore received different depths and different
tangent tilts, and the surface stopped being continuous at every card boundary: the ribbon
sheared, fanned open, and its gaps changed with scroll velocity. Measured over settled
scroll runs: **max tilt 24.99-25.46 deg, depth spread 4.98-5.13 world units, 87-93 % of
scrolled frames tilted** (phone: 0 / 0). That is what "cards moving on their own"
described — eight small animations, not one track.

## 3. Model implemented

`scripts/gallery-vertical.mjs` now emits, for desktop/tablet only:

* **one progression for the whole track**

  ```js
  const p = ((e % u) + u) % u;              // eased scroll reduced to the period once
  for (const n of panels) {
    const s = p + u * Math.floor((n.end - p) / u);   // whole periods back to this panel
    n.el.style.transform = `translate3d(0px, ${-s}px, 0px)`;
  }
  ```

  `u = last.end + rowGap - first.base.top`, i.e. exactly the phone's
  `scrollHeight + rowGap`, and the placement rule is the same residue rule as the phone's
  `wrap` window. No panel owns scroll state any more.

* **flat pose**: `cardPose` nulls the sheet and zeroes `u_dent`, so every panel is a flat,
  coplanar plane drawn from the rect the controller measured. The per-card field symbols
  (`cardField`, `followCard`, `attachmentRotations`, `tiltQuat`, `poseQuat`,
  `sheetHalfHeight`, `desktopColumnDelta`) are absent from the built chunk (verified by
  grep: 0 occurrences).

The shader, geometry, corner masks, textures, dimensions, spacing, typography, floor,
background and open/close transitions are untouched. Scroll input, easing and inertia remain
the shared plugin's: normal wheel/trackpad scroll, no snapping and no custom momentum.

## 3b. Scroll-linked response, at track level

The phone's sheet answers a gesture through the renderer's own smoothed scroll signal
(`sheet().V` is `min(1, |velocity|)`, and the card shader lifts and recedes with it). Desktop
panels must not bend, so the same signal drives **one rigid body transform for the whole
track** instead:

```js
const p     = track.pendingScroll / 1000        // the track's own pending distance, px
const lean  = -0.078 * response                 // about the viewport centre, X axis
const shift = (0, 0, -2.2 * response)           // whole ribbon back along Z
// every card gets `quat = lean`, every title and pill the same quaternion
// and the same offset; identity when response is 0
```

`response` follows the pending scroll with a short attack (7/s) and release (3.4/s) time
constant measured in wall-clock time, so it builds with the gesture and settles to exactly
zero when the scroll eases out. There is one number and one quaternion per frame: the
renderer's `cardPose` hands every panel the same `pose.quat`, and titles and strip pills are
attached to the same body immediately after their own sync. Nothing is interpolated,
sampled or offset per card, so there is no per-panel lag, no momentum and no drift; the
lean is symmetric with scroll direction, matching the phone's magnitude-based response.

The body also wakes the renderer while it is moving (`core.wake()`), because the renderer
skips redrawing an unchanged scene and the lean would otherwise stop part-way into its
settle on a throttled display.

## 4. Panels stay flat, and move as one body - measured

`body2.mjs` samples every frame, keeps only panels that overlap the viewport, projects their
four corners through the camera, and compares each panel to the first:
`quatDelta` is the largest angle between any two panels' orientations, `coplanar` the spread
of their positions along the body's normal, `topSlope` the tilt of a panel's top edge in
pixels, `trapezoid` the ratio between its top and bottom widths (pure perspective from the
shared lean), and `sheet`/`dent` the deformation uniforms inside each panel.

Final build, all patterns (slow 88 px, normal 420 px, fast 1400 px, mixed reversals):

| viewport | quatDelta | coplanar | topSlope | trapezoid (fast) | sheet | dent | pitch slow / fast | settled |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1280x800 | 0 deg | 0 | 0 px | 5.95 % | 0 | 0 | 2.65 / 4.47 deg | 0 deg |
| 1440x900 | 0 deg | 0 | 0 px | 6.12 % | 0 | 0 | 2.69 / 4.47 deg | 0 deg |
| 834x1112 | 0 deg | 0 | 0 px | 6.31 % | 0 | 0 | 2.67 / 4.47 deg | 0 deg |
| 768x1024 | 0 deg | 0 | 0 px | 6.18 % | 0 | 0 | 2.67 / 4.47 deg | 0 deg |

Zero `quatDelta` and zero `coplanar` error in **every** sampled frame means the panels are
always in one plane with one orientation: the ribbon moves as a single rigid body. `sheet`
and `dent` at 0 in every frame means no panel is deformed, bent or dented - each stays a
flat rectangle, and the trapezoid is ordinary perspective on that flat rectangle, not a
shear (a sheared quad would show a non-zero `topSlope`). Titles and strip pills were also
measured in the body frame: the caption-to-panel offset drifts by at most **7e-14** world
units and its orientation differs by at most **2e-6 deg** from its panel, i.e. captions are
welded to their panels through the lean. Floor `u_grid = u_reflA = 0` with the floor still
visible, veil alpha 1 in every frame.

The per-card deformation that this replaces (phase 1) measured 24.99-25.46 deg of tilt,
4.98-5.13 world units of depth spread, with 87-93 % of scrolled frames tilted - eight
independent orientations instead of one body.

## 5. Phone is untouched

* `public/_nuxt/CSMsEA09.js` (the phone column controller) is **byte-identical** to
  `vendor/original/CSMsEA09.js`; the build never patches it.
* The shared runtime `DZyj3ghP.js` differs from pristine only by the pre-existing
  `graphql.datocdn.com` -> `/api/graphql` localization string; nothing in this change
  touches it.
* Every new branch is gated by `!resize.small` (controller `enabled: () => !g.small`,
  `cardPose`, `syncTitles`, `syncPill`), and the camera/ground patch restores the original
  values when `small` is true (phone keeps `u_grid = 0.08` and no floor).
* Measured on the phone in both builds: tilt 0, depth 0, pitch 750.0, identical pose
  columns, zero collisions.

## 6. Verification matrix

`lattice.mjs`: samples every animation frame while a scroll pattern runs, collects the live
(non-parked) panels' controller rects, and checks that they all sit on one lattice:
`residue = top mod pitch` must agree across panels, every gap must be an integer multiple of
the pitch, and no two panels may share a slot.

After (all patterns, 33-36 frames each, 100 % of frames had >= 2 live panels):

| viewport | slow | normal | fast | reverse | rapid direction change |
| --- | --- | --- | --- | --- | --- |
| 1280x800 | res <= 0.056 px | <= 0.066 | <= 0.066 | <= 0.066 | <= 0.056 |
| 1440x900 | <= 0.056 | <= 0.066 | <= 0.066 | <= 0.066 | <= 0.056 |
| 834x1112 | <= 0.056 | <= 0.056 | <= 0.066 | <= 0.056 | <= 0.056 |
| 768x1024 | <= 0.056 | <= 0.066 | <= 0.066 | <= 0.066 | <= 0.056 |
| 390x844 (phone) | <= 0.541 | <= 0.541 | <= 0.541 | <= 0.541 | <= 0.541 |

Adjacent gap error <= 0.009 px on desktop/tablet (sub-pixel rounding of the 2-decimal
transform value), slot collisions 0 everywhere, phone's slightly larger residue spread is its
own unchanged sub-pixel rounding. Patterns: 88 px/140 ms (slow), 420 px/90 ms (normal),
1400 px/45 ms (fast), mixed +-1200-1500 px reversals, and alternating +-1100 px every 40 ms.

Rigidity and response per pattern (`body2.mjs`), desktop and tablet: pitch 2.65-2.69 deg at
slow speed, 4.47 deg (the cap) at normal, fast and reverse, back to 0 deg once settled,
with `quatDelta = 0` and `coplanar = 0` in every frame of every pattern. A paired capture at
a fixed scroll offset - rest, then response held at full, then released - measured 0 deg at
rest, -4.43 deg with every live panel sharing it exactly, and -0.07 deg after release.

Interaction regression: at 1280, 1440, 768, 834 and 390 the gallery opens a project and
returns to the gallery, 8 panels present, 0 page errors, before and after. Opening a project
removes the home body (its cleanup restores the base orientations and unbinds
`ribbonResponse`); returning re-installs it and the ribbon answers the scroll again.

Note on the two long gap values that appear in raw gap histograms (e.g. 3111.95 = 5 x 622.39
at 1280): these are the wrap seam, i.e. two panels of the same frame separated by whole
periods. The phone produces the same values. They are exact multiples of the pitch, so the
ladder is rigid; they are not missing or drifting panels.

## 7. Build

`npm run build` -> `11 HTML routes, 11 payloads, bundle patched (1 string),
mode=pristine-localized`; documented-patch and PII gates pass. Built chunk markers:
`_gvTrack` x2, `Math.floor((n.end-p)/u)` x1.

## 8. Files changed

* `scripts/gallery-vertical.mjs` - shared-progression controller; flat card/title/pill pose;
  removal of the per-card field; the track-level rigid body response (shared quaternion and
  offset, wall-clock settle, renderer wake) and its binding to the controller's pending
  scroll.
* `scripts/build.mjs`, `vendor/PATCHES.md` - patch notes updated for the shared track, the
  flat pose and the body response.
* `public/_nuxt/mriNB3Nt.js` - regenerated output.
* `docs/qa/GALLERY_RIBBON_TRACK.md` - this report.

## 9. Limits

* Headless rendering uses SwiftShader, so absolute frame rates from this rig are not evidence
  of smoothness; the numbers above are geometric invariants (pose and lattice), which are
  frame-rate independent.
* The phone's ribbon keeps its original shader bending; only the desktop/tablet path is flat,
  as required. "One continuous track" here means one movement model and constant relative
  spacing, not an identical surface treatment to the phone.
* The desktop/tablet response is a rigid body motion, so it cannot reproduce the phone's
  travelling wave along the ribbon: any variation of the transform along the track would
  deform the lattice. A single lean plus pull-back is the closest non-deforming analogue,
  and it is what the response is.
* The scroll signal is the track's pending distance (the same quantity it hands to
  `setVelocity`), so the response is largest when the eased scroll is furthest behind the
  gesture. It is symmetric with direction, as the phone's magnitude-based sheet is.
* Response tuning (lean 4.47 deg, pull 2.2 world units, ~1000 px full-scale pending) was
  calibrated against screenshots and the geometric metrics in this rig; a real 60 fps
  display reaches the same peak with a harder flick and settles in ~0.3 s.
