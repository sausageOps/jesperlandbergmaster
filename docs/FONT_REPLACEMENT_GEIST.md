# Font replacement: ABC Diatype Plus Variable → Geist Sans

Status: **complete, awaiting review.** Nothing else on the site was touched — no
layout, size, spacing, weight, colour, animation or component change.

Before: every glyph on the site was **ABC Diatype Plus Variable** (Dinamo GmbH,
commercial, weight axis 200–1000), served as one local woff2 and drawn two ways —
DOM text through `@font-face`, and the WebGL type through curve atlases baked from
the same outlines.

After: every glyph is **Geist Sans** (Geist Project Authors / Vercel, OFL-1.1,
weight axis 100–900), served as one local woff2, with atlases rebaked from Geist.
No ABC Diatype file, reference, request or derived artifact remains anywhere in
the tree.

---

## 1. The two render paths (why atlases had to be rebaked)

The site renders type twice, and both had to change:

| Path | What draws it | What it reads |
|---|---|---|
| DOM text | ordinary CSS text, measured only (it is painted transparent) | the woff2 via `@font-face` |
| WebGL type | the preserved runtime's curve renderer (`qn` in `_nuxt/DZyj3ghP.js`) | `glyphs/sans-{400,500}.{json,bin}` |

The atlases were **outlines of the licensed font** — `docs/SOURCE_PROVENANCE_AND_LICENSES.md`
already recorded them as inheriting Diatype's restrictions. Removing only the
woff2 would have left the licensed letterforms on screen, so both were replaced.

## 2. Files removed

| File | Notes |
|---|---|
| `public/_nuxt/ABCDiatypePlusVariable.DURmIfav.woff2` | 115,148 B, the served licensed font |
| `vendor/original/ABCDiatypePlusVariable.DURmIfav.woff2` | 115,148 B, the build-input copy |

Both directories are now free of any `.woff2` other than the Geist file.

## 3. Files added

| File | Bytes | What |
|---|---|---|
| `public/_nuxt/GeistVariable.woff2` | 69,488 | Geist Sans variable (wght 100–900), the file served to browsers |
| `vendor/original/GeistVariable.woff2` | 69,488 | same file as the build input (mirrors how the old font was stored) |
| `public/fonts/Geist/OFL.txt` | 4,368 | SIL Open Font License 1.1 + copyright line, as the OFL requires when redistributing |
| `scripts/build-glyph-atlas.py` | — | reproducible offline baker for the atlases (format documented in the file) |

Source: the official **`geist`** npm package (`dist/fonts/geist-sans/Geist-Variable.woff2`,
licence `SIL OPEN FONT LICENSE`, © 2023 Vercel, in collaboration with
basement.studio). The Atlassian/OFL-licensed Fontsource build (`@fontsource-variable/geist`,
OFL-1.1) was checked as an alternative and carries the identical face.

## 4. Files changed

**Face and family — 12 HTML sources + the prebuilt copies (24 files).**
`vendor/original/pages/*.html` (11) and `vendor/original/404.html` are the build
inputs; `public/**/index.html` (11) and `public/404.html` are the served output.
Each got exactly two CSS edits:

```diff
-@font-face{font-display:swap;font-family:sans;font-style:normal;font-weight:200 1000;
-           src:url(/_nuxt/ABCDiatypePlusVariable.DURmIfav.woff2) format("woff2-variations")}
+@font-face{font-display:swap;font-family:"Geist Variable";font-style:normal;font-weight:100 900;
+           src:url(/_nuxt/GeistVariable.woff2) format("woff2-variations")}

-body{ ... font-family:sans,sans-serif ... }
+body{ ... font-family:"Geist Variable",ui-sans-serif,system-ui,sans-serif ... }

-.label{font-family:sans}
+.label{font-family:"Geist Variable"}
```

The family is deliberately renamed (rather than keeping the alias `sans`) so that
no code path can silently resolve to the removed face; nothing in the bundle,
the payloads or the markup depends on the old name (audited — the runtime only
ever reads *computed* `fontFamily`/`fontWeight`/`fontSize`, never a literal).

**Glyph atlases — 4 files rebaked.**
`public/glyphs/sans-400.json`, `sans-400.bin`, `sans-500.json`, `sans-500.bin`.
Same 1024×25 float texture, same per-glyph schema, same 235 codepoints, same
face ids (`sans-400`, `sans-500`) so `Yf` in the bundle needs no change. Only the
glyph data differs. Sample: `sans-400` now has 3,183 curves over 235 glyphs,
`ascent` 1.005 / `descent` 0.295 (Geist's hhea metrics, in em — the shader uses
these to place the baseline; the old face was 0.968 / 0.268).

**`scripts/build.mjs`** — two additions so a build is reproducible and does not
regress the change:

- `vendor/original/404.html` is now copied through `localizeUrls()` to `public/404.html`
  (previously a build wrote the 11 routes but never 404.html, so the served 404 was
  the only page still holding the old font URL);
- `vendor/original/GeistVariable.woff2` is copied to `public/_nuxt/GeistVariable.woff2`
  (the woff2 was never part of the build, so `npm run build` could not otherwise
  reproduce it). No behavioural change to the transforms.

