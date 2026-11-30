# Desktop/tablet mobile-reference gallery polish

## Mobile reference audit

The mobile home track uses the existing `gap-y-20` flex column and the `at` controller in `CSMsEA09.js`. Wheel/touch events change its target offset; a frame-rate-aware 0.1 lerp moves its current offset, wraps cards, updates their vertical `translate3d` and `_vrect`, and parks cards outside the viewport margin. It feeds target-minus-current to `folio.setScroll`. There is no explicit per-card scroll-progress opacity or CSS scale animation in this home path.

The mobile edge fade is a single fixed WebGL viewport veil from `folio.mountEnv`: black, drawn over the cards, with `u_edge=0.26`, `u_max=1` and `g = max(smoothstep(1-edge,1,v), smoothstep(edge,0,v))²`. `syncTitles` exponentially approaches alpha 1 when mobile home titles exist; `hideHome` fades it out. It is not a card shadow or a DOM gradient.

The distinctive mobile scroll response is **non-rigid vertex deformation**: `setScroll` computes `tanh((target-current)/500)`, takes its signed square, and multiplies by `0.22 × frustum half-height`. The home card's `applyBulge` multiplies that by `1.3`; the `bulge` shader changes each vertex's depth using `1-clamp(worldY/halfHeight,-1,1)²`. Perspective projection makes apparent scale and position change as a result. Exact reproduction of that surface would violate the flat-card requirement.

## Desktop/tablet adaptation

The home-only desktop/tablet patch reuses the **same existing veil mesh, shader, constants, smoothing and exit lifecycle**; no mobile code or shader is changed. Existing desktop wheel/trackpad input, vertical controller, spacing, layout and `setVelocity` remain intact. The desktop controller additionally reports its existing target/current residual to the scoped home effect. The mobile depth equation is evaluated once at each card's centre and applied as a rigid whole-plane Z translation; the title and strip pill follow the same depth. This gives a signed scroll-responsive perspective movement while every vertex of a card remains coplanar. It is deliberately an approximation of mobile's bowed surface, not an identical deformation. It does not add scroll opacity or new per-card shadows. Original methods are restored on home unmount and the new path is gated at 650px.

## Verification

Chromium headless with software WebGL against the running Preview server, 900px viewport height, DPR 1. At 768, 834, 1024, 1280, 1440 and 1920px, screenshots were captured at initial, forward-scroll and reverse-input positions as `polish/{width}-{initial,scroll,reverse}.png`. The veil retained `u_edge=0.26`, `u_max=1`, and approached alpha 1; the floor retained alpha 0.9. Normal, faster and reverse wheel inputs were exercised. Sampled visible card uniforms for ribbon, lean, dent and vertex bulge remained zero; their title depths matched card depths. At 1280px a separate frame-sampling test observed both positive and negative residual/depth values after forward and reverse input. No uncaught page exceptions or HTTP error responses were reported in these checks.

At 1280px Casa Di Solare opened and closed successfully, and the project-page veil reached alpha 0. At 834px a simulated tablet swipe moved the gallery. `polish/1280-hover.png`, `polish/project-1280.png` and `polish/834-touch.png` record these checks. All input tests were synthesized; physical trackpad/tablet behaviour was not tested. Software rendering in this environment runs at a low frame rate, so absence of flicker or jitter on physical devices cannot be conclusively certified.

Mobile 320, 375, 390 and 430px was compared against the immediately pre-polish home chunk using request interception: the eight measured card rects, radii, dent/sheet/lean uniforms, row gap, and veil edge/max values matched at every width. Captures are `polish/mobile-{width}.png`; video frames and animation timing prevent a meaningful pixel-identical screenshot assertion. The original mobile runtime, gestures, layout, CSS and shaders were not edited. The pre-existing hydration mismatch warning and occasional cancelled video requests noted in `REPORT.md` remain.

`npm run build`, JavaScript syntax checking and `git diff --check` pass.
