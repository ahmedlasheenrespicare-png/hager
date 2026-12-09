#!/usr/bin/env python3
"""Montage v5 — full-bleed9:16 (no blur bars), dramatic re-order per client:
exterior3s / fast hall+gold logo8s / grills peak10s / tray4s / logo+card4s — applies the Burger Boss analysis:

4-stage story (hook / identity tour / prep tease / product+VFX),
logo-drop hook with impact shake, zoom-through transition, speed
ramping (fast tour + interpolated slow-mo), comic-book flash,
pop-in captions, lightning VFX on the logo, and a fully synthesized
original soundtrack:100 BPM beat synced to the cut grid plus whoosh /
thud / zap / crackle / riser SFX.
"""

import math
import os
import random
import re
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

import arabic_reshaper
from bidi.algorithm import get_display

FF = subprocess.check_output(
    [sys.executable, "-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"],
    text=True,
).strip()

SRC = "uploads/video.mp4"
OUT = "output/montage_jannah_v5.mp4"
BUILD = "build/v5"
W, H = 1080, 1920
FPS = 30
SR = 44100
BPM = 100.0
BEAT = 60.0 / BPM          # 0.6 s — every cut sits on this grid
FOOTAGE_CROP = "crop=1280:635:0:46"
GRADE = "eq=saturation=1.28:contrast=1.07:brightness=0.01"
FONT = "assets/Almarai-ExtraBold.ttf"
LOGO = "assets/logo_gold.png"

# ---------------------------------------------------------------- timeline
# fx: normal | accelzoom | fast<rate> | slow<rate> | comic
#     intro | zoomthru | zap   (PIL-rendered segments)
# ground truth: exterior0-6.2 | logo wall6.2-12.57 | dining12.57-18.43
#               grill+smoke18.43-21.63 | fire/meat21.63-24.17
#               meat close24.17-28.13 | platters28.13-30.87
#               interior30.87-36.3 | logo wall2 36.3-42.13 | card42.13+
# slow segments take src = out*rate + 0.1s so minterpolate fills the tail.
SEGMENTS = [
    # --0:00-0:03 exterior (molokhia drop IS the facade shot) --
    dict(src=(0.6, 1.8),  out=0.6, fx="accelzoom"),   # push toward facade
    dict(src=(19.2, 19.2), out=2.4, fx="intro"),      # MOLokhia drop + thud
    # --0:04-0:11 hall, decor, gold logo — very fast cuts --
    dict(src=(5.5, 5.5),  out=0.6, fx="zoomthru"),    # dive inside
    dict(src=(6.5, 7.46),  out=0.6, fx="fast1.6"),
    dict(src=(8.2, 9.16),  out=0.6, fx="fast1.6"),
    dict(src=(9.8, 10.4),  out=0.6, fx="comic"),      # comic flash
    dict(src=(10.5, 11.46), out=0.6, fx="fast1.6"),
    dict(src=(11.4, 12.36), out=0.6, fx="fast1.6"),
    dict(src=(12.9, 13.86), out=0.6, fx="fast1.6"),
    dict(src=(14.0, 14.96), out=0.6, fx="fast1.6"),   # dining
    dict(src=(935, 935),  out=2.4, fx="signletters"), # GOLD LOGO writes itself
    dict(src=(15.5, 16.46), out=0.6, fx="fast1.6"),
    dict(src=(17.0, 17.96), out=0.6, fx="fast1.6"),
    # --0:12-0:21 grills & fire: the excitement peak --
    dict(src=(18.6, 19.8), out=1.2, fx="normal"),     # grill enters
    dict(src=(19.9, 21.2), out=2.4, fx="slow0.5"),    # slow-mo FIRE
    dict(src=(21.7, 23.0), out=1.2, fx="normal"),     # meat
    dict(src=(23.2, 24.4), out=1.2, fx="normal"),     # meat close
    dict(src=(24.5, 25.8), out=2.4, fx="slow0.5"),    # slow-mo skewer
    dict(src=(25.9, 27.1), out=1.2, fx="normal"),
    dict(src=(27.2, 28.0), out=0.6, fx="normal"),
    # --0:22-0:25 the big grill tray --
    dict(src=(28.14, 29.34), out=1.2, fx="normal"),
    dict(src=(29.4, 30.3),  out=0.6, fx="fast1.5"),
    dict(src=(29.6, 30.9),  out=2.4, fx="slow0.5"),   # hero slow-mo
    # --0:26-0:30 logo + phone + address (no washbasin shot) --
    dict(src=(38.0, 39.2), out=1.2, fx="zap"),        # LIGHTNING on gold logo
    dict(src=(42.3, 47.7), out=3.0, fx="cardfit"),    # contact card (full width)
]

