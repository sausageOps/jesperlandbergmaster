# Gallery axis migration: pre-change audit

## Viewport and rendering map

The resize service in `public/_nuxt/DZyj3ghP.js` sets `$resize.small` at `clientWidth <= 649`; Tailwind's `s:` styles in the route HTML apply from 650px. Both desktop and tablet therefore share the >=650px path, while mobile is <=649px. These are width breakpoints, not device-type checks.

The home page is a compiled Nuxt chunk, `public/_nuxt/mriNB3Nt.js` (rebuilt from `vendor/original/` by `scripts/build.mjs`). Its DOM cards are measured and mirrored by the WebGL folio `jB` in `DZyj3ghP.js`. `cardPose`, `applyPose`, `showHome`, `showTitles` and the shared-element `select`/flight machinery use the measured card rectangles. `cardPose` applies the perspective sheet on the non-small path. Casa Di Solare's 2048:1204 ratio is already fixed for all cards by `scripts/rebrand-bundle.mjs`, with matching server HTML normalization in `scripts/rebrand.mjs`.

## Navigation and shared code

The >=650 home track is a horizontal flex row. Its local `ie` carousel in `mriNB3Nt.js` tracks target/current horizontal offset, wraps cards, updates `_vrect` and `translate3d(x,0,0)`, and feeds `setVelocity` to the folio. The <=649 home path instead uses the shared column controller `at` (export `b`) in `CSMsEA09.js`, feeds `setScroll`, and uses vertical DOM measurements/transforms. The home chunk chooses which controller is enabled via `$resize.small`. Despite the request's description of mobile as horizontal, the actual mobile DOM controller is vertical; its output and interactions must remain the baseline, not be changed to match that description.

The entry scroll plugin in `DZyj3ghP.js` emits `vs` from wheel, vertical touch deltas and up/down/page keys; `CSMsEA09.js`'s `lt` mouse drag helper selects an x or y axis. Project selection routes through `folio.select` and Vue router; navigation and the renderer are shared with other pages. The horizontal carousel, the mobile column, and the scroll plugin all subscribe to shared events, but enabled guards determine which home controller reacts.

## Safest proposed boundary

Keep `DZyj3ghP.js`, `CSMsEA09.js`, shaders, mobile geometry and the <=649 conditional behavior byte-for-byte unchanged. A home-only >=650 layout and controller can consume the existing `vs` event's vertical deltas, supply vertical `_vrect` values to the existing WebGL bridge, and retain desktop `setVelocity` and card perspective. Its mouse drag must use the y axis on desktop/tablet, while touch remains handled by the existing scroll plugin. The SSR home markup and hydrated chunk need matching desktop-only layout; changes need to be reproduced by the build patch pipeline rather than only editing generated output. Selection and other routes should not be refactored.

Potential modification points: `scripts/rebrand-bundle.mjs` (home-only chunk patch), `scripts/build.mjs`/`scripts/rebrand.mjs` (matching responsive SSR layout, if necessary), generated `public/_nuxt/mriNB3Nt.js` and route HTML. Any patch must check exact matches and prove that the <=649 branch is unchanged; changing shared renderer/gesture/shader code is unsafe without full visual and interaction regression tests.
