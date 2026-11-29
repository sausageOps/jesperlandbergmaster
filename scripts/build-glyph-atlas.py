#!/usr/bin/env python3
"""Bake a dom-gpu-text curve atlas (.json + .bin) from a quadratic-outline font.

This is the offline generator for `public/glyphs/sans-<weight>.{json,bin}`, the
curve atlases the preserved WebGL type renderer (`qn` in `_nuxt/DZyj3ghP.js`)
uploads as a 1024x25 RGBA float DataTexture and solves per pixel.

It is a standalone, optional build tool — the site itself has no runtime
dependencies and never runs this. Requirements:

    pip install fonttools brotli     # brotli only needed to read .woff2 sources

Atlas format (reverse-engineered from, and byte-compatible with, the atlases
this project shipped before the face was swapped; see
docs/FONT_REPLACEMENT_GEIST.md):

  * The .bin is float32 RGBA texels: 1024 x 25 = 25,600 texels = 102,400 floats.
  * Per glyph, `k` consecutive texels hold (bandOffset, bandCount, 0, 0).
  * A band's texel holds (indexOffset, curveCount, 0, 0); at indexOffset there
    are ceil(curveCount/4) texels packing curve ids, 4 per texel.
  * Curve c lives at texels 2c (x0,y0,x1,y1) and 2c+1 (x2,y2,0,0): one
    quadratic Bezier per texel pair, in em units, y up.
  * k = ceil(curveCount/6); the `k` bands split the glyph's ink box into equal
    horizontal strips; a curve is listed in every strip its y-extent overlaps
    (lists may overlap — the shader stops when a curve is entirely past it).
  * Within a band, curves are sorted by max-x descending, then min-x descending.

The .json carries per-glyph advance (`a`), control-point ink box (`b`, em, y up),
header texel (`t`), band count (`k`), curve count (`n`) and the face's `ascent`
/ `descent` (the shader uses these to derive the DOM's baseline split).

Usage:
    python3 scripts/build-glyph-atlas.py FONT OUT.json OUT.bin WEIGHT [CP_JSON]

CP_JSON is an optional JSON array of codepoints to bake. Default: the font's
whole cmap. Codepoints that the font lacks but that appear in CP_JSON are still
emitted, as empty glyphs with a sensible advance, so the renderer degrades the
same way it does for a space instead of falling back to another face.
"""
import json
import math
import struct
import sys

from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import ControlBoundsPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

# Advances (em) for codepoints a face may not carry but that pages still use.
FALLBACK_ADVANCE = {
    0x2002: 0.5,   # en space
    0x2003: 1.0,   # em space
    0x2009: 0.2,   # thin space
    0x200A: 0.1,   # hair space
    0x200B: 0.0,   # zero-width space
    0x200C: 0.0,   # zero-width non-joiner
    0x200D: 0.0,   # zero-width joiner
    0x2010: 0.3,   # hyphen
    0x2015: 1.0,   # horizontal bar
    0x2024: 0.25,  # one dot leader
    0x2215: 0.3,   # division slash
}

# How far beyond a band's edge a curve may sit and still be listed in it, in em.
#
# This is a RENDER-SIDE requirement, not a rounding allowance. The shader picks a
# band from a fragment's centre but integrates coverage over the fragment's whole
# footprint — half a pixel either side. Half a pixel is 0.0372 em at the body size
# (13.44 px), 0.0143 em at display sizes, and grows without bound as type shrinks,
# so no fixed small number can be correct; 0.05 em clears every band at every size
# this site uses. A curve that terminates just inside a boundary but outside the
# old 1e-4 tolerance was required by the fragment and missing from its list, which
# left the winding integral unbalanced for that scanline and drew a hairline
# scratch across the glyph. Larger values are harmless — the shader breaks out of
# an over-long list early — so this errs wide on purpose.
BAND_MARGIN = 0.05


class QuadPen(BasePen):
    """Collects contours as quadratic segments (p0, p1, p2)."""

    def __init__(self, glyphSet):
        super().__init__(glyphSet)
        self.contours = []
        self._cur = None

    def _moveTo(self, pt):
        self._cur = [pt, []]
        self.contours.append(self._cur)

    def _lineTo(self, pt):
        p0 = self._cur[0]
        self._cur[1].append((p0, ((p0[0] + pt[0]) / 2, (p0[1] + pt[1]) / 2), pt))
        self._cur[0] = pt

    def _qCurveToOne(self, p1, p2):
        p0 = self._cur[0]
        self._cur[1].append((p0, p1, p2))
        self._cur[0] = p2

    def _curveToOne(self, *pts):
        raise SystemExit("cubic outlines are not supported: bake a quadratic (TrueType) face")

    def _closePath(self):
        if self._cur and self._cur[1]:
            start = self._cur[1][0][0]
            last = self._cur[1][-1][2]
            if last != start:
                mid = ((last[0] + start[0]) / 2, (last[1] + start[1]) / 2)
                self._cur[1].append((last, mid, start))
        self._cur = None

    _endPath = _closePath


