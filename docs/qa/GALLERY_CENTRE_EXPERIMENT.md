# Desktop gallery: keeping the focused panel centred (experiment)

Status: **historical record — REVERTED.** The experiment and both variants were
removed from the code (see "Reverted" at the end); the gallery runs the
continuous ribbon exactly as before. Nothing below is active, and the URL
parameters no longer exist. The document is kept for the measurements and for
the reasoning about why exact centring and a continuous ribbon are incompatible.

When it was live, two variants were installed behind URL parameters and nothing
else in the site changed. The measurements below are what the experiment did and
what it cost.

```
/?gallery=centre-hard     exact centring          (removed with the revert)
/?gallery=centre-soft     centring with a continuous falloff   (removed)
```

Both applied on viewports at or above the existing 650 px controller switch; the
phone branch (`g.small`) was never touched.

---

## 1. What the ribbon does today

Measured on the shipped build, 1280x800, panel height 584 px, row gap 38.4 px,
pitch 622.4 px, viewport 800 px:

| | value |
| --- | --- |
| panel centre in world space = viewport centre | `y = 0` |
| distance of the nearest panel's centre from the viewport centre, at rest on load | 0 px |
| the same, while scrolling (slow / normal / fast / reverse) | median 108 / 108 / 217 / 110 px, max 310 px |
| the same, after a gesture settles | whatever the momentum ends on (67.5 px in the sampled run) |

So the column already passes through exact centring — once per panel pitch, as
each panel crosses the middle — but nothing holds it there: between those
instants the nearest panel is up to half a pitch (311 px) away, and a gesture
stops wherever the eased value happens to land.

## 2. What the experiment changes

Only where the folio poses from. The column still writes each panel's
`translate3d` from its own eased scroll value, and the folio still poses every
panel, caption and pill from that panel's cached `_vrect`. The experiment adds
one global offset in CSS pixels, computed once per frame from the panels' own
rects, and applies it by offsetting the rect for the duration of each pose:

```js
__gvCentreState.shift = err of the nearest panel, x1 (hard) or x falloff (soft)
cardPose / syncTitles / syncPill   ->   el._vrect.top - shift, bottom - shift
```

Unchanged: the controller (`CSMsEA09.js` is byte-identical), `setScroll`,
momentum, easing, wrapping, parking, the velocity callback, the per-vertex bow
(`u_bulgeA = 1.3 x bulge` still reaches the shader from the renderer), panel
sizes, spacing, captions, pills, the sheet/lean/dent zeros, navigation and the
project pages. The shift is one value per frame read by every pose in that
frame, so panels, captions and pills can never separate
(measured caption-to-panel offset spread: **0 px** in every mode and gesture).

The offset is computed exactly once per frame, from the frame's own rects,
immediately after the column writes (a `MutationObserver` on style attributes is
delivered as a microtask at the end of that task). When the column stops
writing, the offset stops changing.

## 3. Variant A — `centre-hard`: exact centring

The nearest panel is pinned to the viewport centre for the whole interaction.

| gesture | rendered distance from the centre | ribbon's step per frame |
| --- | --- | --- |
| slow (1 wheel/frame) | **0 px** (median and max) | 622.4 px |
| normal (3/frame) | **0 px** | 622.4 px |
| fast (9/frame) | **0 px** | 622.4 px |
| reverse | **0 px** | 622.4 px |
| baseline (no parameter) | 108-270 px median, 310 px max | 15-53 px median |

It works exactly as asked, and it is visible in a captured frame: the focused
panel sits with its centre line on the viewport centre while the bow is at full
amplitude, caption attached, no clipping, no overlap between panels.

**The cost is the motion itself.** Because the panel is pinned, the drawn
position cannot advance while the panel is centred: within one pitch of scroll
the ribbon does not move at all, and when the phase crosses into the next panel
the whole ribbon jumps by exactly one pitch. The measured step is therefore
622.4 px on *every* frame that moves at all — median and maximum both equal the
pitch — where the baseline moves 15-53 px per frame. The jump is the panel
height plus the row gap in a single frame: a full panel of travel, at 60 Hz.

At the fastest gesture the scroll advances two to three panels per frame, so the
drawn ribbon jumps 622 px two or three times in the same frame. That is not a
fast scroll any more; it is a strobe. The bow does not help: it is driven by the
eased scroll value, which is untouched, so the panels keep curving as if they
were travelling while the picture they are in is stationary, then snap.

Nothing else breaks: no overlap (`0` overlapping frames in every gesture), the
row gap never inverts, all eight panels take their turn as the centred one
(including the first and the last), the wrap is unaffected, and there are no page
errors.

## 4. Variant B — `centre-soft`: centring with a continuous falloff

