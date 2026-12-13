#!/usr/bin/env python3
"""«THANK YOU FOR THE LESSONS» — the type of the poster arrives on the music.

The poster's two type lines are lifted out of the plate (the wall behind them
is flat, so the fill is clean), then re-drawn in screen space: the top line
lands word by word on the track's onsets while the camera pulls back out of
the 2027, the rule draws itself, and A NEW BEGINNING types in. The photo is
never graded or tinted — it is only ever moved.
"""
import argparse
import math
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ASSETS = os.path.join(ROOT, "scene", "assets", "p27-lessons")
SRC = os.path.join(ASSETS, "poster.png")
MUSIC = os.path.join(ASSETS, "music.m4a")

W, H = 1080, 1920
FPS = 60
DUR = 15.0
CREAM = np.array([244.0, 227.0, 194.0])
MUSIC_IN = 12.0                      # where the 15 s cut starts in the track
BLACK = np.zeros((H, W, 3), np.float32)

# onsets of the music, already shifted to film time (measured, 25 ms envelope)
TOP_WORDS = ["THANK", "YOU", "FOR", "THE", "LESSONS"]
TOP_AT = [2.75, 3.58, 3.95, 4.38, 5.75]
BOT_WORDS = ["A", "NEW", "BEGINNING"]
BOT_AT = [8.30, 9.90, 10.30]
RULE_AT = 7.53


# ---------------------------------------------------------------- assets
def _letters_alpha(poster):
    d = np.linalg.norm(poster - CREAM, axis=2)
    return np.clip(1.0 - (d - 25.0) / 45.0, 0, 1), d


def _fill_rows(img, mask_soft, y0, y1):
    """these two bands are flat wall: anything clearly brighter than the row's
    own median is type (letters, rule, their glow) — replace it with the wall"""
    out = img.copy()
    for y in range(y0, y1):
        luma = out[y].mean(1)
        bg = float(np.median(luma))
        hot = luma > bg + 7.0
        if hot.sum() < 3:
            continue
        clean = out[y][~hot]
        if len(clean) < 20:
            continue
        out[y][hot] = np.median(clean, axis=0)
    return out


def split_words(alpha, n):
    """the n words of a line: cut the n-1 widest gaps between letter runs"""
    cols = (alpha.max(0) > 0.12).astype(np.uint8)
    runs, s = [], None
    for x, v in enumerate(cols):
        if v and s is None:
            s = x
        if not v and s is not None:
            runs.append((s, x))
            s = None
    if s is not None:
        runs.append((s, len(cols)))
    gaps = sorted(((runs[i + 1][0] - runs[i][1], i) for i in range(len(runs) - 1)),
                  reverse=True)[:max(0, n - 1)]
    cuts = sorted(i for _, i in gaps)
    out, start = [], 0
    for c in cuts:
        out.append((runs[start][0], runs[c][1]))
        start = c + 1
    out.append((runs[start][0], runs[-1][1]))
    return out


def _split_runs(alpha, gap):
    cols = (alpha.max(0) > 0.12).astype(np.uint8)
    runs, s = [], None
    for x, v in enumerate(cols):
        if v and s is None:
            s = x
        if not v and s is not None:
            runs.append((s, x))
            s = None
    if s is not None:
        runs.append((s, len(cols)))
    out = []
    for a, b in runs:
        if out and a - out[-1][1] < gap:
            out[-1] = (out[-1][0], b)
        else:
            out.append((a, b))
    return out


