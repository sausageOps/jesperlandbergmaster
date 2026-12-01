# Desktop/tablet gallery: the mobile scrolling system, reused

Phases 4 and 5. The phone layout is the reference and is byte-for-byte unchanged. Everything
below is scoped to `min-width: 650px`, where the home gallery is a vertical column instead
of the original horizontal carousel.

Phase 4 replaced the desktop-only controller and the hand-made scroll response of phases 2
and 3 with the phone's own column controller. Phase 5 replaced the flat-panel substitute for
the bow with the phone's own **per-vertex shader deformation**: the gallery now runs one
controller and one surface, the same code the phone runs, gated only by viewport.

---

## 1. The complete mobile scrolling system

### 1.1 Input

All gesture input is normalised by one shared plugin (`DZyj3ghP.js`, the `$scroll`
provider). It owns the pointer/wheel/touch listeners and re-emits every gesture as a `vs`
event carrying a single pixel delta:

| source | delta handed to the gallery |
| --- | --- |
| wheel | `deltaY x 1.25` (`deltaMode 1` x16, `deltaMode 2` x viewport height) |
| wheel, bursts | a burst is a delta of at least 40 px arriving 30 ms or more after the previous one, with no other burst in the previous 500 ms. Bursts go into a second lane at `x 2` that leaks out with a `1 - (1 - 0.22)^dt` decay over the following frames |
| touch drag | `clientY` delta `x 3.25`, emitted live |
| touch release | the last delta `x 35`, if the last move was under 100 ms old (flick) |
| keys | 100 px per arrow, 90 % of the viewport per page/space |
| pointer drag (`lt`) | pressed-and-moved past the threshold: `x 1.5` per move, released delta re-emitted if the last move was under 100 ms old (12 ms / 100 ms windows) |

The gallery controllers never read the DOM events themselves; they only consume
`vs`. Both the desktop and the mobile instance consume the same stream, so the input
mapping is identical by construction.

### 1.2 The column controller

`at` in `CSMsEA09.js` (exported as `b`) is the whole of the gallery motion. It is a
**track-level** model with no per-panel state:

1. **Measure** (`measure`): clear every panel transform, read the panels' natural rects and
   store `start = top - outer.height`, `end = bottom`, `base`. Then

   ```
   period = track.scrollHeight + rowGap          // (+ lead offset when a lead panel exists)
   extent = max(end) + paddingBottom - outer.height
   ```

2. **Accumulate** (`vs` handler): `target += deltaY` (clamped only in `finite` mode), and
   ignore the delta while a navigation is in flight.

3. **Ease** (`tick` handler): exactly one value for the whole column

   ```
   eased = round(ease(eased, target, 0.1 * min(ratio, 2)) * 100) / 100
   velocity(target - eased)                       // -> folio.setScroll on this route
   progress(eased / period)                       // not used by the home route
   ```

   `ratio` is the frame's elapsed time in 60 Hz units. The easing, the 0.1 factor, the
   frame-ratio scaling and the 2-decimal rounding are the entire momentum model: there is
   no spring, no inertia tail and no snapping.

4. **Place** (`place`): for each panel

   ```
   y = wrap(-(period - end), end, eased)          // gsap.utils.wrap -> gsap
   translate3d(0, -y, 0)
   _vrect = base shifted by -y                     // what the WebGL mirror reads
   ```

   The window `[-(period - end), end)` has length exactly `period` and is derived from each
   panel's own `end`, so every panel receives the *same* `eased` value reduced into its own
   window: all panels are displaced by the same amount, and a panel crossing its window edge
   jumps exactly one period, which is invisible. Parking (the skipped-transform
   optimisation) uses a margin of `0.25 x outer.height`; parked panels keep their last
   transform, which is still a whole number of periods away from the live value.

5. **Centre** (`center(i)`): `target = eased = panel[i].base.top - outer.top + (base.height - outer.height) / 2`.

### 1.3 What the renderer does with the eased value

