#!/usr/bin/env python3
"""Rebuild the Burger Boss reference as a re-montage using this
pipeline:4-stage structure, beat-grid cuts (100 BPM), speed ramps,
zoom punches, lightning VFX on the neon finale, and a synthesized
soundtrack (thud on burger impact, whooshes, crackle, zap, riser).
Source is the reference video itself — its own audio is not reused.
"""

import math
import os
import random
import re
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

from build_montage_v2 import (
    FF, SR, run,
    synth_kick, synth_clap, synth_hat, synth_bass, synth_whoosh,
    synth_thud, synth_zap, synth_riser, synth_impact, crackle_bed, add,
)

SRC = "uploads/reference.mp4"
OUT = "output/montage_ref_remix.mp4"
BUILD = "build/ref"
W, H = 1080, 1920
FPS = 30
GRADE = "eq=saturation=1.25:contrast=1.06"

# (fx, (src_start, src_end), out_duration)
# ground truth: opening drop0-8 | interior8-11 | comic strobe11.5-12.5
# | signs13-16 | grill16-19.7 | fire19.7-20.6 | cooking20.6-29.7
# | staff29.7-32 | menu names34-38 | lightning38-39.7 | fries39.7-40.7
# | neon sign40.7-41.7 | bag41.7-42.7 | neon logo42.7-43.7 | tiktok43.7+
SEGMENTS = [
    ("accelzoom", (0.0, 2.4), 1.8),    # hook: exterior + burger drop
    ("accelzoom", (2.4, 4.8), 1.8),    # fall accelerates
    ("accelzoom", (4.8, 6.0), 1.2),    # rush + IMPACT (thud) + dive begins
    ("normal",    (6.0, 7.2), 1.2),    # dive into the restaurant
    ("normal",    (7.2, 8.0), 0.6),
    ("fast1.6",   (8.0, 8.96), 0.6),   # identity tour
    ("fast1.6",   (9.0, 9.96), 0.6),
    ("fast1.6",   (10.0, 10.96), 0.6),
    ("normal",    (11.5, 12.1), 0.6),  # comic strobe
    ("normal",    (13.13, 13.73), 0.6),
    ("normal",    (13.85, 14.45), 0.6),
    ("normal",    (14.77, 15.97), 1.2),  # Boss Up neon
    ("fast1.6",   (16.1, 17.06), 0.6),   # rapid grill cuts
    ("normal",    (17.1, 18.3), 1.2),
    ("normal",    (18.4, 19.6), 1.2),
    ("slow0.5",   (19.73, 21.03), 2.4),  # FIRE slow-mo (src+0.1 margin)
    ("normal",    (20.93, 22.13), 1.2),
    ("normal",    (22.13, 23.33), 1.2),
    ("normal",    (23.53, 24.73), 1.2),
    ("fast1.6",   (24.8, 25.76), 0.6),
    ("normal",    (25.83, 26.43), 0.6),  # sauce squeeze
    ("fast1.6",   (26.7, 27.63), 0.6),
    ("normal",    (27.65, 28.25), 0.6),
    ("normal",    (28.3, 29.5), 1.2),
    ("normal",    (29.73, 30.93), 1.2),  # staff presents
    ("fast1.6",   (31.03, 31.99), 0.6),
    ("normal",    (34.1, 34.7), 0.6),    # menu names flash
    ("normal",    (35.1, 35.7), 0.6),
    ("normal",    (36.1, 36.7), 0.6),
    ("normal",    (37.1, 37.7), 0.6),
    ("shake",     (37.97, 39.17), 1.2),  # LIGHTNING eyes + shake
    ("normal",    (39.9, 40.5), 0.6),    # inferno fries
    ("normal",    (40.9, 41.5), 0.6),    # neon sign
    ("normal",    (41.9, 42.5), 0.6),    # bag
    ("zap",       (43.0, 43.0), 1.2),    # PIL lightning on neon logo
    ("normal",    (43.1, 43.7), 0.6),    # logo hold
]


def cum_times():
    out, t = [], 0.0
    for _, _, d in SEGMENTS:
        out.append(t)
        t += d
    return out, round(t, 3)


def speed_part(fx):
    if fx.startswith("fast"):
        r = float(fx[4:])
        return f"setpts=PTS/{r},fps={FPS}"
    if fx.startswith("slow"):
        return (f"setpts=PTS/0.5,"
                f"minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:"
                f"me_mode=bidir:vsbmc=1")
    return None


