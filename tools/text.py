"""Arabic text rendering: HarfBuzz shaping + TrueType outline rasterisation.

No RAQM/HarfBuzz-into-PIL available in this environment, so we shape with
uharfbuzz to get glyph ids + positions, then rasterise the actual glyph
outlines from the font with a small numpy scanline filler (4x supersampled).
"""
import numpy as np
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from PIL import Image, ImageDraw, ImageFilter

_FONTS = {}


class _FlattenPen(BasePen):
    """Flatten glyph outlines into closed polylines (font units)."""

    def __init__(self, glyphSet, steps=12):
        super().__init__(glyphSet)
        self.contours = []
        self._cur = []
        self.steps = steps

    def _moveTo(self, pt):
        self._flush()
        self._cur = [pt]

    def _lineTo(self, pt):
        self._cur.append(pt)

    def _qCurveToOne(self, p1, p2):
        p0 = self._cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            mt = 1 - t
            x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
            y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
            self._cur.append((x, y))

    def _curveToOne(self, p1, p2, p3):
        p0 = self._cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            mt = 1 - t
            x = (mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0]
                 + 3 * mt * t * t * p2[0] + t ** 3 * p3[0])
            y = (mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1]
                 + 3 * mt * t * t * p2[1] + t ** 3 * p3[1])
            self._cur.append((x, y))

    def _closePath(self):
        self._flush()

    def _endPath(self):
        self._flush()

    def _flush(self):
        if len(self._cur) > 2:
            self.contours.append(list(self._cur))
        self._cur = []


def load_font(path, px):
    key = (path, px)
    if key in _FONTS:
        return _FONTS[key]
    blob = hb.Blob.from_file_path(path)
    face = hb.Face(blob)
    font = hb.Font(face)
    font.scale = (px * 64, px * 64)
    tt = TTFont(path)
    glyph_set = tt.getGlyphSet()
    upem = tt["head"].unitsPerEm
    asc = tt["hhea"].ascent
    desc = tt["hhea"].descent
    _FONTS[key] = dict(face=face, font=font, tt=tt, glyph_set=glyph_set,
                       upem=upem, px=px, ascent=asc / upem * px,
                       descent=desc / upem * px)
    return _FONTS[key]


def shape(font_path, text, px, direction="rtl"):
    """Shape text -> list of dicts: gid, x_adv, x_off, y_off (pixels)."""
    f = load_font(font_path, px)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.direction = direction
    buf.script = "Arab"
    buf.language = "ar"
    hb.shape(f["font"], buf)
    out = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        out.append(dict(gid=info.codepoint, adv=pos.x_advance / 64.0,
                        xoff=pos.x_offset / 64.0, yoff=pos.y_offset / 64.0))
    return out


def text_width(font_path, text, px, direction="rtl"):
    return sum(g["adv"] for g in shape(font_path, text, px, direction))


def _contours_for(f, gid):
    name = f["tt"].getGlyphName(gid)
    pen = _FlattenPen(f["glyph_set"], steps=10)
    try:
        f["glyph_set"][name].draw(pen)
    except Exception:
        return []
    pen._flush()
    s = f["px"] / f["upem"]
    return [[(x * s, y * s) for (x, y) in c] for c in pen.contours]


def _fill_polys(polys, W, H, ss=4):
    """Antialiased nonzero-winding fill of polygons -> float mask (H,W)."""
    if not polys:
        return np.zeros((H, W), np.float32)
    canvas = np.zeros((H * ss, W * ss), np.uint8)
    # accumulate signed coverage per scanline using crossing pairs
    edges = []
    for poly in polys:
        n = len(poly)
        for i in range(n):
            x0, y0 = poly[i]
            x1, y1 = poly[(i + 1) % n]
            if y0 == y1:
                continue
            # coords are in final pixels -> scale into the supersampled grid
            edges.append((x0 * ss, y0 * ss, x1 * ss, y1 * ss))
    if not edges:
        return np.zeros((H, W), np.float32)
    edges = np.array(edges, dtype=np.float64)
    # winding direction per edge (+1 if going up in device coords)
    Hh, Ww = H * ss, W * ss
    for row in range(Hh):
        yc = row + 0.5
        y0 = edges[:, 1]
        y1 = edges[:, 3]
        m = ((y0 <= yc) & (y1 > yc)) | ((y1 <= yc) & (y0 > yc))
        if not m.any():
            continue
        e = edges[m]
        t = (yc - e[:, 1]) / (e[:, 3] - e[:, 1])
        xs = e[:, 0] + t * (e[:, 2] - e[:, 0])
        w = np.where(e[:, 3] > e[:, 1], 1, -1)
        order = np.argsort(xs)
        xs = xs[order]
        w = w[order]
        wind = 0
        spans = []
        for i in range(len(xs)):
            prev = wind
            wind += w[i]
            if prev == 0 and wind != 0:
                start = xs[i]
            elif prev != 0 and wind == 0:
                spans.append((start, xs[i]))
        for a, b in spans:
            ia = int(np.clip(np.ceil(a - 0.5), 0, Ww))
            ib = int(np.clip(np.floor(b - 0.5) + 1, 0, Ww))
            if ib > ia:
                canvas[row, ia:ib] = 255
    # downsample
    canvas = canvas.reshape(H, ss, W, ss).astype(np.float32)
    return canvas.mean(axis=(1, 3)) / 255.0


def render_text(text, font_path, px, direction="rtl", stroke=0.0):
    """Render shaped text to an RGBA image tightly cropped around the ink."""
    f = load_font(font_path, px)
    glyphs = shape(font_path, text, px, direction)
    if not glyphs:
        return None, (0, 0)
    total_w = sum(g["adv"] for g in glyphs)
    asc = f["ascent"]
    desc = -f["descent"]
    pad = int(max(6, px * 0.25)) + int(stroke) + 2
    W = int(np.ceil(total_w)) + pad * 2
    H = int(np.ceil(asc + desc)) + pad * 2
    # baseline in image coords
    base = pad + asc

    all_polys = []
    x = pad
    for g in glyphs:
        polys = _contours_for(f, g["gid"])
        dx = x + g["xoff"]
        dy = base - g["yoff"]
        for c in polys:
            # font y-up -> image y-down
            all_polys.append([(px_ + dx, dy - py_) for (px_, py_) in c])
        x += g["adv"]

    mask = _fill_polys(all_polys, W, H, ss=4)
    if stroke > 0:
        m8 = Image.fromarray((mask * 255).astype(np.uint8))
        m8 = m8.filter(ImageFilter.MaxFilter(int(stroke) * 2 + 1))
        m8 = m8.filter(ImageFilter.GaussianBlur(stroke * 0.35))
        stroke_mask = np.array(m8).astype(np.float32) / 255.0
    else:
        stroke_mask = None
    return mask, stroke_mask