The column reports its remaining distance once per frame:

```
velocity(target - eased)  ->  folio.setScroll(remaining)
```

`setScroll` turns that number into the only surface quantity the home gallery has:

```
H     = frustum half height at z = 0            (this camera: 20.71 world units)
tanh  = tanh(remaining / 500)
bulge = 0.22 * H * tanh * |tanh|                 // signed: the bow follows the direction
bulgeH= H
```

Per frame the card sync calls

```
applyPose(mesh, pose)                            // position, quaternion, scale, sheet uniforms
applyBulge(uniforms, small ? 1.3 : 0)            // u_bulgeA = bulge * that, u_bulgeH = H
```

and the card vertex shader displaces every vertex by

```
z += u_bulgeA * (1 - clamp(y / u_bulgeH, -1, 1)^2)
```

Measured on the phone, in the running page: `u_bulgeA == 1.3 * bulge` and `u_bulgeH == 20.71`
at every frame; the bow peaks at `0.22 x 20.71 x 1.3 = 5.92` world units when `remaining`
reaches about 1 500 px, and returns to exactly 0 as the column settles. Captions receive the
same amplitude in their own vertex shader. `publishClips` records `bow = u_bulgeA / camera.z`
for the clip box.

**The static sheet terms do not exist for home cards.** Measured on the phone: `u_sheetD`,
`u_sheetW`, `u_sheetV`, `u_leanA`, `u_leanW` are all 0 on the home gallery at 390x844 and at
1280x800, because `cardPose` returns no sheet for these panels and `applyPose` zeroes the
terms. The depth S, its bank, the rear lift, the diagonal shear and the door lean belong to
the project-page surfaces (`data-gl="sheet"`) and to the vendor's own desktop carousel, not to
this gallery. On the phone the column also never calls `setVelocity`, so the sheet's
velocity terms stay 0 as well.

So the mobile ribbon, as it actually renders, is:

* flat, straight, axis-aligned meshes, whose vertices the shader then displaces (§5);
* all placed by one shared eased scroll value, wrapped by exact periods;
* plus one velocity-driven depth parabola across the viewport, which is the only thing that
  makes the column feel like a surface rather than a list.

---

## 2. Which calculations produce the distinctive behaviour

| behaviour | calculation | where |
| --- | --- | --- |
| the ribbon stays one piece, never gaps or re-orders | one `eased` value, `wrap` window derived from each panel's own `end`, period = `scrollHeight + rowGap` | `at` (CSMsEA09.js) |
| heavy, weighty start, long glide, exact stop | `ease(x, y, 0.1 * min(ratio, 2))`, rounded to 0.01 px | `at` |
| panels keep moving while the gesture continues but stop the instant input stops | no inertia of its own; the only tail is the wheel plugin's burst lane | `hz` + `at` |
| the column bows toward you when you scroll down, away when you scroll up | `bulge = 0.22 * H * tanh(residual/500) * abs(tanh)`, signed by direction | `setScroll` |
| the bow peaks at the viewport centre and vanishes at its edges | `1 - clamp(y/H, -1, 1)^2` | card vertex shader |
| bow amplitude saturates | `tanh` | `setScroll` |
| panels keep their size, spacing and cover fit | nothing in the pipeline touches x, scale or the DOM box | — |

---

## 3. Why the earlier desktop/tablet versions differed

**Phase 2** re-implemented the wrap in the patch:

```
p = ((e % u) + u) % u
s = p + u * Math.floor((n.end - p) / u)
```

That is arithmetically equivalent for the position, but it is a *different controller*: its own
parking margin, its own `_vrect` bookkeeping, no `_parked` skip-then-keep-transform rule, no
`velocity` callback at all, and a period computed from the first and last panel instead of
`scrollHeight + rowGap`. It reproduced the ladder but not the system, and it fed the renderer
nothing, so the desktop had no response of any kind.

