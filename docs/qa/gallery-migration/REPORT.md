# Gallery vertical migration — verification

## Implementation

The home-only desktop/tablet carousel now uses vertical virtual rects, wrapping and smoothing at the existing 650px breakpoint. Mouse drag uses the vertical axis. The existing global wheel/touch/keyboard input, perspective renderer, project transitions and mobile column controller remain in their existing bundles. The home patch supplies a stationary floor anchor on desktop/tablet, because the shared floor assumes the first card's vertical position stays fixed; it also removes stale intro-bar clips after desktop cards register. Both adjustments are gated away from mobile. Panel width is derived from the existing 43.5svh / 55rem height and 2048:1204 aspect, with a viewport-width cap.

## Browser checks

Chromium headless with software WebGL, against the running Preview server, 900px viewport height for tablet/desktop and 844px for mobile, device scale factor 1:

- Baseline and after screenshots at 320, 375, 390, 430, 768, 834, 1024, 1280, 1440 and 1920 are in `before/` and `after/` respectively. Six additional `*-scrolled.png` files show small, trackpad-like wheel deltas at desktop/tablet widths.
- At each desktop/tablet width, eight small vertical wheel deltas moved the rendered cards upward; all eight card rects had the same width and height, and the visible card meshes had alpha 1 and no stale clip. There were no HTTP error responses or uncaught page exceptions in these runs.
- At 1280px, repeated wheel scrolling exposed Casa Di Solare, The Lookback, Book of Happiness, Dogelon Mars, Gil Huybrecht, Discoveryland, Griflan and Nathan Riley in the original cyclic order. `order-*.png` records sample frames. A Casa Di Solare card click opened its project; the close control returned home; the Full index link navigated to `/full`.
- At 834px, a simulated touch swipe (Chromium DevTools touch events) moved the gallery vertically; `834-touch.png` shows the rendered result. This is not a physical-device test.
- Mobile comparison used the original committed HTML/home chunk served via request interception against the modified app. At all four widths the initial card positions, dimensions and radii matched; at 320, 375 and 390 the measured positions also matched after the same wheel input. At 430, the after-scroll capture was taken at a different point in the animation, so the positions were not identical at that sampling instant. Visual comparison of the mobile screenshots shows the same layout; pixel identity is not established because the video and animations are time-dependent. The mobile column controller, shared scroll plugin and renderer files themselves are unchanged.
- Chromium logged `Hydration completed but contains mismatches.` on both the original baseline and modified app; this is a pre-existing console error, not a clean-console result. Occasional video `net::ERR_ABORTED` request events were observed as playback changed; no HTTP error responses were observed. No physical trackpad or tablet was available, so these input checks use synthesized browser events.
- `npm run build` passes. The build applies the patch to the pristine home chunk and regenerates the SSR home markup.
