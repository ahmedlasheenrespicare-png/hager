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
FLIP_AT = 3.00          # the descent starts once the man and the door have settled
FLIP_LEN = 5.70        # ... and it is spread over the same five and a half seconds
FLIP_LAND = FLIP_AT + FLIP_LEN
BOT_AT = [16.38, 17.75, 19.53]

# platform-safe margins: clear of the top tabs and the bottom caption bar
TOP_Y, RULE_Y, BOT_Y = 200, 1572, 1600

# the poster's "خيال": a mirrored copy under the baseline — squashed, blurred and
# faded. Numbers measured off the poster itself (the floor is +40 luma just under
# the baseline and back to the wall by ~200 px).
REF_SQUASH, REF_A0, REF_TAU, REF_LEN = 0.42, 0.22, 140.0, 200.0
SIX_SRC = os.path.join(ASSETS, "six-source.webp")

NO26 = False

# the man and the door frame he leans on enter from the left edge over 3 s
SLIDE_LEN = 3.00
SLIDE_DX = 600.0

SLOT = (592, 263, 157, 521)          # x, y, w, h of the last digit in the plate
RC_DIGIT = os.path.join(ROOT, "scene", "assets", "fonts", "RobotoCondensed-Regular.ttf")   # OFL


# ---------------------------------------------------------------- assets
def _six_from_source(path, w, h):
    """lift the 6 out of the client's frame (it is already the poster's own
    hand and its aspect matches the slot exactly), and normalise it to the slot"""
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    sub = a[250:1150, 760:1088]
    cream = float(CREAM.mean())
    lum = sub.mean(2)
    m = np.linalg.norm(sub - CREAM, axis=2) < 80
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    wall = float(np.median(lum[~m]))
    alpha = np.clip((lum - wall) / (cream - wall), 0, 1)[y0:y1, x0:x1]
    return cv2.resize(alpha, (w, h), interpolation=cv2.INTER_AREA)


def build():
    poster = np.asarray(Image.open(L.SRC).convert("RGB")).astype(np.float32)
    # start from the 15 s plate: its two type lines are already lifted out, so
    # the screen-space words are never doubled by the poster's own lettering
    base = cv2.cvtColor(cv2.imread(os.path.join(ASSETS, "plate.png")), cv2.COLOR_BGR2RGB).astype(np.float32)
    soft, _ = L._letters_alpha(poster)
    x, y, w, h = SLOT

    seven = soft[y:y + h, x:x + w]
    six = _six_from_source(SIX_SRC, w, h)

    # erase the 7 *and its reflected ghost* on the floor: every row of the
    # column is filled from the wall on either side
    plate = base.copy()
    x0, x1 = x - 14, x + w + 14
    for yy in range(y - 5, y + h + int(REF_LEN) + 30):
        k = np.linspace(0, 1, x1 - x0 + 1).reshape(-1, 1)
        plate[yy, x0:x1 + 1] = base[yy, x0][None, :] * (1 - k) + base[yy, x1][None, :] * k

    cv2.imwrite(os.path.join(ASSETS, "plate30.png"),
                np.clip(plate, 0, 255).astype(np.uint8)[..., ::-1])
    np.savez(os.path.join(ASSETS, "year.npz"), seven=seven, six=six, slot=np.array(SLOT))
    print(f"plate30 · slot {w}x{h} @ ({x},{y}) · six ink {100*(six>0.5).mean():.1f}%")


# ---------------------------------------------------------------- camera
def cam(t):
    """(zoom, centre_y fraction of the scaled plate)"""
    if t < SLIDE_LEN:                    # the camera opens up while he walks in
        k = L._ease(t / SLIDE_LEN)
        z, cy = 1.10 + (1.005 - 1.10) * k, 0.440 + (0.480 - 0.440) * k
    elif t < 10.00:                      # hold the whole poster while the year turns
        z, cy = 1.005, 0.480
    elif t < 13.20:                      # lean on the settled year
        k = L._ease((t - 10.00) / 3.20)
        z, cy = 1.005 + 0.050 * k, 0.480 - 0.015 * k
    elif t < 16.38:
        z, cy = 1.055, 0.465
    elif t < 19.53:
        k = L._ease((t - 16.38) / 3.15)
        z, cy = 1.055 - 0.050 * k, 0.465 + 0.015 * k
    elif t < 28.60:                      # the closing push, onto him
        k = L._ease((t - 19.53) / 9.07)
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