# (first_seg, last_seg, text, size)
WHITE = (255, 255, 255, 255)
STROKE = (15, 12, 8, 255)
TEXTS = [
    (0, 1, "مشويات جنه", 84),
    (10, 10, "السهرة عندنا", 76),
    (13, 14, "شوايات على الفحم", 76),
    (15, 16, "لحوم طازة", 76),
    (17, 18, "كباب على السيخ", 76),
    (20, 22, "صينية المشويات", 76),
]


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-5000:])
        raise SystemExit(f"command failed: {' '.join(cmd[:8])} ...")
    return r


def cum_times():
    out, t = [], 0.0
    for s in SEGMENTS:
        out.append(t)
        t += s["out"]
    return out, round(t, 3)


# ------------------------------------------------------------ PIL helpers
_src_cache = {}


def src_frame(t):
    if t not in _src_cache:
        p = f"{BUILD}/srcframe_{t}.png"
        if not os.path.exists(p):
            run([FF, "-y", "-ss", str(t), "-i", SRC, "-frames:v", "1", p])
        _src_cache[t] = Image.open(p).convert("RGB")
    return _src_cache[t].copy()


def layout_frame(t, x_off=320):
    """Full-bleed 9:16: cover-crop the landscape frame (no blur bars)."""
    im = src_frame(t).crop((x_off, 0, x_off + 640, 720))
    return im.resize((W, H), Image.BICUBIC)


def zoom_crop(im, z, dx=0, dy=0):
    """zoom about center with integer-pixel offset (no black edges if z>1)."""
    w, h = im.size
    zw, zh = round(w * z), round(h * z)
    big = im.resize((zw, zh), Image.BICUBIC)
    x = (zw - w) // 2 + dx
    y = (zh - h) // 2 + dy
    return big.crop((x, y, x + w, y + h))


def encode_frames(frames_dir, out_mp4, n):
    run([
        FF, "-y", "-framerate", str(FPS), "-i", f"{frames_dir}/%04d.png",
        "-frames:v", str(n), "-c:v", "libx264", "-crf", "14",
        "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(FPS), out_mp4,
    ])
    if os.path.getsize(out_mp4) < 20_000:
        raise SystemExit(f"PIL segment empty: {out_mp4}")