def zoom_expr(fx, dur, idx):
    if fx == "accelzoom":
        return f"(1+0.12*(t/{dur})*(t/{dur}))"
    if idx % 2 == 0:
        return f"(1+0.055*t/{dur})"
    return f"(1.055-0.055*t/{dur})"


def src_frame(t):
    p = f"{BUILD}/src_{t}.png"
    if not os.path.exists(p):
        run([FF, "-y", "-ss", str(t), "-i", SRC, "-frames:v", "1", p])
    return Image.open(p).convert("RGB")


def _bolt(x0, y0, x1, y1, seed, steps=11):
    rng = random.Random(seed)
    pts = [(x0, y0)]
    for i in range(1, steps):
        p = i / steps
        x = x0 + (x1 - x0) * p + rng.uniform(-60, 60) * (0.4 + p)
        y = y0 + (y1 - y0) * p + rng.uniform(-24, 24)
        pts.append((x, y))
    pts.append((x1, y1))
    return pts


def render_zap():
    """Lightning over the neon logo finale (full-bleed source frame)."""
    d = f"{BUILD}/frames_zap"
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    base = src_frame(43.0).resize((W, H), Image.BICUBIC)
    strikes = [(0.20, 0.36, 1), (0.55, 0.67, 2), (0.83, 0.99, 3)]
    n = int(1.2 * FPS)
    for i in range(n):
        t = i / FPS
        z = 1.03 + 0.035 * (t / 1.2)
        active = next((s for s in strikes if s[0] <= t < s[1]), None)
        if active:
            dt = t - active[0]
            z += 0.02 * math.exp(-6 * dt) * abs(math.sin(dt * 46))
        zw, zh = round(W * z), round(H * z)
        frame = base.resize((zw, zh), Image.BICUBIC)
        x = (zw - W) // 2
        y = (zh - H) // 2
        frame = frame.crop((x, y, x + W, y + H))
        if active:
            seed = active[2] * 23
            bolts = [
                _bolt(300, -20, 430, 950, seed),
                _bolt(780, -20, 660, 990, seed + 7),
                _bolt(560, -20, 545, 900, seed + 13),
            ]
            glow = Image.new("RGB", (W, H), (0, 0, 0))
            gd = ImageDraw.Draw(glow)
            for b in bolts:
                gd.line(b, fill=(255, 235, 120), width=10, joint="curve")
            glow = glow.filter(ImageFilter.GaussianBlur(8))
            core = Image.new("RGB", (W, H), (0, 0, 0))
            cd = ImageDraw.Draw(core)
            for b in bolts:
                cd.line(b, fill=(255, 255, 245), width=3, joint="curve")
            core = core.filter(ImageFilter.GaussianBlur(1.5))
            frame = ImageChops.screen(frame, glow)
            frame = ImageChops.screen(frame, core)
            frame = ImageEnhance.Brightness(frame).enhance(
                1.0 + 0.32 * (0.5 + 0.5 * math.sin(t * 88)))
        frame.save(f"{d}/{i:04d}.png")
    run([FF, "-y", "-framerate", str(FPS), "-i", f"{d}/%04d.png",
         "-frames:v", str(n), "-c:v", "libx264", "-crf", "14",
         "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(FPS),
         f"{BUILD}/zap.mp4"])


def build_clip(i, fx, src, out_dur):
    path = f"{BUILD}/clip_{i:02d}.mp4"
    if fx == "zap":
        run([FF, "-y", "-i", f"{BUILD}/zap.mp4",
             "-c:v", "libx264", "-crf", "14", "-preset", "veryfast",
             "-pix_fmt", "yuv420p", "-r", str(FPS), "-an", path])
        return path

    s, e = src
    dur_src = round(e - s, 3)
    sp = speed_part(fx)
    tail = f",{sp}" if sp else ""
    if fx == "shake":
        # constant output size: zoom pulse + jittering center crop
        zm = "(1.04+0.012*sin(t*38))"
        zoom_crop = (
            f"scale=w='1080*{zm}':h='1920*{zm}':eval=frame,"
            f"crop=1080:1920:x='(iw-1080)/2+7*sin(t*31)':"
            f"y='(ih-1920)/2+6*sin(t*27+1)'"
        )
    else:
        z = zoom_expr(fx, dur_src, i)
        zoom_crop = (
            f"scale=w='1080*{z}':h='1920*{z}':eval=frame,"
            f"crop=1080:1920:(iw-1080)/2:(ih-1920)/2"
        )
    chain = (
        f"[0:v]trim=start={s}:end={e},setpts=PTS-STARTPTS,"
        f"scale={W}:{H}:flags=bicubic,{GRADE},"
        f"{zoom_crop}{tail},format=yuv420p[v]"
    )
    run([FF, "-y", "-i", SRC, "-filter_complex", chain, "-map", "[v]",
         "-t", str(out_dur), "-r", str(FPS),
         "-c:v", "libx264", "-crf", "14", "-preset", "veryfast",
         "-pix_fmt", "yuv420p", "-an", path])
    if os.path.getsize(path) < 20_000:
        raise SystemExit(f"clip {i} empty ({fx})")
    return path