The same pull, multiplied by `1 - (err / 0.42 * pitch)^2`, so the correction is
full at the centre and fades to nothing before the panel is a half pitch away.
The drawn position stays a continuous, monotone function of the scroll: no jump,
no stall, the react-to-input picture of the baseline is preserved.

| gesture | rendered distance from the centre | step per frame (median / max) |
| --- | --- | --- |
| slow | **0.4 px** median, 310 px max | 11.9 / 48.5 px |
| normal | 262 px median, 303 px max | 17.1 / 104 px |
| fast | 186 px median, 304 px max | 7 / 195 px |
| reverse | 69 px median, 304 px max | 4.7 / 184 px |
| baseline | 108-270 px median | 15-53 px median |

It holds the panel centred while the scroll is slow, and stops mattering as soon
as it is not: a fast gesture moves the phase further than the capture band in a
single frame, so the correction is off for most frames. That is the price of
continuity, and it is the honest shape of the trade-off.

## 5. Why the two requirements cannot both be met

The request is that one panel's centre stay on the viewport centre throughout
the interaction. That fixes the drawn offset to one of a discrete set of values
— the centres of the panels — while the scroll value that produces it is
continuous. A function that is constant in the interior of each interval and
changes value between intervals is a **staircase**, and its steps are exactly one
pitch, in one frame. There is no third option: either the ribbon translates
continuously and the panel drifts through the centre (today, and `centre-soft`
at speed), or the panel stays centred and the ribbon advances one panel per jump
(`centre-hard`, measured at 622.4 px per moving frame).

The only ways to keep a continuous movement *and* have a panel genuinely centred
at every instant change something the brief protects:

* make a panel as tall as the viewport, so every position is a centred position
  (changes panel dimensions, forbidden);
* page through the gallery — one panel per gesture, with the continuous ribbon
  replaced by a transition (a different interaction);
* keep the ribbon and accept that it is centred only when it passes the middle
  (the current build, i.e. no change).

`centre-soft` is the closest continuous approximation, and it is offered as the
experiment's second switch.

## 6. How it is implemented and how to undo it

`scripts/gallery-vertical.mjs`:

* a module-level block (`centreExperiment`, prepended to the home chunk): mode
  parsing from the URL, pitch measurement, and the per-frame offset;
* the desktop column instance is wrapped once, `se({inner:__gvCentre(p),...})`,
  so the observer is only created for the home route on a wide viewport;
* `flatHomeCards` gains `shiftedRect` / `poseShifted` and offsets the rect inside
  the existing `cardPose`, `syncTitles` and `syncPill` wrappers.

With no `gallery=centre-*` parameter `__gvCentreMode` is `null`, `__gvCentre`
returns immediately, the offset stays `0`, `shiftedRect` returns `null` and every
wrapper calls the original exactly as before. Nothing is enabled by this commit.

Regression on the default path after the change: travel and settle per gesture
identical to the shipped build (900 / 2 700 / 8 100 px, settle 45 / 36 / 41 / 43
frames), 8 panels and 8 captions on 390 / 768 / 834 / 1280 / 1440, project
navigation unchanged, `public/_nuxt/CSMsEA09.js` byte-identical to
`vendor/original/CSMsEA09.js`, `public/_nuxt/DZyj3ghP.js` untouched.

## 7. Recommendation

Do not enable either variant as the default. `centre-hard` satisfies the literal
request and destroys the continuous ribbon, which the same brief asks to
preserve; `centre-soft` preserves the ribbon and only centres at low speed. If
the intended feel is "the gallery always lands on a panel", the honest
implementation is a **settle-time snap** — leave the ribbon exactly as it is
while the gesture is alive, and let the last panel in view ease to the centre
once the momentum dies. That keeps every frame of the motion continuous, costs
nothing at speed, and produces the centred picture at rest; it is not
implemented here because it is a different interaction from the one specified,
and it is the option I would pick if the goal is the resting composition rather
than centring during the gesture.

---

## Reverted

The experiment was removed in full. `scripts/gallery-vertical.mjs` and
`scripts/build.mjs` were restored to their state before it (commit `096d0da`),
which removed the module-level centring block, the MutationObserver, the
`centre-hard` / `centre-soft` parsing and offset, the `__gvCentre(p)` wrap of
the desktop column instance, and the `shiftedRect` / `poseShifted` rect offsets
inside `cardPose`, `syncTitles` and `syncPill`. `public/_nuxt/mriNB3Nt.js` and
`vendor/PATCHES.md` were regenerated from that source and are byte-identical to
`096d0da`. `CSMsEA09.js` and `DZyj3ghP.js` were never modified by it.

With the block gone, the folio poses from the controller's own cached `_vrect`
again, unwrapped and unshifted, so the drawn position is the continuous wrap of
the shared controller with nothing added to it.