def render_intro():
    """Molokhia dish drops onto the exterior and is set in place:
    gravity fall, small plant-squash, flash + camera rumble."""
    d = f"{BUILD}/frames_intro"
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    base = layout_frame(2.6)
    # key the generated dish out of its black background
    raw = Image.open("assets/molokhia_dish.png").convert("RGBA")
    arr = np.array(raw)
    lum = arr[..., :3].max(axis=2).astype(float)
    arr[..., 3] = np.clip((lum - 16) * (255.0 / 46.0), 0, 255).astype(np.uint8)
    dish0 = Image.fromarray(arr)
    dish0 = dish0.crop(dish0.getbbox())
    dw = 720
    dh = round(dw * dish0.size[1] / dish0.size[0])
    dish0 = dish0.resize((dw, dh), Image.BICUBIC)
    y_land = 740
    n = int(2.4 * FPS)
    for i in range(n):
        t = i / FPS
        z = 1.02 + 0.03 * (t / 2.4)
        if t >= 1.5:
            dt = t - 1.5
            z += 0.02 * math.exp(-5 * dt) * abs(math.sin(dt * 40))
        frame = zoom_crop(base, z)
        if t < 1.5:
            p = t / 1.5
            y = -560 + (y_land + 560) * p * p
            ang = -6 * (1 - p)
            sx = sy = 1.0
        else:
            dt = t - 1.5
            y = y_land + 9 * math.exp(-5 * dt) * abs(math.sin(dt * 9))
            ang = 0.0
            if dt < 0.09:
                sy, sx = 0.94, 1.06
            elif dt < 0.24:
                k = (dt - 0.09) / 0.15
                sy, sx = 0.94 + 0.06 * k, 1.06 - 0.06 * k
            else:
                sy = sx = 1.0
        spr = dish0.resize((max(1, round(dw * sx)), max(1, round(dh * sy))), Image.BICUBIC)
        if abs(ang) > 0.05:
            spr = spr.rotate(ang, expand=True, resample=Image.BICUBIC)
        x = (W - spr.size[0]) // 2
        frame.paste(spr, (x, round(y)), spr)
        if 1.5 <= t < 1.66:
            a = 0.9 * (1 - (t - 1.5) / 0.16)
            frame = Image.blend(frame, Image.new("RGB", (W, H), (255, 255, 255)), a)
        frame.save(f"{d}/{i:04d}.png")
    encode_frames(d, f"{BUILD}/intro.mp4", n)


def render_zoomthru():
    """Accelerating dive into the doorway: zoom + motion blur + white blowout."""
    d = f"{BUILD}/frames_zoom"
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    base = layout_frame(5.5)
    n = int(0.6 * FPS)
    for i in range(n):
        p = i / (n - 1)
        z = 1.02 + 3.8 * (p ** 2.2)
        frame = zoom_crop(base, z)
        r = 1 + 30 * (p ** 3)
        frame = frame.filter(ImageFilter.GaussianBlur(r))
        if p > 0.74:
            a = 0.96 * ((p - 0.74) / 0.26) ** 1.4
            frame = Image.blend(frame, Image.new("RGB", (W, H), (255, 255, 255)), a)
        frame.save(f"{d}/{i:04d}.png")
    encode_frames(d, f"{BUILD}/zoomthru.mp4", n)


def _bolt(x0, y0, x1, y1, seed, steps=11):
    rng = random.Random(seed)
    pts = [(x0, y0)]
    for i in range(1, steps):
        p = i / steps
        x = x0 + (x1 - x0) * p + rng.uniform(-58, 58) * (0.4 + p)
        y = y0 + (y1 - y0) * p + rng.uniform(-22, 22)
        pts.append((x, y))
    pts.append((x1, y1))
    return pts