def build_audio(total, times):
    n = int((total + 0.5) * SR)
    music = np.zeros(n)
    sfx = np.zeros(n)
    kick, clap, hat = synth_kick(), synth_clap(), synth_hat()
    roots = [73.42, 87.31, 98.00, 73.42]      # D F G D — variant
    n_beats = int(math.ceil(total / 0.6))
    for b in range(n_beats):
        t = b * 0.6
        add(music, kick, t, 0.95 if b % 4 == 0 else 0.8)
        if b % 4 in (1, 3):
            add(music, clap, t, 0.5)
        add(music, hat, t + 0.3, 0.35)
        if b % 2 == 0:
            add(music, synth_bass(roots[(b // 4) % 4]), t, 0.5)

    # hook: rush whoosh + impact thud (burger hits at src5.5 -> out times[2]+0.7)
    add(sfx, synth_whoosh(0.7), times[2], 0.8)
    add(sfx, synth_thud(), times[2] + 0.7, 1.0)
    add(sfx, synth_whoosh(0.55), times[3], 0.7)        # dive
    add(sfx, synth_whoosh(0.5), times[8], 0.7)         # comic strobe
    add(sfx, synth_whoosh(0.55), times[12], 0.8)       # into the grill
    add(sfx, crackle_bed(times[22] - times[13]), times[13], 0.5)
    # lightning eyes: strikes at src38.67 / 39.1 -> out offsets0.7 / 1.1
    add(sfx, synth_zap(), times[30] + 0.70, 1.0)
    add(sfx, synth_zap(0.3), times[30] + 1.05, 0.8)
    # finale: riser into neon zap (aligned with PIL strike windows)
    add(sfx, synth_riser(times[34] - times[32]), times[32], 0.55)
    zap_t = times[34]
    for off in (0.20, 0.55, 0.83):
        add(sfx, synth_zap(), zap_t + off, 1.0)
    add(sfx, synth_impact(), zap_t, 1.0)

    mix = music * 0.50 + sfx * 0.85
    mix = mix[: int(total * SR)]
    fi = int(0.08 * SR)
    mix[:fi] *= np.linspace(0, 1, fi)
    fo = int(1.2 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)
    peak = np.max(np.abs(mix)) or 1.0
    mix = mix / peak * 0.92
    pcm = (np.stack([mix, mix], axis=1) * 32767).astype(np.int16)
    import wave
    with wave.open(f"{BUILD}/track.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main():
    shutil.rmtree(BUILD, ignore_errors=True)
    os.makedirs(BUILD, exist_ok=True)
    os.makedirs("output", exist_ok=True)

    times, total = cum_times()
    print(f"timeline: {len(SEGMENTS)} segments, {total}s")

    print("rendering zap finale...")
    render_zap()

    print("synthesizing soundtrack...")
    build_audio(total, times)

    print("building clips...")
    paths = []
    for i, (fx, src, out) in enumerate(SEGMENTS):
        print(f"  {i+1:02d}/{len(SEGMENTS)} {fx:10s} [{src}] {out}s")
        paths.append(build_clip(i, fx, src, out))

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

    run([FF, "-y", "-i", f"{BUILD}/base.mp4", "-i", f"{BUILD}/track.wav",
         "-map", "0:v", "-map", "1:a",
         "-c:v", "libx264", "-crf", "18", "-preset", "medium",
         "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-c:a", "aac", "-b:a", "192k", "-shortest", OUT])
    print("done:", OUT)


if __name__ == "__main__":
    main()
