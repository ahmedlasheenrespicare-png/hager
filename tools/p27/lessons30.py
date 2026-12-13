#!/usr/bin/env python3
"""«THANK YOU FOR THE LESSONS» — the full 30 s cut.

Same film as ``lessons.py``, but on the whole 27.9 s track instead of the last
15 s, and with the poster's year doing what the reference does: it reads
**2026** until the music turns, then the last digit rolls over and the poster
is **2027**.

The 7 is lifted out of the plate (the wall right of the pillar is flat, so the
fill is clean) and redrawn — with a matching 6 — in the plate's own space, so
it moves with the photograph under every camera move.
"""
import argparse
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lessons as L                                          # noqa: E402

ROOT = L.ROOT
ASSETS = L.ASSETS
W, H, FPS = L.W, L.H, L.FPS
CREAM = L.CREAM
DUR = 30.0

MUSIC_IN = 0.0                      # the whole track, from its first sample
FADE_IN = 0.55
FADE_OUT = (27.10, 29.10)

# the track's onsets (0 → 27.9 s); film time == music time on this cut
TOP_AT = [3.32, 3.70, 4.90, 5.30, 8.45]
RULE_AT = 10.82
FLIP_AT = 14.75
FLIP_LEN = 0.42
BOT_AT = [20.30, 21.90, 22.30]

SLOT = (592, 263, 157, 521)          # x, y, w, h of the last digit in the plate
RC_DIGIT = os.path.join(ROOT, "scene", "assets", "fonts", "RobotoCondensed-Regular.ttf")   # OFL


# ---------------------------------------------------------------- assets
def _six(font_path, w, h):
    """a 6 in the plate's own hand: Roboto Condensed Bold, squeezed into the
    slot the poster's digits already occupy"""
    f = ImageFont.truetype(font_path, 940)
    img = Image.new("L", (1400, 1400), 0)
    ImageDraw.Draw(img).text((100, 100), "6", font=f, fill=255)
    a = np.asarray(img).astype(np.float32) / 255.0
    ys, xs = np.where(a > 0.5)
    g = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA)


def build():
    poster = np.asarray(Image.open(L.SRC).convert("RGB")).astype(np.float32)
    soft, _ = L._letters_alpha(poster)
    x, y, w, h = SLOT

    seven = soft[y:y + h, x:x + w]
    six = _six(RC_DIGIT, w, h)

    # erase the 7: every row of the slot is filled from the wall on either side
    plate = poster.copy()
    x0, x1 = x - 7, x + w + 7
    for yy in range(y - 5, y + h + 5):
        k = np.linspace(0, 1, x1 - x0 + 1).reshape(-1, 1)
        plate[yy, x0:x1 + 1] = poster[yy, x0][None, :] * (1 - k) + poster[yy, x1][None, :] * k

    cv2.imwrite(os.path.join(ASSETS, "plate30.png"),
                np.clip(plate, 0, 255).astype(np.uint8)[..., ::-1])
    np.savez(os.path.join(ASSETS, "year.npz"), seven=seven, six=six, slot=np.array(SLOT))
    print(f"plate30 · slot {w}x{h} @ ({x},{y}) · six ink {100*(six>0.5).mean():.1f}%")


# ---------------------------------------------------------------- camera
def cam(t):
    """(zoom, centre_y fraction of the scaled plate)"""
    if t < 1.20:
        z, cy = 1.30, 0.300
    elif t < 3.60:
        k = L._ease((t - 1.20) / 2.40)
        z, cy = 1.30 + (1.12 - 1.30) * k, 0.300 + (0.420 - 0.300) * k
    elif t < 6.00:
        k = L._ease((t - 3.60) / 2.40)
        z, cy = 1.12 + (1.04 - 1.12) * k, 0.420 + (0.470 - 0.420) * k
    elif t < 10.30:
        k = L._ease((t - 6.00) / 4.30)
        z, cy = 1.04 - 0.04 * k, 0.470 + (0.480 - 0.470) * k
    elif t < 13.20:
        z, cy = 1.00, 0.480
    elif t < 14.60:                       # lean into the year: this is the beat
        k = L._ease((t - 13.20) / 1.40)
        z, cy = 1.00 + 0.055 * k, 0.480 - 0.018 * k
    elif t < 15.60:
        z, cy = 1.055, 0.462
    elif t < 19.50:
        k = L._ease((t - 15.60) / 3.90)
        z, cy = 1.055 - 0.050 * k, 0.462 + 0.018 * k
    elif t < 20.30:
        z, cy = 1.005, 0.480
    elif t < 27.00:
        k = L._ease((t - 20.30) / 6.70)
        z, cy = 1.005 - 0.005 * k, 0.480
    else:
        z, cy = 1.000, 0.480
    return z, cy