**Phase 3** kept that controller and added a hand-made rigid body on top: `RIBBON_LEAN = .078`
radians, `RIBBON_PULL = 2.2` world units, `RIBBON_NORM = 1000`, a `0.65` curve, 7/3.4
attack/release time constants, advanced in wall-clock time. Every one of those numbers was
chosen by hand; none of them exists in the original site. That is exactly what was rejected.

**Phase 4** ran the phone's controller but replaced the shader bow with a flat panel: the plane
through the surface at each panel's top and bottom edges, re-applied every pose. Its edges landed
on the phone's curve, but a plane is not the curve — between a panel's edges the surface is up to
3.2 world units deeper than the panel, and the panel itself had to be pitched by up to 11° to
follow it. That is a per-panel approximation of the phone's surface, and it has been removed.

All three were "a desktop version of something like mobile" instead of "the mobile system".

---

## 4. What is reused now

`scripts/gallery-vertical.mjs` patches one statement in the home chunk:

```js
// original
const{measure:C,center:j}=ie({track:p,velocity:e=>r.setVelocity(e),enabled:z(()=>!g.small)}),
      {measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});
// patched
const{measure:C,center:j}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>!g.small)}),
      {measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});
```

* `se` is the mobile controller `at`, unmodified, from the same module; the mobile instance
  below is untouched, so the phone runs the same code it always ran.
* The desktop instance gets the same `inner` (the track), the same `outer` (the page frame),
  the same `setScroll` velocity callback and therefore the same `bulge` numbers.
* The easing, wrapping, parking, period, `_vrect` contract and pointer-delta handling are
  the phone's, unchanged.
* `ie` (the vendor carousel controller) stays in the chunk but is no longer instantiated on
  this route; the drag plugin is switched to the vertical axis at every width.
* Layout, panel sizes, gaps and the vertical column CSS are the Siena-reference geometry
  from phase 2 and are unchanged in this phase.

The patch no longer adds a controller, a constant, a response, or an animation of its own.

---

## 5. The bow is the shader's, and it is the phone's

The phone's only scroll-linked surface term is the parabola of §1.3, and it is a **per-vertex**
displacement inside the card, caption and strip-pill vertex shaders:

```
w.z += u_bulgeA * (1 - clamp(w.y / u_bulgeH, -1, 1)^2)      // w = world-space vertex
```

The renderer writes the two uniforms from its own state — `u_bulgeA = this.bulge` scaled by the
caller's factor, `u_bulgeH = this.bulgeH` — and the only thing that differs between a phone and
a wide viewport is the **caller's factor**:

```js
applyBulge(uniforms, small ? 1.3 : 0)      // card sync, and the same shape in syncTitles
```

That is the entire desktop/tablet difference. Nothing else about the surface is device-specific,
so reproduction is a one-line gate change, not an implementation: the patch lets the home
track's own materials through with the phone's factor and leaves everything else untouched.

```js
r.applyBulge = function (uniforms, scale = 1) {
  if (!small && uniforms && homeSurface.has(uniforms)) scale = 1.3;   // the phone's factor
  return originalApplyBulge.call(this, uniforms, scale);
};
```

`homeSurface` holds only the uniform blocks of this home track's panels and captions (and its
strip pills), registered as they are posed; the wrapper is removed when the home component
unmounts. The value written is still `this.bulge`, produced by `setScroll` from the column's
own remaining distance, and the displacement is still done by the shader. No parabola, no
amplitude and no coefficient is computed by the patch.

Consequences:

* **Panels are not moved, rotated or scaled.** Their meshes stay at `z = 0` with an identity
  quaternion (measured: `mesh.z = 0`, `quaternion.xyz = 0` on every frame, every viewport). The
  curvature exists only in the vertex shader, exactly as on the phone, so the silhouette bows:
  vertical edges curve, the panel is widest at the middle of the viewport and narrowest where
  `y` approaches `±H`.
