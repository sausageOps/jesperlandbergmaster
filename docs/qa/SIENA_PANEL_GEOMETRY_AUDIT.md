# Siena panel geometry audit — local Preview on port 3001

## Scope and reliability

Read-only inspection of the local cloned Siena project, **not** a claim about the live external site. The target is the home film gallery: nine `[data-roll="item"]` elements, each containing `.home-roll-c > .roll-img-w.home > img[data-roll="img"]`. Also investigated the separate `/work` gallery. Chromium headless, DPR 1, 16px root font, desktop user agent for the 21-width sweep; extra iPhone/iPad user-agent and touch samples are identified separately. CSS-pixel DOM measurements come from `getBoundingClientRect()` and computed styles, not screenshots. No source files or servers were changed for this audit.

The local clone is incomplete: `public/assets/media/` does not exist, including the intro videos, and the browser sometimes reports “The element has no supported sources.” The entry button was used to reach the gallery; because animations continued in software WebGL, the captured vertical position need not be settled. The 480–767px rotation overlay hides the gallery and prevents normal interaction; a forced click was used only to inspect underlying layout. Its screenshots intentionally show the actual overlay, not a fabricated unobstructed gallery. The 1100 and 2560 screenshots were retaken after allowing more time; the table remains the original DOM sample and does not claim frame-identical positions. Screenshots are in [siena-panel-audit](siena-panel-audit/), with raw data, individual card boxes, computed properties, and additional probes in [measurements.json](siena-panel-audit/measurements.json).

## Home gallery — measured table

Width × height is the DOM image/`.roll-img-w.home` box and WebGL's source scaling box, **not** a measurement of its masked pixels. Ratio is width/height. W% / H% are relative to the viewport; left/right margins are in px, with the equal horizontal margin expressed as % of viewport width. Top/bottom are signed distances in px (with % of viewport height) from the viewport edges for the nearest-centred DOM box at the sampling moment (negative means clipped/offscreen); they are motion-dependent, not fixed CSS margins. DOM gap is the distance to the next item at that moment, in px and % of viewport height; during motion subpixel sampling can vary. Radius of every measured DOM box is 0px; the visible silhouette uses a texture mask, explained below.

| Viewport W × H | Panel W × H px | W/H | W% / H% | Left / right px (each %) | Sample top / bottom px (%) | DOM gap px (%) | Rotate overlay |
|---|---:|---:|---:|---:|---:|---:|:---:|
| 320 × 640 | 288.00 × 560.00 | 0.51 | 90.00 / 87.50 | 16.00 / 16.00 (5.00%) | -175.44 / 255.44 (-27.41% / 39.91%) | 16.00 (2.50%) | No |
| 360 × 800 | 328.00 × 704.00 | 0.47 | 91.11 / 88.00 | 16.00 / 16.00 (4.44%) | 43.26 / 52.74 (5.41% / 6.59%) | 16.00 (2.00%) | No |
| 375 × 812 | 343.00 × 714.80 | 0.48 | 91.47 / 88.03 | 16.00 / 16.00 (4.27%) | 21.90 / 75.30 (2.70% / 9.27%) | 16.00 (1.97%) | No |
| 390 × 844 | 358.00 × 743.59 | 0.48 | 91.79 / 88.10 | 16.00 / 16.00 (4.10%) | 79.96 / 20.45 (9.47% / 2.42%) | 16.00 (1.90%) | No |
| 414 × 896 | 382.00 × 790.39 | 0.48 | 92.27 / 88.21 | 16.00 / 16.00 (3.86%) | 270.70 / -165.09 (30.21% / -18.43%) | 16.00 (1.79%) | No |
| 430 × 932 | 398.00 × 822.80 | 0.48 | 92.56 / 88.28 | 16.00 / 16.00 (3.72%) | -349.99 / 459.19 (-37.55% / 49.27%) | 16.00 (1.72%) | No |
| 480 × 900 | 432.00 × 669.00 | 0.65 | 90.00 / 74.33 | 24.00 / 24.00 (5.00%) | 139.93 / 91.07 (15.55% / 10.12%) | 96.00 (10.67%) | Yes |
| 600 × 960 | 552.00 × 720.00 | 0.77 | 92.00 / 75.00 | 24.00 / 24.00 (4.00%) | 120.00 / 120.00 (12.50% / 12.50%) | 96.00 (10.00%) | Yes |
| 650 × 1000 | 602.00 × 754.00 | 0.80 | 92.62 / 75.40 | 24.00 / 24.00 (3.69%) | 58.58 / 187.42 (5.86% / 18.74%) | 96.00 (9.60%) | Yes |
| 768 × 1024 | 646.41 × 774.39 | 0.83 | 84.17 / 75.62 | 60.80 / 60.80 (7.92%) | -20.41 / 270.02 (-1.99% / 26.37%) | 96.00 (9.37%) | No |
| 820 × 1180 | 698.41 × 907.00 | 0.77 | 85.17 / 76.86 | 60.80 / 60.80 (7.41%) | -223.36 / 496.36 (-18.93% / 42.06%) | 96.00 (8.14%) | No |
| 834 × 1194 | 712.41 × 918.89 | 0.78 | 85.42 / 76.96 | 60.80 / 60.80 (7.29%) | 401.47 / -126.36 (33.62% / -10.58%) | 96.00 (8.04%) | No |
| 900 × 1200 | 778.41 × 924.00 | 0.84 | 86.49 / 77.00 | 60.80 / 60.80 (6.76%) | -32.48 / 308.48 (-2.71% / 25.71%) | 96.00 (8.00%) | No |
| 1024 × 1366 | 902.41 × 1065.09 | 0.85 | 88.13 / 77.97 | 60.80 / 60.80 (5.94%) | -63.95 / 364.86 (-4.68% / 26.71%) | 96.00 (7.03%) | No |
| 1100 × 800 | 978.41 × 584.00 | 1.68 | 88.95 / 73.00 | 60.80 / 60.80 (5.53%) | 108.00 / 108.00 (13.50% / 13.50%) | 96.00 (12.00%) | No |
| 1280 × 800 | 1158.41 × 584.00 | 1.98 | 90.50 / 73.00 | 60.80 / 60.80 (4.75%) | 385.17 / -169.17 (48.15% / -21.15%) | 96.00 (12.00%) | No |
| 1366 × 768 | 1244.41 × 556.80 | 2.23 | 91.10 / 72.50 | 60.80 / 60.80 (4.45%) | 160.83 / 50.37 (20.94% / 6.56%) | 97.83 (12.74%) | No |
| 1440 × 900 | 1318.41 × 669.00 | 1.97 | 91.56 / 74.33 | 60.80 / 60.80 (4.22%) | 213.42 / 17.58 (23.71% / 1.95%) | 96.00 (10.67%) | No |
| 1600 × 900 | 1478.41 × 669.00 | 2.21 | 92.40 / 74.33 | 60.80 / 60.80 (3.80%) | 438.03 / -207.03 (48.67% / -23.00%) | 96.00 (10.67%) | No |
| 1920 × 1080 | 1798.41 × 822.00 | 2.19 | 93.67 / 76.11 | 60.80 / 60.80 (3.17%) | 129.00 / 129.00 (11.94% / 11.94%) | 96.00 (8.89%) | No |
| 2560 × 1440 | 1798.41 × 1128.00 | 1.59 | 70.25 / 78.33 | 380.80 / 380.80 (14.87%) | 156.00 / 156.00 (10.83% / 10.83%) | 96.00 (6.67%) | No |