def _blend(dst, arr, x, y, k=1.0):
    h, w = arr.shape
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return
    a = arr[y0 - y:y1 - y, x0 - x:x1 - x][..., None] * k
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + CREAM[None, None, :] * a


def _digit(dst, spr, cx, bottom, scale, alpha):
    """a digit and its خيال: mirrored, squashed, blurred, faded with depth"""
    if scale <= 0.02 or alpha <= 0.01:
        return
    _place(dst, spr, cx, bottom, scale, alpha)
    h, w = spr.shape
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale * REF_SQUASH)))
    r = cv2.resize(spr[::-1], (nw, nh),
                   interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    r = cv2.GaussianBlur(r, (0, 0), max(1.2, 3.0 * scale))
    dy = h * REF_SQUASH * np.arange(nh) / max(1, nh - 1)      # plate px below the baseline
    fall = REF_A0 * np.exp(-dy / REF_TAU) * np.clip((REF_LEN - dy) / 60.0, 0.0, 1.0)
    _blend(dst, r * fall[:, None].astype(np.float32), int(round(cx - nw / 2)),
           int(round(bottom)), alpha)


def year(plate, t, st):
    """the 7 drops in from above the line while the 6 dissolves where it
    stands — a descent and a cross-dissolve, no slot-machine roll"""
    x, y, w, h = SLOT
    cx, base = x + w / 2, y + h
    six, seven = st["six"], st["seven"]
    out = plate.copy()

    if st.get("no26"):                               # always the poster's own year
        _digit(out, seven, cx, base, 1.0, 1.0)
        return out
    if t < FLIP_AT:
        _digit(out, six, cx, base, 1.0, 1.0)
        return out

    p = min(1.0, (t - FLIP_AT) / FLIP_LEN)
    e = p * p * p * (p * (p * 6 - 15) + 10)           # smootherstep: the descent is gradual
    # the 7 comes down from above the line, fading in as it enters
    start = base - 1.15 * h
    a7 = min(1.0, p / 0.28)
    a7 = a7 * a7 * (3 - 2 * a7)
    _digit(out, seven, cx, start + (base - start) * e, 1.0, a7)
    # the 6 dissolves where it stands while the 7 passes over it
    a6 = 1.0 - min(1.0, max(0.0, (p - 0.12) / 0.76)) ** 1.15
    _digit(out, six, cx, base, 1.0 - 0.05 * e, a6)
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


def _slide_dx(t):
    """how far left of its resting place the man+door layer still is"""
    p = min(1.0, max(0.0, t / SLIDE_LEN))
    return -SLIDE_DX * (1.0 - (p * p * (3.0 - 2.0 * p)))   # smoothstep: it settles


def _layer(bg, st, dx):
    """paste the man + door frame over the repaired background"""
    out = bg.copy()
    rgb, al, box = st["man"], st["ma"], st["mbox"]
    x0, y0, x1, y1 = box
    X, Y = int(round(x0 + dx)), int(y0)
    sx, ex = max(0, -X), min(x1 - x0, W - X)
    if ex <= sx:
        return out
    sub, a = rgb[:, sx:ex], al[:, sx:ex]
    reg = out[Y:Y + sub.shape[0], X + sx:X + ex]
    out[Y:Y + sub.shape[0], X + sx:X + ex] = reg * (1 - a[..., None]) + sub
    return out


def frame_at(t, st):
    z, cy = cam(t)
    pl = year(_layer(st["bg"], st, _slide_dx(t)), t, st)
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
    man = np.load(os.path.join(ASSETS, "man.npz"))
    bg = cv2.cvtColor(cv2.imread(os.path.join(ASSETS, "bg.png")), cv2.COLOR_BGR2RGB).astype(np.float32)
    return dict(no26=NO26, plate=plate.astype(np.float32), bg=bg,
                man=man["rgb"].astype(np.float32), ma=man["a"].astype(np.float32),
                mbox=tuple(int(v) for v in man["box"]),
                top=d["top"], bot=d["bot"], rule=d["rule"],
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