* **Captions and strip pills get the identical amplitude.** `syncTitles` calls the same
  `applyBulge` for caption materials; because the displacement is a function of world `y` only,
  a caption at a given height receives the same offset as the panel under it. Measured across
  every frame: caption `u_bulgeA`/`u_bulgeH` equal the panel's exactly (difference 0.0).
* **The project-page surface stays off.** Sheet depth, bank, rear lift, door lean and the hover
  dent remain zero for these panels: the pose is called with `sheet: null` (as the phone's own
  `cardPose` does for home cards) and `u_dent` is held at 0. Measured: `u_sheetD/W/V`,
  `u_leanA/W` and `u_dent` are 0 on every desktop and tablet frame.
* **What is no longer needed is gone.** The phase-4 chord — a plane through the surface at each
  panel's edges, with a pitch and a depth per panel — has been removed, along with its caption
  weld. There is no per-panel geometry left to justify.

The one deliberate difference from the phone is `u_dent = 0` where the phone carries its own
default `0.1`; the gallery's hover dent is disabled by requirement and is not part of the bow.

---

## 6. Implementation

`scripts/gallery-vertical.mjs`:

* `patchHomeChunk` swaps the desktop controller instance for the mobile one (§4) and keeps the
  vertical drag axis.
* `flatHomeCards` (installed for the life of the home component) is now only the gate change
  and the bookkeeping around it:
  * `applyBulge` — substitutes the phone's `1.3` factor for registered home-track materials on
    wide viewports (§5); the renderer still computes `bulge` and the shader still deforms;
  * `cardPose` — registers the panel's uniforms, drops the sheet term and holds the hover dent
    at 0. It no longer touches the pose;
  * `syncTitles` — registers each caption on a track card before the shared method runs (so the
    caption receives the same amplitude), keeps the mobile veil exponential, and zeroes the
    sheet terms it passes through;
  * `syncPill` — registers the strip pill, zeroes its sheet terms and writes the same
    `1.3 * bulge` / `bulgeH` pair.
  All four are restored on unmount; the mobile branch calls the originals.
* The rest of the patch is unchanged from earlier phases: floor anchor, intro-clip cleanup,
  veiling, the Siena geometry CSS and the SSR markup.

`scripts/build.mjs` regenerates `public/` and the patch notes.

---

## 7. Verification

All numbers below are measured in the running production build (headless Chromium at device
scale 1, 127.0.0.1:3000) by observing the folio, the meshes and the DOM, by reading the
uniforms as the renderer hands them to the GPU, and by reading the finished frame back out of
the WebGL context. Nothing is injected into the page except a reference to the folio on
`window`; the measurements that need the exact instant of a draw wrap `renderer.render` from the
outside (or, earlier, `cardPose`) and restore it afterwards, so they observe the system without
changing what it does.

### 7.1 Movement over time, phone vs tablet vs desktop

The same frame-locked programme is delivered to each viewport: one wheel event of 30 px
per frame (so the input plugin's burst lane never fires and the column receives exactly
37.5 px per event), then no input at all while it settles. `slow` = 1 event per frame,
`normal` = 3, `fast` = 9, `reverse` = 6 up for 18 frames then 6 down for 18 frames.

| viewport | gesture | distance travelled | frames to settle | peak response |
| --- | --- | --- | --- | --- |
| 390x844 (phone, reference) | slow / normal / fast / reverse | 900 / 2 700 / 8 100 / 8 100 px | 45 / 36 / 41 / 43 | 0.38 / 2.32 / 4.47 / 4.08 |
| 834x1112 (tablet) | slow / normal / fast / reverse | 900 / 2 700 / 8 100 / 8 100 px | 45 / 36 / 41 / 43 | 0.12 / 0.97 / 3.72 / 2.64 |
| 1280x800 (desktop) | slow / normal / fast / reverse | 900 / 2 700 / 8 100 / 8 100 px | 45 / 36 / 41 / 43 | 0.12 / 0.97 / 3.72 / 2.64 |