def build():
    os.makedirs(ASSETS, exist_ok=True)
    poster = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
    ph, pw = poster.shape[:2]
    soft, d = _letters_alpha(poster)

    top_mask = np.zeros_like(soft)
    bot_mask = np.zeros_like(soft)
    top_mask[38:100] = soft[38:100]
    bot_mask[1490:1600] = soft[1490:1600]

    plate = _fill_rows(poster, top_mask, 40, 98)
    plate = _fill_rows(plate, bot_mask, 1490, 1598)
    plate = _fill_rows(plate, top_mask, 40, 98)

    cv2.imwrite(os.path.join(ASSETS, "plate.png"), np.clip(plate, 0, 255).astype(np.uint8)[..., ::-1])

    def sprite(mask):
        ys, xs = np.where(mask > 0.10)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        return mask[y0:y1, x0:x1].astype(np.float32), (x0, y0)

    top_a, top_off = sprite(top_mask)
    bot_a, bot_off = sprite(bot_mask)
    # split the bottom block: the thin rule on top, the words underneath
    rule_rows = []
    for y in range(bot_a.shape[0]):
        xs = np.where(bot_a[y] > 0.5)[0]
        if len(xs) == 0:
            continue
        runs = 1 + int((np.diff(xs) > 1).sum())
        if runs == 1 and xs.max() - xs.min() > 100:      # the rule is one run
            rule_rows.append(y)
    cut = (max(rule_rows) + 3) if rule_rows else 0
    rule_a = bot_a[:cut]
    text_a = bot_a[cut:]
    np.savez(os.path.join(ASSETS, "type.npz"),
             top=top_a, bot=text_a, rule=rule_a,
             top_off=np.array(top_off), bot_off=np.array((bot_off[0], bot_off[1] + cut)))
    print(f"plate {pw}x{ph} · top sprite {top_a.shape} · bottom {text_a.shape} · rule {rule_a.shape}")


# ---------------------------------------------------------------- camera
def _plate():
    p = cv2.imread(os.path.join(ASSETS, "plate.png"))
    return cv2.cvtColor(p, cv2.COLOR_BGR2RGB).astype(np.float32)


def cam(t):
    """(zoom, centre_y fraction of the scaled plate)"""
    if t < 1.20:
        z, cy = 1.28, 0.300
    elif t < 3.60:
        k = (t - 1.20) / 2.40
        z, cy = 1.28 + (1.10 - 1.28) * _ease(k), 0.300 + (0.430 - 0.300) * _ease(k)
    elif t < 6.00:
        k = (t - 3.60) / 2.40
        z, cy = 1.10 + (1.02 - 1.10) * _ease(k), 0.430 + (0.480 - 0.430) * _ease(k)
    elif t < 10.30:
        k = (t - 6.00) / 4.30
        z, cy = 1.02 - 0.02 * _ease(k), 0.480
    elif t < 13.10:
        k = (t - 10.30) / 2.80
        z, cy = 1.00 + 0.004 * _ease(k), 0.480
    else:
        z, cy = 1.004, 0.480
    return z, cy


def _ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def frame_at(t, plate, typ):
    z, cy = cam(t)
    sc = (W / plate.shape[1]) * z
    big = cv2.resize(plate, (int(round(plate.shape[1] * sc)), int(round(plate.shape[0] * sc))),
                     interpolation=cv2.INTER_AREA if sc < 1.0 else cv2.INTER_CUBIC)
    bh, bw = big.shape[:2]
    x0 = max(0, min(bw - W, int(round(bw * 0.5 - W / 2))))
    y0 = max(0, min(bh - H, int(round(bh * cy - H / 2))))
    out = big[y0:y0 + H, x0:x0 + W].copy()

    draw_words(out, typ["top"], typ["top_words"], typ["top_at"], t,
               x_centre=W / 2, y=112, size=SC_TOP)
    if t >= RULE_AT:
        p = _ease((t - RULE_AT) / 0.40)
        draw_rule(out, typ["rule"], p)
    draw_words(out, typ["bot"], typ["bot_words"], typ["bot_at"], t,
               x_centre=W / 2, y=1740, size=SC_BOT)

    # fade up at the head and out at the tail
    a = _ease(t / 0.55) * (1 - _ease((t - 14.15) / 0.80))
    return out * a


SC_TOP = 0.0       # filled in by load()
SC_BOT = 0.0
SC_RULE = 0.0


