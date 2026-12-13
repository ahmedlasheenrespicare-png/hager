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
import math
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
FADE_OUT = (27.60, 29.20)

# the track's onsets (0 → 27.9 s); film time == music time on this cut
TOP_AT = [3.32, 3.70, 4.90, 5.30, 6.94]
RULE_AT = 8.45
FLIP_AT = 14.75
FLIP_LEN = 0.80        # the reference takes ~0.8 s: a rise, not a snap
FLIP_LAND = FLIP_AT + FLIP_LEN
SEVEN_SMALL = 0.62      # the 7 waits under the line, nearly touching it
SEVEN_GAP = 22          # px between the line's baseline and the waiting 7
BOT_AT = [20.30, 21.90, 22.30]

# the waiting 7 breathes on these onsets, louder as the flip gets closer
BREATHS = [(10.05, 0.030), (10.82, 0.040), (11.63, 0.050), (13.20, 0.060), (14.38, 0.070)]

# platform-safe margins: clear of the top tabs and the bottom caption bar
TOP_Y, RULE_Y, BOT_Y = 200, 1572, 1600

NO26 = False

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
    elif t < 22.30:
        z, cy = 1.005, 0.480
    elif t < 28.60:                      # the closing push, onto him
        k = L._ease((t - 22.30) / 6.30)
        z, cy = 1.005 + 0.095 * k, 0.480 - 0.040 * k
    else:
        z, cy = 1.100, 0.440
    if t >= FLIP_LAND:                   # the digit locks: a lens punch and a jolt
        d = t - FLIP_LAND
        z += 0.014 * math.exp(-d / 0.11)
        cy -= 0.0009 * math.exp(-d / 0.05)
    return z, cy


# ---------------------------------------------------------------- the year
def _place(dst, spr, cx, bottom, scale, alpha):
    """draw a digit by its centre-x and baseline, scaled, with an opacity"""
    if scale <= 0.02 or alpha <= 0.01:
        return
    h, w = spr.shape
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    sm = cv2.resize(spr, (nw, nh), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    x, y = int(round(cx - nw / 2)), int(round(bottom - nh))
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + nw), min(dst.shape[0], y + nh)
    if x1 <= x0 or y1 <= y0:
        return
    a = sm[y0 - y:y1 - y, x0 - x:x1 - x][..., None] * alpha
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + CREAM[None, None, :] * a


def _breath(t):
    """a soft swell of the waiting 7 on the onsets before the flip"""
    a = 0.0
    for t0, amp in BREATHS:
        u = (t - t0) / 0.55
        if 0.0 <= u <= 1.0:
            a += amp * math.sin(math.pi * u)
    return a


def year(plate, t, st):
    """what the reference does: a small 7 waits under the year's last digit,
    then it rises and grows into the line while the 6 is pushed up out of it,
    shrinking as it goes"""
    x, y, w, h = SLOT
    cx, base = x + w / 2, y + h
    six, seven = st["six"], st["seven"]
    out = plate.copy()

    if st.get("no26"):                               # always the poster's own year
        _place(out, seven, cx, base, 1.0, 1.0)
        return out

    small = SEVEN_SMALL + _breath(t)
    small_h = small * h
    rest_bottom = base + SEVEN_GAP + small_h          # the 7 parked under the line
    if t < FLIP_AT:
        _place(out, six, cx, base, 1.0, 1.0)
        _place(out, seven, cx, rest_bottom, small, 1.0)
        return out

    p = min(1.0, (t - FLIP_AT) / FLIP_LEN)
    e = p * p * p * (p * (p * 6 - 15) + 10)           # smootherstep: slow in, slow out
    # the incoming 7 rises out of the floor and grows into the slot
    _place(out, seven, cx, rest_bottom + (base - rest_bottom) * e,
           small + (1.0 - small) * e, 1.0)
    # the outgoing 6 is pushed up and away, shrinking, until it is gone
    # the 6 is pushed up and aside, shrinks, and hangs there as a ghost
    tt = t - FLIP_AT
    a6 = 1.0 if tt < 0.22 else max(0.0, 1.0 - (tt - 0.22) / 0.52) ** 1.1
    _place(out, six, cx - 0.35 * w * e, base - 0.62 * h * e, 1.0 - 0.45 * e, a6)
    return out


# ---------------------------------------------------------------- frame
def _rule(dst, alpha, p, y):
    if alpha.size == 0 or p <= 0:
        return
    nw = max(1, int(round(alpha.shape[1] * L.SC_RULE)))
    sub = cv2.resize(alpha, (nw, max(1, int(round(alpha.shape[0] * L.SC_RULE)))),
                     interpolation=cv2.INTER_AREA).copy()
    sub[:, int(round(sub.shape[1] * p)):] = 0.0
    L._blit(dst, sub, int(round(W / 2 - nw / 2)), int(round(y)))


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

    L.draw_words(out, st["top"], st["top_words"], TOP_AT, t, x_centre=W / 2, y=TOP_Y, size=L.SC_TOP)
    if t >= RULE_AT:
        _rule(out, st["rule"], L._ease((t - RULE_AT) / 0.50), RULE_Y)
    L.draw_words(out, st["bot"], st["bot_words"], BOT_AT, t, x_centre=W / 2, y=BOT_Y, size=L.SC_BOT)

    fade = L._ease(t / FADE_IN) * (1 - L._ease((t - FADE_OUT[0]) / (FADE_OUT[1] - FADE_OUT[0])))
    return out * fade


def load():
    L.SC_TOP = L.SC_BOT = L.SC_RULE = W / 768.0
    d = np.load(os.path.join(ASSETS, "type.npz"))
    y = np.load(os.path.join(ASSETS, "year.npz"))
    plate = cv2.cvtColor(cv2.imread(os.path.join(ASSETS, "plate30.png")), cv2.COLOR_BGR2RGB)
    return dict(no26=NO26, plate=plate.astype(np.float32), top=d["top"], bot=d["bot"], rule=d["rule"],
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


def video(out, crf=16, t_from=0.0, dur=None):
    import subprocess
    import time
    dur = DUR if dur is None else dur
    st = load()
    ff = os.environ.get("FFMPEG", "ffmpeg")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    n = int(round(dur * FPS))
    t0 = time.time()
    for i in range(n):
        f = np.clip(frame_at(t_from + i / FPS, st), 0, 255).astype(np.uint8)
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
    ap.add_argument("--from", dest="t_from", type=float, default=0.0)
    ap.add_argument("--dur", type=float, default=DUR)
    ap.add_argument("--no26", action="store_true")
    ap.add_argument("--fade", default="")
    a = ap.parse_args()
    NO26 = a.no26
    globals()["NO26"] = a.no26
    if a.fade:
        st_, en_ = (float(v) for v in a.fade.split(","))
        FADE_OUT = (st_, en_)
        globals()["FADE_OUT"] = (st_, en_)
    if a.build:
        build()
    if a.still:
        stills([float(v) for v in a.still.split(",")], a.out)
    if a.video:
        video(a.video, t_from=a.t_from, dur=a.dur)