**`README.md` + 9 docs** — updated so the audit trail is true rather than historic:
`BUILD_ENVIRONMENT_RECOVERY`, `COMPLETE_MIGRATION_AUDIT`, `CONTENT_AND_MEDIA_PIPELINE`,
`EDITABLE_SOURCE_RECOVERY`, `EXTERNAL_DEPENDENCY_AUDIT`, `LOCAL_ASSET_INVENTORY`,
`LOCAL_RUNTIME_NETWORK_AUDIT`, `MIGRATION_FINAL_REPORT`, `WEBSITE_PARITY_AUDIT`,
`SOURCE_PROVENANCE_AND_LICENSES` (Bucket G now records the removal and points here).

## 5. Typography preservation

- Sizes, spacing, line-heights, tracking, layout, breakpoints, responsive rules and
  every Tailwind utility are **untouched** — the only CSS values edited are the two
  family declarations and the `@font-face` weight range.
- Audited weight usage across all 12 pages: exactly **two** weights are applied —
  `font-weight:400` (body text and `.font-regular`) and `font-weight:500`
  (`.label`, which also rides Tailwind's `font-medium`). Both are exact stops on
  Geist's axis, and both are the two atlas faces (`sans-400`, `sans-500`), so the
  WebGL renderer's nearest-face lookup keeps resolving to the same weights.
- The old `@font-face` declared the range `font-weight:200 1000` (Diatype);
  it now declares `100 900`, Geist's real axis. Nothing needed remapping — the
  200 and 1000 were only ever the declared range, not used values — and declaring
  the true axis means the browser never synthesises a weight.
- Line metrics change slightly (Geist `ascent` 1.005 / `descent` 0.295 vs Diatype
  0.968 / 0.268) — the shader derives its baseline from the atlas header, so the
  WebGL type still sits exactly where the DOM measures it.

## 6. Verification performed

| Check | Result |
|---|---|
| A full-tree audit for the licensed face | **0** references left in HTML/CSS/JS/JSON/MD/TXT/XML in `public/`; the 2 binary files deleted |
| `grep -ri diatype` over the repo | only historical prose in docs, each marked as superseded |
| `grep -i woff2` in served files | exactly 12 references, all `/_nuxt/GeistVariable.woff2` |
| Font request served | `GET /_nuxt/GeistVariable.woff2` → **200**, `font/woff2`, 69,488 B |
| Old font request | `GET /_nuxt/ABCDiatypePlusVariable.DURmIfav.woff2` → **404** |
| Glyph atlases served | 4× **200**, correct lengths (409,600 B `.bin`, JSON schema intact) |
| `npm run build` (production build) | succeeds: `11 HTML routes, 11 payloads, bundle patched`; output verified to match the pre-build tree, and a second run is byte-identical (idempotent) |
| Atlas correctness | 0 curves missing from their band across **117,797** curve-row samples (the original atlas was validated the same way and also scores 0) |
| Atlas renders | rendered through a Python port of the shader's exact-area coverage: all 235 glyphs produce correct letterforms at both weights, including `— ‘ ’ © ® ™ ● ×` |

The atlas baker was validated by rebuilding the **original** Diatype atlas from the
Diatype woff2 first and diffing against the shipped file: same schema, same band
layout, same ordering, same rounding — which is why the Geist output drops into the
existing loader with no code change. (The old files additionally carried
overlap-removal artifacts — zero-length curves spliced in at self-intersections —
which cost a fetch and draw nothing; the new atlas omits them.)

## 7. Known, deliberate differences

1. **Letterforms differ.** This is a face swap — Geist is a neutral grotesque of
   similar proportions but not a clone. Widths, so line-break points at a given
   size, can shift by a fraction of a character.
2. **10 invisible codepoints are no longer baked** (en/em/thin/hair space, ZWSP,
   ZWNJ, ZWJ, U+2010 hyphen, U+2015 bar, U+2024 dot leader, U+2215 div slash):
   Geist's cmap has no glyph for them, and the old atlas drew nothing for them
   either. Every *visible* character the site uses — including `●`, `×`, `©`, `®`,
   `™`, `—`, `‘`, `’`, `°`, `…`, `⁴` — exists in Geist and is baked. Pages still
   contain zero-width characters for copying; they simply fall back to the DOM
   font like any other missing glyph.
3. **No browser screenshot in this pass.** Playwright's Chromium download could not
   complete in this sandbox (the CDN hosts are unreachable), so the live WebGL
   render was verified at the data level — atlas format, coverage math, HTTP
   responses and build — rather than by a screenshot. The server is running on the
   preview; a visual pass is the one remaining check.

## 8. If you want a different face later

```bash
pip install fonttools brotli
python3 scripts/build-glyph-atlas.py Geist-Variable.ttf \
        public/glyphs/sans-400.json public/glyphs/sans-400.bin 400 codepoints.json
python3 scripts/build-glyph-atlas.py Geist-Variable.ttf \
        public/glyphs/sans-500.json public/glyphs/sans-500.bin 500 codepoints.json
```

Then point the `@font-face` in `vendor/original/pages/*.html` and
`vendor/original/404.html` at the new woff2 and run `npm run build`. Keep the
licence file next to the font (`public/fonts/<Family>/`).