def load():
    global SC_TOP, SC_BOT, SC_RULE
    d = np.load(os.path.join(ASSETS, "type.npz"))
    top, bot, rule = d["top"], d["bot"], d["rule"]
    # word split: gaps between words are much wider than inside a word
    tw = split_words(top, len(TOP_WORDS))
    bw = split_words(bot, len(BOT_WORDS))
    sc = W / 768.0
    SC_TOP, SC_BOT, SC_RULE = sc, sc, sc
    return dict(plate=_plate(), top=top, bot=bot, rule=rule,
                top_words=tw, bot_words=bw,
                top_at=TOP_AT, bot_at=BOT_AT,
                top_off=d["top_off"], bot_off=d["bot_off"])


def _blit(dst, alpha, x, y, k=1.0):
    h, w = alpha.shape
    ys0, xs0 = max(0, y), max(0, x)
    ys1, xs1 = min(H, y + h), min(W, x + w)
    if ys1 <= ys0 or xs1 <= xs0:
        return
    a = alpha[ys0 - y:ys1 - y, xs0 - x:xs1 - x][..., None] * k
    dst[ys0:ys1, xs0:xs1] = dst[ys0:ys1, xs0:xs1] * (1 - a) + CREAM[None, None, :] * a


def draw_words(dst, alpha, words, times, t, x_centre, y, size):
    if not words:
        return
    total = alpha.shape[1] * size
    x0 = x_centre - total / 2
    for (a, b), t0 in zip(words, times):
        p = (t - t0) / 0.34                       # 0.34 s entrance
        if p <= 0:
            continue
        p = min(1.0, p)
        e = 1 - (1 - p) ** 3                      # ease-out
        dy = -46 * (1 - e)
        sub = alpha[:, a:b]
        nw, nh = max(1, int(round((b - a) * size))), max(1, int(round(sub.shape[0] * size)))
        sub = cv2.resize(sub, (nw, nh), interpolation=cv2.INTER_AREA)
        _blit(dst, sub, int(round(x0 + a * size)), int(round(y + dy)), k=e)


def draw_rule(dst, alpha, p):
    if alpha.size == 0 or p <= 0:
        return
    nw = max(1, int(round(alpha.shape[1] * SC_RULE)))
    sub = cv2.resize(alpha, (nw, max(1, int(round(alpha.shape[0] * SC_RULE)))),
                     interpolation=cv2.INTER_AREA)
    sub = sub.copy()
    cut = int(round(sub.shape[1] * p))
    sub[:, cut:] = 0.0
    _blit(dst, sub, int(round(W / 2 - nw / 2)), int(round(1712)))


# ---------------------------------------------------------------- render
def stills(times, outdir):
    os.makedirs(outdir, exist_ok=True)
    st = load()
    for t in times:
        f = np.clip(frame_at(t, st["plate"], st), 0, 255).astype(np.uint8)
        p = os.path.join(outdir, f"p_{t:05.2f}.png")
        cv2.imwrite(p, f[..., ::-1])
        print("·", p)


def video(out, crf=16):
    st = load()
    ff = os.environ.get("FFMPEG", "ffmpeg")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                         stderr=subprocess.DEVNULL)
    n = int(round(DUR * FPS))
    import time
    t0 = time.time()
    for i in range(n):
        f = np.clip(frame_at(i / FPS, st["plate"], st), 0, 255).astype(np.uint8)
        p.stdin.write(f.tobytes())
        if i % 120 == 0 or i == n - 1:
            el = time.time() - t0
            print(f"{i}/{n}  {el:5.0f}s", flush=True)
    p.stdin.close()
    p.wait()
    print("done", out, flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true")
    ap.add_argument("--still", default="")
    ap.add_argument("--out", default="/tmp/p27")
    ap.add_argument("--video", default="")
    a = ap.parse_args()
    if a.build:
        build()
    if a.still:
        stills([float(v) for v in a.still.split(",")], a.out)
    if a.video:
        video(a.video)