def build(font_path, out_json, out_bin, weight=400, cps=None, ndigits=4):
    font = TTFont(font_path)
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": weight}, updateFontNames=False)

    upem = font["head"].unitsPerEm
    ascent = round(font["hhea"].ascent / upem, ndigits)
    descent = round(abs(font["hhea"].descent) / upem, ndigits)

    cmap = font.getBestCmap()
    glyph_set = font.getGlyphSet()
    hmtx = font["hmtx"]

    if cps is None:
        cps = sorted(cmap)

    baked = []  # (cp, advance, bbox, segments)
    for cp in cps:
        if cp not in cmap:
            baked.append((cp, FALLBACK_ADVANCE.get(cp, 0.25), [0, 0, 0, 0], []))
            continue
        name = cmap[cp]
        advance = round(hmtx[name][0] / upem, ndigits)

        pen = QuadPen(glyph_set)
        glyph_set[name].draw(pen)
        segments = [
            tuple(
                (round(x / upem, ndigits), round(y / upem, ndigits)) for (x, y) in seg
            )
            for contour in pen.contours
            for seg in contour[1]
        ]

        if segments:
            bounds_pen = ControlBoundsPen(glyph_set)
            glyph_set[name].draw(bounds_pen)
            bbox = [round(v / upem, ndigits) for v in bounds_pen.bounds]
        else:
            bbox = [0, 0, 0, 0]
        baked.append((cp, advance, bbox, segments))

    # ---- band plan ---------------------------------------------------------
    plan = []
    for cp, advance, bbox, segments in baked:
        n = len(segments)
        if n == 0:
            plan.append((cp, 1, [[]], advance, bbox, segments))
            continue
        k = math.ceil(n / 6)
        y_lo, y_hi = bbox[1], bbox[3]
        height = (y_hi - y_lo) / k
        bands = []
        for b in range(k):
            lo = y_lo + height * b
            hi = y_hi if b == k - 1 else y_lo + height * (b + 1)
            members = []
            for i, seg in enumerate(segments):
                ys = [p[1] for p in seg]
                # Over-inclusive on purpose: a curve is kept in a strip when its
                # y-extent reaches the strip at all, so float32 rounding of the
                # stored control points can never drop one the shader still needs.
                # Extra curves cost a fetch the shader breaks out of early; a
                # missing one would leave a seam.
                #
                # The margin must cover the fragment's own footprint, not just
                # rounding. A fragment spans half a pixel either side of its
                # centre, and the shader picks a band from that CENTRE, so the
                # coverage integral reaches BAND_MARGIN beyond the boundary it
                # chose. Half a pixel is 0.0372 em at the body size (13.44 px)
                # and 0.0143 em at display sizes — both far above the 1e-4 this
                # used to allow, and at 13.44 px larger than a whole band. Any
                # outline terminating inside that window was required by the
                # fragment yet absent from its list, leaving the winding
                # unbalanced: a hairline scratch with partial coverage. Geist
                # terminates curves on such values; the previous face happened
                # not to. 0.05 em clears every band at every size in use.
                if max(ys) < lo - BAND_MARGIN or min(ys) > hi + BAND_MARGIN:
                    continue
                xs = [p[0] for p in seg]
                members.append((i, max(xs), min(xs)))
            members.sort(key=lambda m: (-m[1], -m[2], m[0]))
            bands.append([m[0] for m in members])
        plan.append((cp, k, bands, advance, bbox, segments))

    # ---- layout: headers, then index blocks, then the curve pool -----------
    header_ptr = 13058                       # first free texel after the pool
    index_ptr = header_ptr + sum(k for _, k, _, _, _, _ in plan)

    blocks = []
    for _, k, bands, _, _, _ in plan:
        layout = []
        for members in bands:
            layout.append((index_ptr, len(members)))
            index_ptr += (len(members) + 3) // 4
        blocks.append(layout)

    pool = []
    curve_ids = {}
    glyph_ids = {}
    for cp, _, _, _, _, segments in plan:
        local = []
        for seg in segments:
            if seg not in curve_ids:
                curve_ids[seg] = len(pool)
                pool.append(seg)
            local.append(curve_ids[seg])
        glyph_ids[cp] = local

    pool_end = index_ptr + len(pool) * 2
    if pool_end > 25600:
        raise SystemExit(f"atlas overflows the 1024x25 texture: needs {pool_end} texels")

    texels = [[0.0, 0.0, 0.0, 0.0] for _ in range(25600)]

    glyph_json = {}
    ptr = header_ptr
    for gi, (cp, k, bands, advance, bbox, segments) in enumerate(plan):
        for b, (off, count) in enumerate(blocks[gi]):
            texels[ptr + b] = [float(off), float(count), 0.0, 0.0]
            for i, m in enumerate(bands[b]):
                texels[off + (i >> 2)][i & 3] = float(glyph_ids[cp][m])
        glyph_json[str(cp)] = {
            "c": 0,
            "n": len(segments),
            "a": advance,
            "b": bbox,
            "t": ptr,
            "k": k,
        }
        ptr += k

    for cid, seg in enumerate(pool):
        p0, p1, p2 = seg
        texels[cid * 2] = [p0[0], p0[1], p1[0], p1[1]]
        texels[cid * 2 + 1] = [p2[0], p2[1], 0.0, 0.0]

    atlas = {
        "width": 1024,
        "height": 25,
        "curves": len(pool),
        "ascent": ascent,
        "descent": descent,
        "glyphs": glyph_json,
    }
    with open(out_json, "w") as f:
        json.dump(atlas, f, separators=(",", ":"))
    flat = [v for texel in texels for v in texel]
    with open(out_bin, "wb") as f:
        f.write(struct.pack("<%df" % len(flat), *flat))
    return atlas


if __name__ == "__main__":
    if len(sys.argv) < 5:
        raise SystemExit(__doc__)
    src, oj, ob, w = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
    cp_list = None
    if len(sys.argv) > 5:
        cp_list = json.load(open(sys.argv[5]))
    result = build(src, oj, ob, w, cp_list)
    print(
        f"{oj}: {len(result['glyphs'])} glyphs, {result['curves']} curves, "
        f"ascent {result['ascent']} descent {result['descent']}"
    )