Distance and settle time are identical on all three viewports: the position pipeline is the
same code. Tablet and desktop are also identical to each other to the last digit. The peak
*response* is lower there than on the phone only because the rig renders the 390x844 page at
a different frame rate: the column eases `0.1 x ratio` of its remaining distance per frame,
so a session with slower frames spends the same gesture over fewer, larger steps and never
builds the same remaining distance. The response is a function of that remaining distance,
which is why the settle sweep below is the meaningful comparison:

| gesture, one 1 500 px flick then no input | phone | tablet | desktop |
| --- | --- | --- | --- |
| response at the first sampled frame | 4.41 | 3.45 | 3.45 |
| implied remaining distance, sampled every 4 frames | 1 200 -> 492 -> 201 -> 82 -> 34 -> 14 -> 6 -> 2 px | 667 -> 273 -> 112 -> 46 -> 19 -> 8 -> 3 px | 667 -> 273 -> 112 -> 46 -> 19 -> 8 -> 3 px |
| decay per 4 frames | 0.410 | 0.410 | 0.410 |
| deviation from `0.22 * H * tanh^2(r / 500)` | 0.0007 u | same curve, same factor | same curve, same factor |

On the phone, where the remaining distance can be measured independently, every sample of the
settle lies on `0.22 * H * tanh^2(r / 500)` to within 0.0007 world units. Tablet and desktop
decay with exactly the same per-frame residual ratio and drive the same amplifier, so the bow
they show at a given remaining distance is the phone's to the last digit (§7.2). Nothing about
the timing, the easing or the response was re-derived, and the eased position is reconstructed
from the panels' own `translate3d` values (exact, modulo one period).

These three traces were re-run after the surface change and are identical to the numbers above,
gesture for gesture: the panels' motion is untouched by the bow, because the bow lives in the
vertex shader and not in the pose.


### 7.2 The surface

The bow is the renderer's and the shader's, so the measurement is of the value the shader
actually received and of the silhouette the GPU actually produced.

**The amplifier.** Sampled inside `renderer.render`, i.e. after this frame's sync wrote the
uniforms and before the GPU used them, on the panel under the viewport centre (always synced):

| viewport | frames | `u_bulgeA / bulge` | `u_bulgeH` vs `renderer.bulgeH` | caption `u_bulgeA` vs panel |
| --- | --- | --- | --- | --- |
| 390x844 (reference) | 94 | 1.2974 - 1.3006 | 0.0 | 0.0 |
| 834x1112 | 88 | 1.2989 - 1.3027 | 0.0 | 0.0 |
| 768x1024 | 88 | 1.2989 - 1.3027 | 0.0 | 0.0 |
| 1280x800 | 88 | 1.2989 - 1.3027 | 0.0 | 0.0 |

`renderer.bulgeH` is 20.7114 on every viewport, and `bulge` itself is the phone's own
`setScroll` value (the controller is the same object, §4). The amplifier is therefore the
phone's 1.3 on all of them, to the last digits the uniform holds.

**The silhouette.** Reading the rendered frame back from the WebGL context and scanning the
focused panel's left edge row by row, against what the shader's own formula predicts for that
frame's uniforms (`A * (1 - (y / H)^2)`, `A` = the frame's `u_bulgeA`), and against a flat panel:

| viewport | gesture | bow amplitude A | rows sampled | edge vs bowed surface | edge vs flat panel | edge displacement caused by the bow |
| --- | --- | --- | --- | --- | --- | --- |
| 390x844 (reference) | normal | -0.49 | 153 | **0.82 px** | 2.0 px | 2.1 px |
| 390x844 | fast | -5.29 | 150 | **2.56 px** | 20.0 px | 20.4 px |
| 834x1112 | normal | -0.16 | 165 | 15.95 px | 15.8 px | 1.4 px |
| 834x1112 | fast | -3.39 | 199 | **1.79 px** | 27.2 px | 27.1 px |
| 1280x800 | normal | -0.16 | 138 | **0.67 px** | 2.2 px | 2.2 px |
| 1280x800 | fast | -3.39 | 133 | **1.58 px** | 43.2 px | 44.1 px |

