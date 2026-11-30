# Desktop/tablet gallery: the mobile scrolling system, reused

Phase 4. The phone layout is the reference and is byte-for-byte unchanged. Everything
below is scoped to `min-width: 650px`, where the home gallery is a vertical column instead
of the original horizontal carousel.

This phase reverses the approach of phases 2 and 3. Those built a desktop-only controller
and a desktop-only scroll response; this one **runs the mobile column controller itself**
on the desktop track and derives the panel surface from the value the renderer already
computes for the phone.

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

* flat, straight, axis-aligned panels;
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

Both phases were "a desktop version of something like mobile" instead of "the mobile system".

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

## 5. What is unavoidably different: a flat panel cannot bow

The phone's only scroll-linked surface term is a parabola across the viewport (§1.3). It is a
**per-vertex** displacement: the panel's middle moves further than its edges. A flat panel
cannot do that without ceasing to be flat.

What the patch does instead is sample the same function once per panel: each panel takes the
plane through the mobile surface at **its own top and bottom edges**:

```
y0, y1 = panel centre -/+ half its height              (world space)
z0 = A * (1 - clamp(y0/H)^2)                            A = renderer's bulge * 1.3
z1 = A * (1 - clamp(y1/H)^2)                            H = renderer's bulgeH
pitch = atan((z1 - z0) / (y1 - y0))
panel.z += (z0 + z1) / 2
```

Consequences, measured (see §7):

* **At the panel's edges the plane is the mobile surface exactly** — the two numbers that
  define it are the mobile surface's own values there. Nothing is calibrated; the only input
  is `r.bulge`, `r.bulgeH` and the panel's own rect.
* **Between the edges it differs by the curvature of one panel height.** Measured at the
  observed peaks: 0.55 u in a slow gesture, 2.4 u in a normal one, and 3.2 u at the saturated
  bow a very fast gesture produces — always at most about 55 % of the bow's amplitude, and
  always *depth inside a single panel*. It changes neither the silhouette, the edges, the width,
  the height nor the spacing, only how much perspective scaling the panel has across its own
  face. It is zero for a panel whose edges are outside the frustum, which is most of the time
  for the panels entering and leaving the screen.
* **Panels therefore do not stay mutually coplanar while the column is moving.** Each one is
  flat, but its pitch is the surface's slope at its own position: 1.8-1.9° in a slow gesture,
  about 8° in a normal one and about 11° at the saturated peak of a very fast one, returning to
  exactly 0 as the column settles. This is the mobile surface sampled per panel — the smallest
  change that keeps the panels flat. It is not a per-card animation: there is no per-card
  state, no per-card timing, and two panels at the same height always get the same plane.

**The alternative, stated plainly.** If panels must also stay mutually coplanar at all times,
the bow has to be dropped entirely (the controller, rhythm and everything in §1.2 stay as they
are; only the three lines above are removed and every panel keeps `z = 0`, pitch `0`). That is
the flat-gallery look of phase 2 with the phone's real motion. It is a one-line switch, and it
is the only faithful option that removes the surface instead of replacing it.

**The alternative that is *not* taken.** Bending the panels in the shader (the phone's own
solution) would reproduce the surface exactly, but it is a per-vertex deformation: it breaks
the flat-panel requirement and warps the Siena geometry, so it is out of scope by definition.

---

## 6. Implementation

`scripts/gallery-vertical.mjs`:

* `patchHomeChunk` swaps the desktop controller instance for the mobile one (§4) and keeps the
  vertical drag axis.
* `flatHomeCards` (installed for the life of the home component) replaces three folio methods:
  * `cardPose` — drops the sheet term (already 0 for home cards on the phone), holds the hover
    dent at 0, and applies the sampled surface of §5 using `r.bulge` / `r.bulgeH`;
  * `syncTitles` — keeps the mobile veil exponential and welds each caption to its panel's
    plane, so a caption can never separate from the panel it belongs to;
  * `syncPill` — zeroes the sheet terms on the home strip pills and welds them the same way.
  All three are restored on unmount; the mobile branch calls the originals.
* The rest of the patch is unchanged from earlier phases: floor anchor, intro-clip cleanup,
  veiling, the Siena geometry CSS and the SSR markup.

`scripts/build.mjs` regenerates `public/` and the patch notes.

---

