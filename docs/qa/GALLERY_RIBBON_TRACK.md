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

* **flat pose**: `cardPose` only nulls the sheet and zeroes `u_dent`; titles and strip pills
  keep identity orientation and the rect the controller measured. The deleted symbols are
  `cardField`, `followCard`, `attachmentRotations`, `tiltQuat`, `poseQuat`,
  `sheetHalfHeight`, `desktopColumnDelta` - no depth, tilt, drift or follow offset exists in
  the built chunk (verified by grep: 0 occurrences).

The shader, geometry, corner masks, textures, dimensions, spacing, typography, floor,
background and open/close transitions are untouched. Scroll input, easing and inertia remain
the shared plugin's: normal wheel/trackpad scroll, no snapping and no custom momentum.

## 4. Panels stay flat - measured

Settled scroll runs, per-frame sampler over the WebGL meshes (`posefield.mjs`):

| viewport | before: max tilt | before: depth spread | after: max tilt | after: depth spread |
| --- | --- | --- | --- | --- |
| 1280x800 | 25.46 deg | 5.127 | 0.00 | 0.000 |
| 1440x900 | 25.24 deg | 4.981 | 0.00 | 0.000 |
| 834x1112 | 24.99 deg | 4.982 | 0.00 | 0.000 |
| 390x844 (phone) | 0.00 | 0.000 | 0.00 | 0.000 |

Shader state after scrolling, desktop and tablet: every live card mesh has quaternion
`(0, 0, 0, 1)`, `position.z` unchanged, `u_sheetW = u_sheetD = u_sheetV = u_leanA =
u_leanW = u_dent = 0`; floor `u_grid = u_reflA = 0` with the floor still visible; veil
alpha 1. Before/after screenshots at `/tmp/ribbon-{before,after}/1280-fastmid.png` show the
same two panels: sheared trapezoids with a wedge-shaped gap before, two aligned rectangles
with an even gap after.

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

Interaction regression: at 1280, 1440, 768, 834 and 390 the gallery opens a project and
returns to the gallery, 8 panels present, 0 page errors, before and after.

Note on the two long gap values that appear in raw gap histograms (e.g. 3111.95 = 5 x 622.39
at 1280): these are the wrap seam, i.e. two panels of the same frame separated by whole
periods. The phone produces the same values. They are exact multiples of the pitch, so the
ladder is rigid; they are not missing or drifting panels.

## 7. Build

`npm run build` -> `11 HTML routes, 11 payloads, bundle patched (1 string),
mode=pristine-localized`; documented-patch and PII gates pass. Built chunk markers:
`_gvTrack` x2, `Math.floor((n.end-p)/u)` x1.

## 8. Files changed

* `scripts/gallery-vertical.mjs` - shared-progression controller, flat card/title/pill pose,
  removal of the per-card field and the `desktopColumnDelta` velocity hook.
* `scripts/build.mjs`, `vendor/PATCHES.md` - patch notes rewritten to describe the shared
  track and the flat pose.
* `public/_nuxt/mriNB3Nt.js` - regenerated output.
* `docs/qa/GALLERY_RIBBON_TRACK.md` - this report.

## 9. Limits

* Headless rendering uses SwiftShader, so absolute frame rates from this rig are not evidence
  of smoothness; the numbers above are geometric invariants (pose and lattice), which are
  frame-rate independent.
* The phone's ribbon keeps its original shader bending; only the desktop/tablet path is flat,
  as required. "One continuous track" here means one movement model and constant relative
  spacing, not an identical surface treatment to the phone.