# ---------------------------------------------------------------- the year
def _stamp(dst, alpha, x, y, dy, clip_y0, clip_y1):
    """blend a sprite into the plate, offset vertically, clipped to the slot"""
    h, w = alpha.shape
    for yy in range(max(clip_y0, y + dy), min(clip_y1, y + dy + h)):
        sy = yy - y - dy
        a = alpha[sy][:, None]
        dst[yy, x:x + w] = dst[yy, x:x + w] * (1 - a) + CREAM[None, :] * a


def year(plate, t, st):
    """the slot holds 6 until FLIP_AT, then the 6 rolls out and the 7 rolls in"""
    x, y, w, h = SLOT
    six, seven = st["six"], st["seven"]
    out = plate.copy()
    if t < FLIP_AT:
        _stamp(out, six, x, y, 0, y, y + h)
        return out

    p = min(1.0, (t - FLIP_AT) / FLIP_LEN)
    e = p * p * (3 - 2 * p)
    # a touch of motion blur while the digits are travelling
    vel = 4 * p * (1 - p) * (3 / FLIP_LEN) * h * (1.0 / FPS / 3.0)
    steps = 3 if 0.0 < p < 1.0 else 1
    for i in range(steps):
        off = (i - (steps - 1) / 2) * vel * 0.5
        _stamp(out, six, x, y, int(round(-e * h + off)), y, y + h)
    for i in range(steps):
        off = (i - (steps - 1) / 2) * vel * 0.5
        _stamp(out, seven, x, y, int(round((1 - e) * h + off)), y, y + h)
    return out


# ---------------------------------------------------------------- frame
def frame_at(t, st):
    z, cy = cam(t)
    pl = year(st["plate"], t, st) if t > -1 else st["plate"]
    sc = (W / pl.shape[1]) * z
    big = cv2.resize(pl, (int(round(pl.shape[1] * sc)), int(round(pl.shape[0] * sc))),
                     interpolation=cv2.INTER_AREA if sc < 1.0 else cv2.INTER_CUBIC)
    bh, bw = big.shape[:2]
    x0 = max(0, min(bw - W, int(round(bw * 0.5 - W / 2))))
    y0 = max(0, min(bh - H, int(round(bh * cy - H / 2))))
    out = big[y0:y0 + H, x0:x0 + W].copy()

    L.draw_words(out, st["top"], st["top_words"], TOP_AT, t, x_centre=W / 2, y=112, size=L.SC_TOP)
    if t >= RULE_AT:
        L.draw_rule(out, st["rule"], L._ease((t - RULE_AT) / 0.50))
    L.draw_words(out, st["bot"], st["bot_words"], BOT_AT, t, x_centre=W / 2, y=1740, size=L.SC_BOT)

    fade = L._ease(t / FADE_IN) * (1 - L._ease((t - FADE_OUT[0]) / (FADE_OUT[1] - FADE_OUT[0])))
    return out * fade


def load():
    L.SC_TOP = L.SC_BOT = L.SC_RULE = W / 768.0
    d = np.load(os.path.join(ASSETS, "type.npz"))
    y = np.load(os.path.join(ASSETS, "year.npz"))
    plate = cv2.cvtColor(cv2.imread(os.path.join(ASSETS, "plate30.png")), cv2.COLOR_BGR2RGB)
    return dict(plate=plate.astype(np.float32), top=d["top"], bot=d["bot"], rule=d["rule"],
                top_words=L.split_words(d["top"], len(L.TOP_WORDS)),
                bot_words=L.split_words(d["bot"], len(L.BOT_WORDS)),
                six=y["six"], seven=y["seven"])


# ---------------------------------------------------------------- render
def stills(times, outdir):
    os.makedirs(outdir, exist_ok=True)
    st = load()
    for t in times:
        f = np.clip(frame_at(t, st), 0, 255).astype(np.uint8)
        p = os.path.join(outdir, f"s_{t:05.2f}.png")
        cv2.imwrite(p, f[..., ::-1])
        print("·", p)


def video(out, crf=16):
    import subprocess
    import time
    st = load()
    ff = os.environ.get("FFMPEG", "ffmpeg")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    n = int(round(DUR * FPS))
    t0 = time.time()
    for i in range(n):
        f = np.clip(frame_at(i / FPS, st), 0, 255).astype(np.uint8)
        p.stdin.write(f.tobytes())
        if i % 150 == 0 or i == n - 1:
            print(f"{i}/{n}  {time.time()-t0:5.0f}s", flush=True)
    p.stdin.close()
    p.wait()
    print("done", out, flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true")
    ap.add_argument("--still", default="")
    ap.add_argument("--out", default="/tmp/p30s")
    ap.add_argument("--video", default="")
    a = ap.parse_args()
    if a.build:
        build()
    if a.still:
        stills([float(v) for v in a.still.split(",")], a.out)
    if a.video:
        video(a.video)