## 7. Verification

All numbers below are measured in the running production build (headless Chromium at device
scale 1, 127.0.0.1:3000) by observing the folio, the meshes and the DOM. Nothing is injected
into the page except a reference to the folio on `window`; two of the measurements additionally
wrap `cardPose` from the outside to read a pose as it is produced, and restore it afterwards.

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
| deviation from `0.22 * H * tanh^2(r / 500)` | 0.0007 u | same curve (checked through the chord, §7.2) | same curve (checked through the chord, §7.2) |

On the phone, where the remaining distance can be measured independently, every sample of the
settle lies on `0.22 * H * tanh^2(r / 500)` to within 0.0007 world units. Tablet and desktop
decay with exactly the same per-frame factor, and the surface those values drive is the chord
of that same curve — verified to 5e-5 in §7.2. Nothing about the timing, the easing or the
response was re-derived, and the eased position is reconstructed from the panels' own
`translate3d` values (exact, modulo one period).


### 7.2 The surface

Measured inside the pose call, so the numbers belong to the same frame as the transform:

| viewport | panel height | frustum half height | pose vs chord of the surface | plane slope vs chord slope | peak bow (mobile amplitude) | chord vs bow at mid-panel | peak panel pitch | peak panel z | `u_bulgeA` the phone's shader receives |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 390x844 (reference) | 36.49 u (743.6 px) | 20.71 u | — (no plane; the phone bends) | — | 5.92 u | — | 0.00 deg | 0.00 u | 5.923 |
| 834x1112 | 31.63 u (849.2 px) | 20.71 u | 4.1e-5 u | 2.6e-6 | 5.92 u | 3.45 u (58 %) | 10.35 deg | 2.89 u | 0 (gated off) |
| 1280x800 | 30.24 u (584.0 px) | 20.71 u | 4.7e-5 u | 3.1e-6 | 5.92 u | 3.15 u (53 %) | 11.08 deg | 2.96 u | 0 (gated off) |
| 1440x900 | 30.79 u (669.0 px) | 20.71 u | 4.4e-5 u | 2.8e-6 | 5.92 u | 3.27 u (55 %) | 10.88 deg | 2.96 u | 0 (gated off) |
| 768x1024 | 31.33 u (774.4 px) | 20.71 u | 4.1e-5 u | 2.2e-6 | 5.92 u | 3.39 u (57 %) | 10.67 deg | 2.95 u | 0 (gated off) |

The applied plane is the chord of the phone's surface to 5e-5 world units, i.e. to the last
digit of single precision. The peak bow in the table is the phone's own saturated amplitude:
the renderer's `bulge` reaches it only at a very fast gesture, and the phone's shader receives
the same 5.92 at that moment.

Per gesture on a 1280x800 desktop under the deterministic programme of §7.1 (peak of each
gesture):

| gesture | peak bow | chord vs bow at mid-panel | peak panel pitch | longest row gap seen |
| --- | --- | --- | --- | --- |
| slow (1 event/frame) | 0.16 u | 0.09 u | 0.28 deg | 39.2 px (static 38.4) |
| normal (3/frame) | 1.25 u | 0.67 u | 2.36 deg | 43.0 px |
| fast (9/frame) | 4.84 u | 2.58 u | 9.06 deg | 57.9 px |
| reverse | 3.43 u | 1.83 u | 6.47 deg | 51.6 px |

The gap column is the projected distance between a panel's bottom edge and the next panel's top
edge; the static gap is the CSS row gap, and it is restored exactly when the column settles.

Invariants measured across every frame of every run, at all five viewports:

| property | measured |
| --- | --- |
| rotation about Y or Z (twist, yaw, roll) | exactly 0 |
| world-space twist across a panel (top vs bottom edge z) | exactly 0 |
| projected top-edge slope | 0.000 px |
| panel shape change (perspective trapezoid from the pitch) | 0 % at rest, 0.35 % slow, 3.1 % normal, 12.3 % fast |
| caption weld: z error / orientation error | <= 5.1e-2 u / 0.00 deg |
| row gap: overlap between neighbouring panels | none in any frame; the projected gap only opens |
| sheet / lean / dent uniforms on home panels | 0 on every viewport |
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

The one failed request seen in the navigation run is a pre-existing missing project video
(`high.mp4`), unrelated to this patch.

