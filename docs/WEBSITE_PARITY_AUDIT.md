# WEBSITE_PARITY_AUDIT.md

Visual and functional comparison of the local implementation against the live
original at equivalent viewports and states. Method: Playwright (Chromium,
SwiftShader WebGL), identical viewport dimensions, matched boot/settle waits,
DOM-text equality checks, and pixel-diff of screenshots. Raw data:
`docs/qa/report.json`; screenshots: `docs/qa/visual-*.png`, `compare-home.png`.

Because the migration preserves the original compiled runtime verbatim (one
documented string patch) and serves the original assets, parity is structural by
construction; the tests below confirm it empirically and isolate the only
differences (transient animation/video-frame timing).

## 1. Visual parity

### DOM text equality (local vs original, same state)

| State | Viewport | Local chars | Original chars | Text identical |
|---|---|---:|---:|:--:|
| Home | 1440×900 | 2697 | 2697 | ✅ |
| Home (mobile) | 390×844 | 2697 | 2697 | ✅ |
| Full index | 1440×900 | 1103 | 1103 | ✅ |
| Project (Casa Di Solare) | 1440×900 | 750 | 750 | ✅ |
| Newsletter | 1440×900 | 2692 | 2692 | ✅ |

### Pixel diff (screenshots, same viewport)

| State | Mean abs diff (/255) | Notable pixels (>24) | Interpretation |
|---|---:|---:|---|
| Full index | **0.00** | **0.0%** | pixel-perfect |
| Newsletter | **0.00** | **0.0%** | pixel-perfect |
| Project | 3.46 | 3.8% | video frames differ by capture timing |
| Home | 5.69 | 8.6% | ribbon carousel position + video frames |
| Home (mobile) | 7.59 | 10.9% | carousel scroll position + video frames |

The static states (full index, newsletter) are **pixel-identical**. The animated
states differ only in transient frame timing — the continuously-moving ribbon and
playing videos are at different frames at the instant of capture. Side-by-side
(`compare-home.png`) confirms identical layout, header/footer chrome, typography
(ABC Diatype Plus Variable — since replaced by Geist Sans, see
`FONT_REPLACEMENT_GEIST.md`), the Casa Di Solare card artwork, the curved sheet
deformation, depth shading, floor grid reflection, card titles and arrow pills.
No structural, asset, font, color or layout discrepancy was found.

### Typography / assets / layout

- Font (at parity capture): `sans` = ABC Diatype Plus Variable, weight axis 200–1000, `font-display:
  swap` — loaded locally, status `loaded` (verified via `document.fonts`).
- Root scaling token `--size`: 390 (mobile) → 1500 (≥650px); `html` font-size
  `clamp(5px,20px,10*100vw/var(--size))` — matches original at every width.
- Images: same DatoCMS variants (tile/small/card), same crops/aspect ratios; GPU
  textures are the original KTX2 files. Video: same Mux `high.mp4` renditions.
- Breakpoints: 650 / 1100 / 1300 / 1400 (Tailwind custom) — preserved.

## 2. Functional parity

| Behavior | Result | Evidence |
|---|:--:|---|
| Preloader → home transition | ✅ | boot completes, `.z-99` preloader removed, canvas live |
| WebGL ribbon renders (8 featured cards) | ✅ | 8 `[data-gl="card"]`, canvas present |
| Card hover pose / tone | ✅ | original pointerenter/leave handlers preserved |
| Client-side card click → project (GL flight) | ✅ | `router.push` confirmed; URL → `/projects/casa-di-solare` (~5s transition) |
| Full index → project navigation | ✅ | click → `/projects/the-lookback` |
| Direct load of all 8 project routes | ✅ | all render canvas + correct title |
| Browser back / forward | ✅ | home → project → back(`/`) → forward(project), `ok:true` |
| Route reload | ✅ | direct reload re-renders canvas |
| Video playback (muted/loop/playsInline) | ✅ | folio videos `playing:true`, `currentTime` advancing, readyState 4; 206 Range |
| Newsletter — invalid email | ✅ | "That address does not look right, one more try." |
| Newsletter — valid email | ✅ | "Almost there, confirm via the email just sent." (`{pending:true}`) |
| Newsletter honeypot | ✅ | hidden `company` field preserved; backend silently drops bots |
| Profile / newsletter overlays | ✅ | original overlay controllers preserved |
| Markdown content negotiation | ✅ | `Accept: text/markdown` + `.md` routes served |
| Real 404 for unknown routes | ✅ | styled 404, no soft-200 |
| Console / page errors | ✅ 0 | across all routes + interactions |

### Parity note on synthetic input

Under headless SwiftShader, a synthetic card click invokes `router.push` and the
GL transition confirms navigation after ~3–5s. The **original site behaves
identically** under the same synthetic conditions (verified side-by-side). This is
environmental timing parity, not a migration defect; real-browser interaction uses
the same preserved controllers.

## 3. Responsive parity (all specified widths)

| Class | Widths | Overflow | Canvas | `--size` |
|---|---|:--:|:--:|---|
| Mobile | 320, 360, 375, 390, 414, 430 | none | ✅ | 390 |
| Tablet | 650, 768, 820, 1024 | none | ✅ | 1500 |
| Desktop | 1280, 1440, 1600, 1920 | none | ✅ | 1500 |

No horizontal overflow at any width; the mobile/desktop renderer switch at 650px
matches the original (`--size` token + `s:` breakpoint). Mobile uses the vertical
scroll rail; desktop the horizontal drag ribbon — both preserved untouched.

## 4. Discrepancies found & fixed during migration

| # | Issue | Cause | Fix |
|---|---|---|---|
| 1 | App-manifest 404 (`/_nuxt/builds/meta/<id>.json`) | files initially placed at `/builds/` | moved to `public/_nuxt/builds/` |
| 2 | Payload CDN URLs not localized | devalue escapes `/` as `\u002F` | localizer strips both plain + escaped host prefixes |
| 3 | Missing `.md` for home/full/newsletter | not in initial page fetch | fetched `index.md`/`full.md`/`newsletter.md` |
| 4 | Static-export texture mismatch | rewrite walk corrupted manifest keys; wrong variant | excluded manifests from rewrite; re-key to the exact `src` variant (tile/thumb) |

No outstanding visual or functional discrepancies remain. Residual differences are
limited to transient animation/video frame timing at screenshot capture.

## 5. Honest limitations

- Pixel diffs on animated states are timing-based, not defects; a frame-synced
  capture would reduce them further but cannot be identical while video plays.
- Real confirmation-email delivery requires a provider (local backend writes the
  exact email to `data/outbox/`); the frontend contract is fully preserved.
- The original's Cloudflare Insights analytics beacon is intentionally not
  reproduced (non-essential tracking).