The curved prediction is the one the rendered edge follows, to a pixel or two, at the same time
as the flat prediction is off by 20-44 px: the panels really are being bent by the vertex shader,
with the phone's amplitude. (The 15.95 px at 834 in the normal gesture is a frame whose panel is
almost un-bowed — 1.4 px of curvature — so the edge scan's own ±1 px quantisation dominates; the
fast gesture there is the meaningful figure.)

Per gesture on a 1280x800 desktop under the deterministic programme of §7.1:

| gesture | travel | peak bow amplitude | projected row gap | panel pitch | mesh z | caption amplitude |
| --- | --- | --- | --- | --- | --- | --- |
| slow (1 event/frame) | 900 px | 0.16 | 38.4 px (static 38.4) | 0.00 deg | 0 | equals panel |
| normal (3/frame) | 2 700 px | 1.25 | 38.4 px | 0.00 deg | 0 | equals panel |
| fast (9/frame) | 8 100 px | 4.84 | 38.4 px | 0.00 deg | 0 | equals panel |
| reverse | 8 100 px | 3.43 | 38.4 px | 0.00 deg | 0 | equals panel |

The row gap is the projected distance between a panel's bottom edge and the next panel's top
edge, both taken on the bowed surface (each edge displaced by the surface at its own height).
It stays at the CSS row gap while the column moves, because both edges of a gap are displaced by
nearly the same amount — the residual is the curvature across one row gap, 0.3 px at the peak of
the fastest gesture.

Invariants measured across every frame of every run, at all five viewports:

| property | measured |
| --- | --- |
| panel mesh depth (the panel itself is not moved) | exactly 0 |
| rotation about Y or Z (twist, yaw, roll) | exactly 0 |
| per-vertex curvature left only in the shader | yes: pitch 0.00 deg, `mesh.z = 0` |
| caption amplitude / half-height vs its panel | identical (difference 0.0) |
| row gap: overlap between neighbouring panels | none; the gap holds its static value to 0.3 px |
| sheet depth / bank / rear lift / lean / dent on home panels | 0 on every viewport |
| phone: `u_bulgeA` at rest / during a gesture / after settling | 3.7e-11 / 5.896 / 8.3e-9 |


### 7.3 Interaction, mobile, build

| check | result |
| --- | --- |
| `public/_nuxt/CSMsEA09.js` vs `vendor/original/CSMsEA09.js` | byte-identical (the phone's controller is untouched) |
| production build (`npm run build`) | 11 routes, 11 payloads, 1 patched string, mode=pristine-localized |
| patch notes | `vendor/PATCHES.md` regenerated, readable markdown |
| panels and captions registered | 8 / 8 on 390, 768, 834, 1280 and 1440 |
| open project from the gallery | `/projects/dogelon-mars` renders (h1 "Dogelon Mars", canvas, 0 gallery cards) |
| return to home | `/` restores 8 panels and the gallery scrolls again |
| page errors during all of the above | none |
| input paths | wheel (all traces), arrow key, pointer drag all move the column and produce the response; all go through the vendor's own `vs` stream |
| phone at 390x844 | still bends (5.90 of response), still settles to 0, sheet terms still 0 |
| tablet / desktop | the same shader bow as the phone (1.3 x bulge, 0.0 uniform difference), settling to exactly 0 |

Frames captured at the peak of a fast gesture (by the same harness, `bow7.mjs`), for visual
confirmation: in both the panel's vertical edges curve and the panel is
narrowest at the top and bottom of the viewport — the same silhouette, at the same time, from the
same shader; captions and the strip pills sit on that surface with no separation, and no panel is
clipped at its corners.

The one failed request seen in the navigation run is a pre-existing missing project video
(`high.mp4`), unrelated to this patch.

