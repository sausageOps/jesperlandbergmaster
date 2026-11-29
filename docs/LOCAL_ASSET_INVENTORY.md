# LOCAL_ASSET_INVENTORY.md

Every locally owned, integrated asset. All media was downloaded from the upstream
CDNs under the owner's authorization and is served from `public/` by the local
server. Source URLs are preserved in `public/_media/manifest.json` (provenance)
and `content/*.json` (editable canonical data).

## 1. Summary

| Category | Count | Size | Location |
|---|---:|---:|---|
| DatoCMS images (tile/small/card/original, favicons, share) | 260 | 24.3 MB | `public/_media/dato/` |
| Mux thumbnails + card crops | 44 | 4.5 MB | `public/_media/mux/` |
| Mux video renditions (high + medium) | 44 | 71.2 MB | `public/_media/mux/` |
| KTX2 GPU textures | 65 (+manifest) | 8.35 MB | `public/textures/` |
| GLB 3D models | 2 | 0.21 MB | `public/models/` |
| SDF glyph sets (json + bin) | 4 | 0.86 MB | `public/glyphs/` |
| Basis transcoder (js + wasm) | 2 | 0.58 MB | `public/basis/` |
| Nuxt runtime (JS chunks + font + wasm) | 14 | 1.98 MB | `public/_nuxt/` |
| SSR HTML routes | 11 | — | `public/**/index.html` |
| Nuxt payloads | 11 | — | `public/**/_payload.json` |
| Markdown variants | 11 | — | `public/**/*.md` |
| SEO/text (robots, sitemap, llms, 404) | 4 | — | `public/` |
| **Total media + runtime** | **~470 files** | **~112 MB** | |

## 2. Images (DatoCMS)

Downloaded with a browser `Accept: image/avif,image/webp,…` header, so the bytes
match what the original browser receives (AVIF/WebP). Each source image is present
in the variants the app uses:

- `__orig` — original (`url`, no transform)
- `__w1200` — `tile` (`fit=max&w=1200&auto=format`)
- `__w600` — `small`/`thumb` (`fit=max&w=600&auto=format`)
- `__crop1200x630` — `card` (`fit=crop&w=1200&h=630&auto=format`)

Naming: `public/_media/dato/<path-with-underscores>__<variant>.<ext>`.
Favicons: 17 sizes of `1786371616-face.png` (16/32/96/192 + apple-touch 57…180).
Share/OG image: `1786435410-share.webp` (1200×630 crop).

Resolution: the local server maps the **original URL path+query** to the stored
file via `public/_media/manifest.json` (348 entries). Example:
`/223669/1785656629-image-39.jpg?auto=format&fit=max&w=1200` →
`_media/dato/223669_1785656629-image-39__w1200.avif`.

## 3. Video (Mux)

- `__high.mp4` (22 files, 53.8 MB) — **the rendition the app plays**
  (`stream.mux.com/<id>/high.mp4`). Played muted/loop/playsInline via
  `THREE.VideoTexture`; HTTP Range requests supported by the local server.
- `__medium.mp4` (22 files, 17.4 MB) — spare lower rendition, archived for
  completeness (not requested by the runtime).
- `__thumb.jpg` / `__card.jpg` (44 files) — posters (`image.mux.com/<id>/thumbnail.jpg`
  and the `?width=1200&height=630&fit_mode=crop` card crop).

**Not downloaded:** DatoCMS original `.mp4` source uploads (~251 MB). The runtime
never requests them — it plays the Mux `high.mp4` rendition, which is fully local.
Archive them with `node scripts/fetch-assets.mjs --include-source-videos` if needed.

## 4. Fonts

- `public/_nuxt/GeistVariable.woff2` (68 KB) — **Geist Sans**, weight axis 100–900,
  registered as `font-family: "Geist Variable"` (`font-display: swap`,
  `format("woff2-variations")`). OFL-1.1; licence text at
  `public/fonts/Geist/OFL.txt`. No remote font requests.
  Replaces the commercial ABC Diatype Plus Variable woff2, which has been
  **removed from the tree** — see `FONT_REPLACEMENT_GEIST.md`.
- `public/glyphs/sans-{400,500}.{json,bin}` — WebGL curve atlases, now **baked from
  Geist Sans** by `scripts/build-glyph-atlas.py` (the previous atlases were
  derived from the Diatype outlines and were deleted).

## 5. GPU / 3D assets

- **KTX2 textures** (65): Basis Universal compressed textures for every card image,
  keyed by `public/textures/manifest.json` (image pathname → `.ktx2`). Loaded by the
  preserved KTX2Loader; transcoder at `public/basis/`.
- **GLB models**: `award.glb` (72 KB, trophy for the award reel), `llama.glb`
  (143 KB). Loaded by the preserved GLTFLoader chunk.
- **Glyph sets**: `sans-400.{json,bin}`, `sans-500.{json,bin}` — SDF band-table
  textures + metrics for the WebGL text pipeline (weights 400/500).
- **Basis transcoder**: `basis_transcoder.js` (57.5 KB) + `basis_transcoder.wasm`
  (527 KB). The KTX2 worker is built locally from these via `URL.createObjectURL`.
- **Shaders**: all GLSL is inline in the preserved bundles (no external shader files).

## 6. Runtime code

`public/_nuxt/` holds the complete compiled Nuxt/three.js/GSAP runtime (pristine
except the single documented DatoCMS-endpoint patch in `DZyj3ghP.js`). Pristine
originals are preserved in `vendor/original/` with `vendor/PATCHES.md` documenting
the exact change. See `COMPLETE_MIGRATION_AUDIT.md` §2 for the chunk map.

## 7. Editable content layer

- `content/projects.json`, `content/home.json`, `content/site.json` — raw CMS
  records (canonical, editable; source URLs preserved for provenance).
- `content/app-data.json` — resolved app-shaped data (projects/site/featured).
- `npm run build:content` regenerates all payloads from `content/app-data.json`
  via the devalue serializer in `scripts/build.mjs`.
- `public/_media/manifest.json` — media resolution map (editable; add entries to
  swap in your own assets at the same URL paths).