def render_zap():
    """Lightning strikes the logo: glow bolts, flicker, camera rumble."""
    d = f"{BUILD}/frames_zap"
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    base = layout_frame(39.3)
    logo_box = (300, 800, 780, 1010)                # roughly the wall logo area
    strikes = [(0.20, 0.36, 1), (0.55, 0.67, 2), (0.83, 0.99, 3)]
    n = int(1.2 * FPS)
    for i in range(n):
        t = i / FPS
        z = 1.03 + 0.03 * (t / 1.2)
        active = next((s for s in strikes if s[0] <= t < s[1]), None)
        if active:
            dt = t - active[0]
            z += 0.018 * math.exp(-6 * dt) * abs(math.sin(dt * 46))
        frame = zoom_crop(base, z)
        if active:
            seed = active[2] * 17
            bolts = [
                _bolt(330, -20, 470, 900, seed),
                _bolt(760, -20, 640, 940, seed + 5),
                _bolt(560, -20, 545, 860, seed + 9),
            ]
            glow = Image.new("RGB", (W, H), (0, 0, 0))
            gd = ImageDraw.Draw(glow)
            for b in bolts:
                gd.line(b, fill=(255, 235, 120), width=9, joint="curve")
                mid = b[len(b) // 2]
                gd.line([mid, (mid[0] + random.Random(seed).randint(-90, 90),
                               mid[1] + 130)],
                        fill=(255, 235, 120), width=6)
            glow = glow.filter(ImageFilter.GaussianBlur(7))
            core = Image.new("RGB", (W, H), (0, 0, 0))
            cd = ImageDraw.Draw(core)
            for b in bolts:
                cd.line(b, fill=(255, 255, 245), width=3, joint="curve")
            core = core.filter(ImageFilter.GaussianBlur(1.5))
            frame = ImageChops.screen(frame, glow)
            frame = ImageChops.screen(frame, core)
            # electric haze around the logo
            haze = Image.new("RGB", (W, H), (0, 0, 0))
            ImageDraw.Draw(haze).ellipse(logo_box, fill=(70, 60, 15))
            haze = haze.filter(ImageFilter.GaussianBlur(45))
            frame = ImageChops.screen(frame, haze)
            frame = ImageEnhance.Brightness(frame).enhance(
                1.0 + 0.30 * (0.5 + 0.5 * math.sin(t * 90)))
        frame.save(f"{d}/{i:04d}.png")
    encode_frames(d, f"{BUILD}/zap.mp4", n)


# ------------------------------------------------------------- clip build
SIGN_T = 35.3
SIGN_BOX = (920, 358, 1230, 448)          # existing gold letters, source px


def _sign_text_image(text, max_w, max_h):
    """Gold Arabic word rendered to RGBA, fitted into max_w x max_h."""
    shaped = get_display(arabic_reshaper.reshape(text))
    probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    fnt = ImageFont.truetype(FONT, 80)
    bb = probe.textbbox((0, 0), shaped, font=fnt, stroke_width=4)
    tw, th = max(1, bb[2] - bb[0]), max(1, bb[3] - bb[1])
    scale = min(max_w / tw, max_h / th, 1.0)
    size = max(12, int(80 * scale))
    fnt = ImageFont.truetype(FONT, size)
    bb = probe.textbbox((0, 0), shaped, font=fnt, stroke_width=4)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    img = Image.new("RGBA", (tw + 24, th + 24), (0, 0, 0, 0))
    dd = ImageDraw.Draw(img)
    dd.text((12 - bb[0], 12 - bb[1]), shaped, font=fnt,
            fill=(224, 178, 98, 255), stroke_width=4,
            stroke_fill=(32, 24, 10, 255))
    return img.crop(img.getbbox())


def render_sign_letters():
    """Hold on the interior wall sign: cover the old letters with a soft
    wall patch, then install مـشويات جـنه right-to-left, letter group by
    letter group, with a glow edge — like the reference's sign writes."""
    d = f"{BUILD}/frames_sign"
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    base = layout_frame(SIGN_T, x_off=640)     # sign sits in the right half
    sx0, sy0, sx1, sy1 = SIGN_BOX
    k = W / 640.0
    bx0, bx1 = (sx0 - 640) * k, (sx1 - 640) * k
    by0, by1 = sy0 * (H / 720.0), sy1 * (H / 720.0)
    pad = 16
    wall = base.crop((int(bx0) - 36, int(by0) + 8,
                      int(bx0) - 10, int(by1) - 8)).resize((1, 1)).getpixel((0, 0))
    txt = _sign_text_image("مشويات جنه",
                           int(bx1 - bx0) - 26, int(by1 - by0) - 16)
    n = int(2.4 * FPS)
    cx, cy = W / 2, H / 2
    for i in range(n):
        t = i / FPS
        z = 1.015 + 0.04 * (t / 2.4)
        frame = zoom_crop(base, z)
        px0 = cx + (bx0 - pad - cx) * z
        px1 = cx + (bx1 + pad - cx) * z
        py0 = cy + (by0 - pad - cy) * z
        py1 = cy + (by1 + pad - cy) * z
        pw, ph = max(2, int(px1 - px0)), max(2, int(py1 - py0))
        mask = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            (5, 5, pw - 5, ph - 5), radius=12, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(3))
        frame.paste(Image.new("RGB", (pw, ph), wall),
                    (int(px0), int(py0)), mask)
        # plaque edge: dark outline + soft top highlight
        pd = ImageDraw.Draw(frame)
        dark = tuple(int(c * 0.55) for c in wall)
        light = tuple(min(255, int(c * 1.35 + 28)) for c in wall)
        rx0, ry0, rx1, ry1 = int(px0) + 3, int(py0) + 3, int(px0) + pw - 3, int(py0) + ph - 3
        pd.rounded_rectangle((rx0, ry0, rx1, ry1), radius=10,
                             outline=dark, width=2)
        pd.line([(rx0 + 8, ry0 + 3), (rx1 - 8, ry0 + 3)], fill=light, width=1)
        p = min(1.0, max(0.0, (t - 0.18) / 1.6))
        if p > 0:
            tw, th = txt.size
            keep = max(1, int(round(tw * p)))
            piece = txt.crop((tw - keep, 0, tw, th))
            gx = int(round(cx + (bx1 - 12 - cx) * z)) - keep
            gy = int(round(cy + ((by0 + by1) / 2 - th / 2 - cy) * z))
            frame.paste(piece, (gx, gy), piece)
            if p < 1:
                ImageDraw.Draw(frame).line(
                    [(gx, gy + 4), (gx, gy + th - 4)],
                    fill=(255, 236, 150), width=3)
        frame.save(f"{d}/{i:04d}.png")
    encode_frames(d, f"{BUILD}/signletters.mp4", n)


