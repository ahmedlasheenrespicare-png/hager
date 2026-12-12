#!/usr/bin/env python3
"""Full-bleed 9:16 plate — the poster fills the whole frame: no border, no bars.

The poster is 1856x2288 (ratio .811) and a phone frame is .5625, so at 1080 wide
the poster is 1331 tall and 589 px short. Instead of a blurred copy in the gap
(that reads as empty bands), the poster's own wall and floor are CONTINUED: the
brightness trend along each column is extrapolated past the edge (heavily
smoothed sideways so no streaking), the neighbouring band's fine texture is
carried over damped, and the join is then smoothed across ~180 px so there is
no line where the poster stops.

    python3 tools/make-plate-full.py scene/assets/poster-2027.png \
        scene/assets/poster-2027-plate-full.png
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1] if len(sys.argv) > 1 else "scene/assets/poster-2027.png"
OUT = sys.argv[2] if len(sys.argv) > 2 else "scene/assets/poster-2027-plate-full.png"

W, H = 1080, 1920
poster = Image.open(SRC).convert("RGB")
poster = poster.resize((W, round(poster.height * W / poster.width)), Image.LANCZOS)
P = np.asarray(poster, dtype=np.float32)
ph = P.shape[0]
top_gap = (H - ph) // 2
bot_gap = H - ph - top_gap


def hblur(a, sigma):
    """blur along x only (keeps the vertical trend intact)"""
    return np.asarray(
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0)) , dtype=np.float32
    ) if sigma <= 0 else np.asarray(
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((1, a.shape[0]), Image.BILINEAR)
        .resize((a.shape[1], a.shape[0]), Image.BICUBIC), dtype=np.float32
    )


def col_trend(b, y):
    """per-column line through b (edge row at y=0), smoothed sideways"""
    ym = y.mean()
    m = ((y - ym)[:, None, None] * (b - b.mean(0))).sum(0) / ((y - ym) ** 2).sum()
    c = b.mean(0)
    return m, c


def smooth_cols(v, sigma):
    """1-D gaussian over the column axis of an (W,3) array"""
    if sigma <= 0:
        return v
    img = Image.fromarray(np.clip(v, 0, 255)[None].astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur(sigma))
    return np.asarray(img, dtype=np.float32)[0]


def fill(band, out_h, k, floor, up):
    if not up:
        band = band[::-1]
    b = band.astype(np.float32)
    n = b.shape[0]
    y = np.arange(n, dtype=np.float32)
    m, c = col_trend(b, y)
    m_s, c_s = smooth_cols(m, 45), smooth_cols(c, 45)
    d = np.arange(out_h, 0, -1, dtype=np.float32)[:, None, None]
    base = c_s[None] + m_s[None] * (-d) * k
    # texture around the trend, stretched, softened, and only faintly used
    res = b - (m[None] * y[:, None, None] + c[None])
    tex = np.asarray(
        Image.fromarray(np.clip(res + 128, 0, 255).astype(np.uint8))
        .resize((W, out_h), Image.BICUBIC)
        .filter(ImageFilter.GaussianBlur(14)),
        dtype=np.float32,
    ) - 128.0
    out = base + tex * np.linspace(0.35, 0.10, out_h)[:, None, None]
    out += np.random.default_rng(7).normal(0, 0.7, out.shape).astype(np.float32)
    out = np.clip(out, floor, 255)
    return out if up else out[::-1]


top = fill(P[:150], top_gap, 0.62, 18, up=True)
bot = fill(P[-150:], bot_gap, 0.62, 12, up=False)

canvas = np.zeros((H, W, 3), dtype=np.float32)
canvas[:top_gap] = top
canvas[top_gap:top_gap + ph] = P
canvas[top_gap + ph:] = bot


def soften_seam(img, seam, half=110, sigma=22):
    """vertical-only blur around the join, faded in/out along y"""
    blurred = np.asarray(
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma)),
        dtype=np.float32,
    )
    y = np.arange(img.shape[0])
    w = np.clip(1 - np.abs(y - seam) / half, 0, 1)[:, None, None] ** 1.5
    return img * (1 - w) + blurred * w


canvas = soften_seam(canvas, top_gap)
canvas = soften_seam(canvas, top_gap + ph)

Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8)).save(OUT)
print(f"{OUT} {W}x{H} · poster {W}x{ph} at y {top_gap} · fill {top_gap} top / {bot_gap} bottom")