The rounded zero-motion position is horizontally and vertically centred: theoretical top and bottom are ((H-h)/2), though the gallery continuously translates and wraps items. Negative values in the table are expected snapshots during intro motion, not negative padding. At rest the DOM's vertical gap is 16px at <=479px and 96px at >=480px; the measured 97.83px at 1366 is a moving-frame timing artifact from independently sampled rects. The visual WebGL inter-panel distance is a different source-derived quantity, below.

## Actual responsive rules and geometry

Source of CSS: `public/assets/site/css/siena-work-space.webflow.5a4c7c0c2.min.css`, with variable overrides in `public/site/styles/main.css`. Universal `box-sizing:border-box` applies. In the tested browser `1rem=16px` and `1em` on Work items inherits body font size (20px desktop, 16px at <=767px).

- Track: `.home-roll-w { max-width:1920px; margin-left:auto; margin-right:auto }`; collection is 100% viewport height. At 2560px the container is 1920px, so each outer margin is 320px plus the 60.8px inner padding.
- **0–479px:** `.home-roll-c { height:90svh; padding:.5rem 1rem }`. Thus in this browser box (w=min(W,1920)-32), (h=.9H-16), horizontal margin 16px, and DOM edge-to-edge gap 16px. (H) here is the small viewport height; mobile browser chrome may make (svh) differ from (vh).
- **480–767px:** `.home-roll-c { height:85vh; padding:3rem 1.5rem }`; (w=W-48), (h=.85H-96), margin 24px and DOM gap 96px. In the inspected clone, `.div-block-44` is a full-screen rotation notice for **all** widths 480–767, irrespective of orientation. There is no tablet-only width rule for home beyond these actual boundaries.
- **768px and up:** (w=min(W,1920)-121.6), (h=.85H-96), horizontal margin ((W-min(W,1920))/2+60.8), DOM gap 96px. No explicit home panel max-height or max-width beyond the 1920px track. Height and width are independently viewport-derived: **no fixed panel aspect ratio**.
- The exact CSS boundaries are `max-width:479px` and `max-width:767px`; 479, 480, 767 and 768 were sampled. The 1920px container cap is an additional geometric threshold. 991px and 1024px rules found in the source are Work-specific, not home sizing breakpoints. Unit conversions and layout fractional rounding account for small differences in measured values.

### Controlled dimension and orientation comparisons