def speed_part(fx):
    if fx.startswith("fast"):
        r = float(fx[4:])
        return f"setpts=PTS/{r},fps={FPS}"
    if fx.startswith("slow"):
        r = float(fx[4:])
        return (f"setpts=PTS/{r},"
                f"minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:"
                f"me_mode=bidir:vsbmc=1")
    return None


def zoom_expr(fx, dur, idx):
    if fx == "accelzoom":
        return f"(1+0.10*(t/{dur})*(t/{dur}))"
    if idx % 2 == 0:
        return f"(1+0.06*t/{dur})"
    return f"(1.06-0.06*t/{dur})"


def build_video_clip(i, seg):
    fx = seg["fx"]
    path = f"{BUILD}/clip_{i:02d}.mp4"
    if fx in ("intro", "zoomthru", "zap", "signletters"):
        src = f"{BUILD}/{fx}.mp4"
        run([FF, "-y", "-i", src, "-vf", "eq=saturation=1.06",
             "-c:v", "libx264", "-crf", "14", "-preset", "veryfast",
             "-pix_fmt", "yuv420p", "-r", str(FPS), "-an", path])
        if os.path.getsize(path) < 20_000:
            raise SystemExit(f"clip {i} empty")
        return path

    s, e = seg["src"]
    dur_src = round(e - s, 3)
    if fx == "cardfit":
        # contact card: contain full width (dark bg blends with the pad)
        chain = (
            f"[0:v]trim=start={s}:end={e},setpts=PTS-STARTPTS,"
            f"scale={W}:{H}:force_original_aspect_ratio=decrease:flags=bicubic,"
            f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:black,{GRADE},format=yuv420p[v]"
        )
        run([FF, "-y", "-i", SRC, "-filter_complex", chain, "-map", "[v]",
             "-t", str(seg["out"]), "-r", str(FPS),
             "-c:v", "libx264", "-crf", "14", "-preset", "veryfast",
             "-pix_fmt", "yuv420p", "-an", path])
        if os.path.getsize(path) < 20_000:
            raise SystemExit(f"clip {i} empty (cardfit)")
        return path
    z = zoom_expr(fx, dur_src, i)
    base = (
        f"[0:v]trim=start={s}:end={e},setpts=PTS-STARTPTS,"
        f"scale=1080:1920:force_original_aspect_ratio=increase:flags=bicubic,"
        f"crop={W}:{H},{GRADE},"
        f"scale=w='1080*{z}':h='1920*{z}':eval=frame,"
        f"crop={W}:{H}:(iw-{W})/2:(ih-{H})/2"
    )
    if fx == "comic":
        chain = (
            base + "[c0];"
            "[c0]split[a][b];"
            "[a]trim=0:0.4,setpts=PTS-STARTPTS,"
            "edgedetect=mode=colormix,eq=saturation=1.9:contrast=1.15[ca];"
            "[b]trim=0.4,setpts=PTS-STARTPTS[cb];"
            "[ca][cb]concat=n=2:v=1:a=0,format=yuv420p[v]"
        )
        dur_out = seg["out"]
    else:
        sp = speed_part(fx)
        tail = f",{sp}" if sp else ""
        chain = base + f"{tail},format=yuv420p[v]"
        dur_out = seg["out"]

    run([
        FF, "-y", "-i", SRC, "-filter_complex", chain, "-map", "[v]",
        "-t", str(dur_out), "-r", str(FPS),
        "-c:v", "libx264", "-crf", "14", "-preset", "veryfast",
        "-pix_fmt", "yuv420p", "-an", path,
    ])
    if os.path.getsize(path) < 20_000:
        raise SystemExit(f"clip {i} empty ({fx})")
    return path


