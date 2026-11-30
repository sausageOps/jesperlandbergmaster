# Gallery spacing refinement

The home track already has `gap-y-20`, defined by the site's existing CSS as `row-gap: 2rem`. The root `rem` is responsive: `font-size: clamp(5px, 20px, 10 * 100vw / var(--size))`, with `--size: 390` on mobile and `--size: 1500` from 650px. The desktop/tablet override of `45svh` was removed, allowing the same `gap-y-20` rule to apply at all widths. No mobile rule, renderer or controller was changed.

## Measurements

Chromium headless, software WebGL; viewport height 844px on mobile and 900px on desktop/tablet. Computed `row-gap` is shown below; the first (Nathan Riley → Casa Di Solare), middle (Book of Happiness → Dogelon Mars), and final (Discoveryland → Griflan) layout gaps agreed with that value within 1px of integer `offsetTop`/`offsetHeight` rounding. The larger previous desktop/tablet gap was 405px at this viewport height.

| Width | Before | After (`2rem`) |
|---:|---:|---:|
| 320 | 16.41px | 16.41px |
| 375 | 19.23px | 19.23px |
| 390 | 20px | 20px |
| 430 | 22.05px | 22.05px |
| 768 | 405px | 10.24px |
| 834 | 405px | 11.12px |
| 1024 | 405px | 13.65px |
| 1280 | 405px | 17.07px |
| 1440 | 405px | 19.2px |
| 1920 | 405px | 25.6px |

All eight measured card widths, heights and computed corner radii matched the pre-change measurements at every width; all mobile card layout offsets matched as well. The existing relative `rem` sizing means pixel gaps vary with viewport width; they intentionally follow the existing mobile spacing *rule*, rather than a fixed mobile pixel value.

## Interaction and visual checks

The rendered desktop gallery was inspected before and after wheel input at 1280px (`spacing-1280.png`, `spacing-1280-scrolled.png`), and tablet at 834px (`spacing-834.png`). A simulated 834px touch swipe moved the gallery; a wheel-scrolled project at 1280px opened and its close control returned home. The browser measurements reported no uncaught page exceptions or HTTP error responses. Tests used synthetic input rather than a physical tablet or trackpad.

Mobile `spacing-{320,375,390,430}.png` captures can be compared with `before/` and `after/` from the earlier migration. Their measured layout was unchanged; screenshot pixels are not identical because video and animations vary with capture time. The existing hydration warning and occasional cancelled video requests documented in `REPORT.md` remain pre-existing limitations.

`npm run build` and `git diff --check` passed.