| Viewport | Home box px | Notes |
|---|---:|---|
| 390 × 700 | 358 × 614 | width held, shorter height |
| 390 × 844 | 358 × 743.59 | portrait |
| 390 × 1000 | 358 × 884 | width held, taller height |
| 834 × 600 | 712.41 × 414 | landscape-like |
| 834 × 900 | 712.41 × 669 | same width |
| 834 × 1194 | 712.41 × 918.89 | portrait |
| 1280 × 600 | 1158.41 × 414 | same width, short |
| 1280 × 1080 | 1158.41 × 822 | same width, tall |
| 768 × 600 | 646.41 × 414 | width comparison at same height |
| 480 × 360 | 432 × 210 | rotation overlay shown |
| 844 × 390 | 722.41 × 235.5 | iPhone user-agent + touch landscape |
| 1024 × 768 | 902.41 × 556.80 | iPad user-agent + touch landscape |

Touch/UA samples also gave 358 × 743.59 at 390 × 844. These are browser emulations, not physical devices; Siena's `isMobile` detection is user-agent-based and affects interaction, not the CSS breakpoint definitions above.

## DOM versus WebGL and visible corners

In `public/site/app.js`, `Sa.createHome()` creates one `go` image plane per home item. `ur`/`ds` read each image's `getBoundingClientRect()`, converting CSS pixels into camera world units; `go.resize()` sets `u_scale` and `u_resolution` from that box. `zi` uses a unit plane by default. The source image element is assigned opacity 0 and the canvas draws the media; CSS `object-fit:cover` has an equivalent cover-UV calculation `imageuv` in vertex shader `Mf`, which also shifts image UV with parallax. The plane vertex positions are scaled, while the fragment shader `Ff` applies a mask from `public/assets/site/6787be25e793fecfdd4a360b_all-masks.webp` using `vec2(v_uv_base.x * 0.7167957095, v_uv_base.y)` and multiplies alpha by the mask. DOM `border-radius` is **0px**: the visible corners are a scaled bitmap mask, not a CSS circular radius. An exact CSS-pixel corner radius is therefore not obtainable as a single constant from the DOM; mask shape, viewport-dependent scaling, filtering, and effects affect the rendered edge. No estimated radius is presented.

`Kn.vp.updateDimensions()` reads the first item's integer `clientHeight` and wrapper `clientHeight`, defines (M=(wrapperHeight-itemHeight)/2), and centres/wraps DOM items in `updatePositions()` at item-height increments. By contrast, `go.render()` computes its plane centre step from (image.clientHeight + M/2) in pixel-equivalent world units. Thus the **source-derived**, nominal unmasked WebGL plane gap at equal settled scale is (M/2=(wrapper.clientHeight-item.clientHeight)/4), not the DOM gap. Examples: 1280×800: 30px vs 96px DOM; 390×844: 21px vs 16px DOM, with integer rounding. These are calculations from source and recorded client dimensions, not direct pixel-edge measurements; masks, easing, post-processing and occlusion can change the visible gap. Plane world transforms and actual masked-pixel boundaries were not independently instrumented, so exact visible WebGL edge spacing and radius remain unverified.

## Other gallery: Work is different

`/work` uses `.work-roll-w > .work-roll-item` and `.roll-img-w.work`, horizontal rather than the home vertical roll. Base item CSS: `width:33vw; min-width:17em; max-width:26rem; aspect-ratio:1/1.635`; `.work-roll-w` max-height is 63vh. At <=991px item width is 40vw; at <=767px 80vw; at <=479px min-width is auto and the gallery is 72svh high, track max-height 100%, and clipped. At width >=1024px **and height <=750px**, `main.css` overrides item width to 18vw important, min-width auto, max-width 100%. `.roll-img-w.work` is 90% high with -5% top margin and .7rem horizontal padding; image size and parent flex constraints matter, so the item aspect ratio does not always remain the final measured box ratio when track max-height constrains it.

Representative measured first Work **item / image** boxes in px (raw data includes offsets and styles): 390×844: 312×510.11 / 289.63×459.09; 768×1024: 340×555.89 / 317.63×500.30; 1280×900: 416×567 / 393.63×510.30; 1280×700: 230.39×376.69 / 208.02×339.02; 2560×1440: 416×680.16 / 393.63×612.14. Do not apply the home formulas to Work.

**Important limitation:** direct `/work` loads in this clone throw `Cannot read properties of null (reading 'textContent')` in `Sa.createWork()` while reading a `[data-frames="lightbox"] script`. The screenshot was black and the DOM images were opacity zero; consequently these are underlying DOM layout measurements, not verified visible rendered Work panels. We did not repair the reference project or claim complete visual parity for this section.

## Recommended geometry specification for future Voyagerscape work

For a faithful **home gallery layout**, use the piecewise container, padding, and viewport-height rules above rather than a fixed image ratio; apply the 1920px track cap. Keep the 479/767 boundaries distinct from Voyagerscape's existing breakpoint unless a future task explicitly authorizes changing it. Center each panel in its slot and use the desired DOM or rendered-plane spacing deliberately: they are **not interchangeable** in Siena. To reproduce the actual rendered silhouette exactly, characterize the mask in the target renderer and verify true visible bounds and gap on a healthy reference runtime; a CSS border radius inferred from these samples would be a guess. Treat the 480–767 rotation overlay as an observed Siena exception, not an automatic recommendation to copy it. Do not apply these formulas to Work, project details, or other content sections without separate validation.
