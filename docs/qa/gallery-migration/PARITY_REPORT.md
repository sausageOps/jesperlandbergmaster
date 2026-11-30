# Desktop/tablet mobile-reference scroll parity

The pre-change investigation and controlled baseline are in [PARITY_AUDIT.md](PARITY_AUDIT.md). The prior desktop controller compressed pending input with `tanh` and parked cards at a different margin. It also sampled only the mobile deformation's centre depth, omitting its local surface orientation.

The desktop-only controller now accepts the same uncompressed input, uses the mobile navigation guard and quarter-viewport parking margin, and keeps the shared input and 0.1 × capped-frame-ratio easing. The existing mobile quadratic field supplies each rigid panel's centre depth and tangent angle; its title and strip pill follow that plane. The desktop shader's ribbon, lean and dent remain disabled. The fixed edge veil, floor and project handling are retained. Mobile's controller, shared renderer, shaders and gestures were not modified.

## Checks

- Direct +600px input, first two capped ratio-2 tick residuals: mobile ~480, ~384px; prior desktop ~420px on the first tick; updated desktop ~480, ~384px. This checks the response calculation, not device latency.
- `scripts/verify-gallery-parity.mjs` compared actual mobile `setScroll` output against desktop rigid depth and tangent for first (Nathan Riley), middle (Dogelon Mars), and last (Griflan) cards, at normalized centre Y -0.6, 0, +0.6 and residual -300, 0, +300, at widths 768, 834, 1024, 1280, 1440 and 1920. All 162 sampled poses matched within 1e-8 and had zero card dent and no sheet deformation. These are controlled pose probes, not full trajectory comparisons.
- Preview screenshots in `parity/` record initial, scrolling and reversed states at all six widths. Automated wheel/reversal checks reported no page errors and zero card deformation uniforms; motion timing and screenshot sampling were constrained by slow software WebGL, so these do not establish real-device smoothness or exhaustive stop/entry/exit parity.
- Casa hover retained zero dent/sheet/lean; project open and close worked, project veil reached zero, and simulated tablet touch moved the gallery. Resize 834 → 390 → 834 restored mobile dent 0.1 and desktop dent 0.
- At mobile widths 320, 375, 390 and 430, comparison against the immediately preceding home chunk matched measured card rectangles, corner radii, gap, veil constants and deformation uniforms for all eight cards. This is a measured regression check, not a pixel-identical video-frame claim.
- Production build, generated bundle syntax check and `git diff --check` passed.

## Constraint and remaining verification

The mobile shader bends every vertex with a quadratic function. A single rigid plane can match its centre and tangent but cannot reproduce its full curved silhouette, varying normals, or exact projected positions at every point. Thus the response is deliberately an approximation, not exact visual parity. Physical-device assessment of wheel and touch acceleration, reversal and settling remains advisable; software-rendered Chromium is not a reliable smoothness benchmark.