# ----------------------------------------------------------- captions
def render_band(text, size, path):
    font = ImageFont.truetype(FONT, size)
    shaped = get_display(arabic_reshaper.reshape(text))
    im = Image.new("RGBA", (W, 320), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    sw = max(4, size // 12)
    bbox = d.textbbox((0, 0), shaped, font=font, stroke_width=sw)
    x = (W - (bbox[2] - bbox[0])) / 2 - bbox[0]
    d.text((x, 160), shaped, font=font, fill=WHITE,
           stroke_width=sw, stroke_fill=STROKE, anchor="lm")
    im.save(path)


# ------------------------------------------------------------- audio
def _env(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def _movavg(x, k):
    if k < 2:
        return x
    ker = np.ones(k) / k
    return np.convolve(x, ker, mode="same")


def synth_kick():
    n = int(0.30 * SR)
    t = np.arange(n) / SR
    f = 45 + 130 * np.exp(-t / 0.030)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * _env(n, 0.085)
    click = np.random.default_rng(1).standard_normal(n) * _env(n, 0.004) * 0.35
    return body + click


def synth_clap():
    rng = np.random.default_rng(2)
    n = int(0.22 * SR)
    out = np.zeros(n)
    for k, off in enumerate((0.0, 0.010, 0.020)):
        o = int(off * SR)
        seg = rng.standard_normal(n - o) * _env(n - o, 0.045 if k < 2 else 0.10)
        out[o:] += seg * (0.7 if k < 2 else 1.0)
    out -= _movavg(out, 4)          # crude high-pass
    return out * 0.8


def synth_hat():
    rng = np.random.default_rng(3)
    n = int(0.06 * SR)
    x = rng.standard_normal(n) * _env(n, 0.012)
    x -= _movavg(x, 3)
    return x * 0.5


def synth_bass(freq, dur=0.24):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = (freq * t) % 1.0
    saw = 2 * ph - 1
    saw = _movavg(saw, 10)                       # low-pass-ish
    env = np.minimum(1, np.arange(n) / (0.006 * SR)) * _env(n, 0.16)
    return saw * env


def synth_whoosh(dur=0.65, rise=False):
    rng = np.random.default_rng(4)
    n = int(dur * SR)
    x = rng.standard_normal(n)
    blocks = 6
    out = np.zeros(n)
    step = n // blocks
    for b in range(blocks):
        a, z = b * step, min(n, (b + 1) * step)
        k = int(4 + (40 if not rise else 34) * (b / (blocks - 1)) ** 1.5)
        out[a:z] = _movavg(x[a:z], k)
    env = np.linspace(0, 1, n) ** 1.4 if rise else (
        np.minimum(1, np.arange(n) / (0.16 * SR)) * _env(n, 0.30))
    return out * env * 2.2


def synth_thud():
    rng = np.random.default_rng(5)
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 30 + 45 * np.exp(-t / 0.10)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * _env(n, 0.16)
    rumble = _movavg(rng.standard_normal(n), 40) * _env(n, 0.10) * 0.8
    return body * 1.2 + rumble


def synth_zap(dur=0.40):
    rng = np.random.default_rng(6)
    n = int(dur * SR)
    out = np.zeros(n)
    for _ in range(6):
        o = rng.integers(0, max(1, n - int(0.05 * SR)))
        m = int(rng.uniform(0.015, 0.05) * SR)
        m = min(m, n - o)
        burst = rng.standard_normal(m)
        burst -= _movavg(burst, 3)
        out[o:o + m] += burst * _env(m, 0.010)
    gate = (np.sin(2 * np.pi * 700 * np.arange(n) / SR) > 0).astype(float)
    gate *= _env(n, 0.05) * (np.abs(rng.standard_normal(n)) > 0.6)
    out += gate * 0.5
    return out * 1.4


def synth_riser(dur=2.4):
    rng = np.random.default_rng(7)
    n = int(dur * SR)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    blocks = 10
    step = n // blocks
    for b in range(blocks):
        a, z = b * step, min(n, (b + 1) * step)
        k = max(2, int(30 - 27 * b / (blocks - 1)))
        out[a:z] = _movavg(x[a:z], k)
    t = np.arange(n) / SR
    sweep = np.sin(2 * np.pi * np.cumsum(220 + 700 * (t / dur) ** 2) / SR)
    env = (np.arange(n) / n) ** 1.6
    return (out * 2.0 + sweep * 0.35) * env


def synth_impact():
    a, b = synth_thud() * 1.3, synth_kick() * 1.2
    n = max(len(a), len(b))
    out = np.zeros(n)
    out[: len(a)] += a
    out[: len(b)] += b
    return out


def crackle_bed(dur, seed=8):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    out = np.zeros(n)
    rate = 26
    count = int(dur * rate)
    for _ in range(count):
        o = rng.integers(0, max(1, n - int(0.06 * SR)))
        m = int(rng.uniform(0.01, 0.05) * SR)
        m = min(m, n - o)
        pop = rng.standard_normal(m) * _env(m, 0.008)
        pop -= _movavg(pop, 4)
        out[o:o + m] += pop * rng.uniform(0.4, 1.0)
    # soft fire bed
    bed = _movavg(rng.standard_normal(n), 30) * 0.35
    bed -= _movavg(bed, 90)
    return out * 1.5 + bed


def add(buf, sig, at, gain=1.0):
    o = int(at * SR)
    if o >= len(buf):
        return
    m = min(len(sig), len(buf) - o)
    if m > 0:
        buf[o:o + m] += sig[:m] * gain


def build_audio(total, times):
    n = int((total + 0.5) * SR)
    music = np.zeros(n)
    sfx = np.zeros(n)
    kick, clap, hat = synth_kick(), synth_clap(), synth_hat()
    roots = [73.42, 73.42, 98.00, 87.31]          # D D G F
    n_beats = int(math.ceil(total / BEAT))
    for b in range(n_beats):
        t = b * BEAT
        add(music, kick, t, 0.95 if b % 4 == 0 else 0.8)
        if b % 4 in (1, 3):
            add(music, clap, t, 0.5)
        add(music, hat, t + BEAT / 2, 0.35)
        if b % 2 == 0:
            add(music, synth_bass(roots[(b // 4) % 4]), t, 0.5)

    intro_i = times[1]
    add(sfx, synth_thud(), intro_i + 1.5, 1.0)              # molokhia lands
    add(sfx, synth_whoosh(), times[2], 0.8)                 # zoom-through
    add(sfx, synth_whoosh(), times[10], 0.7)                # into the gold logo
    add(sfx, synth_whoosh(), times[13], 0.9)                # into the grills
    add(sfx, crackle_bed(times[20] - times[13]), times[13], 0.5)
    for k in range(10):                                     # sign letters land
        add(sfx, synth_hat(), times[10] + 0.18 + k * 0.17, 0.25)
    zap_t = times[23]
    add(sfx, synth_riser(times[23] - times[22]), times[22], 0.55)  # riser over the tray
    for off in (0.20, 0.55, 0.83):                          # synced to bolts
        add(sfx, synth_zap(), zap_t + off, 0.9)
    add(sfx, synth_impact(), zap_t, 1.0)                    # logo hit

    mix = music * 0.50 + sfx * 0.85
    mix = mix[: int(total * SR)]
    # gentle fade in/out
    fi = int(0.08 * SR)
    mix[:fi] *= np.linspace(0, 1, fi)
    fo = int(1.2 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)
    peak = np.max(np.abs(mix)) or 1.0
    mix = mix / peak * 0.92
    stereo = np.stack([mix, mix], axis=1)
    pcm = (stereo * 32767).astype(np.int16)
    import wave
    with wave.open(f"{BUILD}/track.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ----------------------------------------------------------------- main
def main():
    shutil.rmtree(BUILD, ignore_errors=True)
    os.makedirs(BUILD, exist_ok=True)
    os.makedirs("output", exist_ok=True)

    times, total = cum_times()
    print(f"timeline: {len(SEGMENTS)} segments, {total}s")

    print("rendering PIL VFX segments...")
    render_intro()
    render_zoomthru()
    render_zap()
    render_sign_letters()

    print("synthesizing soundtrack...")
    build_audio(total, times)

    print("building clips...")
    paths = []
    for i, seg in enumerate(SEGMENTS):
        print(f"  {i+1:02d}/{len(SEGMENTS)} {seg['fx']:10s} [{seg['src']}]")
        paths.append(build_video_clip(i, seg))

    with open(f"{BUILD}/list.txt", "w") as f:
        for p in paths:
            f.write(f"file '{os.path.abspath(p)}'\n")
    run([FF, "-y", "-f", "concat", "-safe", "0", "-i", f"{BUILD}/list.txt",
         "-c", "copy", f"{BUILD}/base.mp4"])

    probe = subprocess.run([FF, "-i", f"{BUILD}/base.mp4"],
                           capture_output=True, text=True).stderr
    m = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", probe)
    got = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    if abs(got - total) > 0.2:
        raise SystemExit(f"base {got}s != {total}s")
    print(f"base validated: {got}s")

    # captions with pop-in + soundtrack
    inputs = ["-y", "-i", f"{BUILD}/base.mp4"]
    for j, (a, b, txt, size) in enumerate(TEXTS):
        band = f"{BUILD}/band_{j}.png"
        render_band(txt, size, band)
        inputs += ["-loop", "1", "-t", str(total), "-i", band]
    inputs += ["-i", f"{BUILD}/track.wav"]

    parts, prev = [], "[0:v]"
    for j, (a, b, txt, size) in enumerate(TEXTS):
        st = round(times[a] + 0.05, 2)
        en = round(times[b] + SEGMENTS[b]["out"] - 0.05, 2)
        k = j + 1
        nxt = f"[o{j}]" if j < len(TEXTS) - 1 else "[vtxt]"
        parts.append(
            f"[{k}:v]scale=w='1080*(0.7+0.3*min(1\\,t/0.28))':h=-2:"
            f"eval=frame,format=rgba[sk{j}];"
            f"{prev}[sk{j}]overlay=x='(W-w)/2':y='H-h-360':"
            f"enable='between(t,{st},{en})'{nxt}"
        )
        prev = nxt
    fc = ";".join(parts) + ";[vtxt]format=yuv420p[vf]"

    a_idx = len(TEXTS) + 1
    run([
        FF, *inputs,
        "-filter_complex", fc,
        "-map", "[vf]", "-map", f"{a_idx}:a",
        "-c:v", "libx264", "-crf", "18", "-preset", "medium",
        "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k", "-shortest", OUT,
    ])
    print("done:", OUT)


if __name__ == "__main__":
    main()
