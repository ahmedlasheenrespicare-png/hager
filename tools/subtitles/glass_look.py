#!/usr/bin/env python3
"""Transparent-wall look: the red mural is turned into a dark glass pane that
keeps only the man and the glowing poem, plus their faint mirror image.

Used both for still comparisons (--at) and for the full render (--video).

  python3 glass_look.py BG.png subs.srt --manmask mask.png --at 28.9 --out g.png
  python3 glass_look.py BG.png subs.srt --manmask mask.png --video o.mp4 --audio clip.mp4
"""
import argparse
import os
import re
import subprocess
import numpy as np
import imageio_ffmpeg
import cv2
from PIL import Image

import wall_words as ww
from wall_subs import parse_srt, CREAM


# --------------------------------------------------------------- prep
def man_alpha(bg, mask_path):
    H, W = bg.shape[:2]
    fat = np.array(Image.open(mask_path).convert('L').resize((W, H)))
    mm = ww.refine_man_mask(bg, fat)
    return cv2.GaussianBlur((mm > 127).astype(np.float32), (0, 0), 1.6)


def glass_base(bg, lift=7.0, tone=(0.88, 0.96, 1.10)):
    """Dark, slightly cool pane built from the wall's own light structure."""
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    g = cv2.GaussianBlur(luma, (0, 0), 1.4)[:, :, None]
    base = np.clip(g * 0.12, 0, 255) * np.array(tone, np.float32)[None, None, :]
    base = base + (np.linspace(0, 1, H)[:, None, None] ** 2) * lift
    return base.astype(np.float32)


def text_alpha(wall8, bg8):
    """Cream paint mask (core + soft halo) recovered from the painted diff."""
    d = cv2.subtract(wall8, bg8)
    dmax = cv2.max(cv2.max(d[:, :, 0], d[:, :, 1]), d[:, :, 2]).astype(np.float32)
    core = np.clip(dmax / 170.0, 0, 1)
    glow = cv2.GaussianBlur(np.clip(dmax / 45.0, 0, 1), (0, 0), 2.6) * 0.55
    return np.clip(np.maximum(core, glow), 0, 1)[:, :, None]


def mirror(C, W, x0, dx, dy, blur, k, tint):
    if abs(x0 - W / 2.0) < 0.51 and dx == 0 and dy == 0:
        R = cv2.flip(C, 1).astype(np.float32)
        R *= k
        return R * np.array(tint, np.float32)[None, None, :]
    R = np.zeros_like(C)
    xs = np.arange(W)
    src = (2 * int(round(x0)) - xs).astype(int)
    ok = (src >= 0) & (src < W)
    R[:, xs[ok]] = C[:, src[ok]]
    R = np.roll(np.roll(R, dy, axis=0), dx, axis=1)
    R = cv2.GaussianBlur(R, (0, 0), blur) * k
    return R * np.array(tint, np.float32)[None, None, :]


def sheen_field(H, W, amp=1.0):
    xn = np.linspace(0, 1, W)[None, :]
    yn = np.linspace(0, 1, H)[:, None]
    u = xn * 0.97 + yn * 0.24                     # follows the 14.5 deg wall
    s = (np.exp(-((u - 0.28) / 0.045) ** 2) * 0.09 +
         np.exp(-((u - 0.62) / 0.018) ** 2) * 0.06)
    return (s * amp)[:, :, None].astype(np.float32)


def contact_shadow(man_a, dx=6, dy=18, blur=22, k=0.85):
    sh = cv2.GaussianBlur(man_a, (0, 0), blur)
    sh = np.roll(np.roll(sh, dy, axis=0), dx, axis=1)
    return (sh * k)[:, :, None]


class Glass:
    def __init__(self, bg, built, shade, man_a, o):
        self.bg, self.built, self.shade = bg, built, shade
        self.man_a = man_a[:, :, None]
        self.o = o
        H, W = bg.shape[:2]
        self.H, self.W = H, W
        self.base = glass_base(bg)
        self.sheen = sheen_field(H, W, o.sheen)
        self.cshadow = contact_shadow(self.man_a)[:, :, 0]
        self.bg8 = bg.astype(np.uint8)
        self.man = bg * self.man_a                       # static, computed once
        ghost = mirror(self.man, W, W / 2.0, o.refl_man_dx, 0,
                       o.refl_man_blur, o.refl_man, (0.95, 0.97, 1.0))
        self.paint = (CREAM[None, None, :] * shade[:, :, None]).astype(np.float32)
        # everything that never changes is baked into one plate
        self.static = (self.base - self.cshadow[:, :, None] * 120.0 + ghost +
                       255.0 * self.sheen * (1 - self.man_a)).astype(np.float32)

    def frame(self, t):
        o, W = self.o, self.W
        wall = ww.render_at(t, self.built, self.bg, self.shade, o)
        ta = text_alpha(wall.astype(np.uint8), self.bg8)
        out = self.static + mirror(self.paint * ta, W, W / 2.0, 0, 0,
                                   o.refl_text_blur, o.refl_text, (1.0, 0.97, 0.95))
        out += (self.paint - out) * ta
        out += (self.man - out) * self.man_a
        return np.clip(out, 0, 255)


def add_args(ap):
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520)
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--center', type=float, default=505)
    ap.add_argument('--hold', type=float, default=1.4)
    ap.add_argument('--fade', type=float, default=0.35)
    ap.add_argument('--pop', type=float, default=0.10)
    ap.add_argument('--refl-man', type=float, default=0.16)
    ap.add_argument('--refl-man-blur', type=float, default=7.0)
    ap.add_argument('--refl-man-dx', type=int, default=-30)
    ap.add_argument('--refl-text', type=float, default=0.32)
    ap.add_argument('--refl-text-blur', type=float, default=1.6)
    ap.add_argument('--sheen', type=float, default=1.0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bg')
    ap.add_argument('srt')
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--audio', default=None)
    ap.add_argument('--at', type=float, default=28.9)
    ap.add_argument('--out', default='glass.png')
    ap.add_argument('--video', default=None)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--end-fade', type=float, default=1.0)
    ap.add_argument('--title', default='')
    ap.add_argument('--until', type=float, default=0.0)
    add_args(ap)
    a = ap.parse_args()
    bg = np.array(Image.open(a.bg).convert('RGB')).astype(np.float32)
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    lw = cv2.GaussianBlur(luma, (0, 0), 7)
    ref = np.median(lw[(lw > 50) & (lw < 250)])
    shade = (np.clip(lw / ref, 0.32, 1.28) ** 0.85 * 1.05).astype(np.float32)
    ma = man_alpha(bg, a.manmask)
    env = ww.load_env(a.audio) if a.audio else np.ones(10, np.float32)
    built = ww.prep_cues(parse_srt(a.srt), a, env, 100, 99.0)
    g = Glass(bg, built, shade, ma, a)
    if not a.video:
        Image.fromarray(g.frame(a.at).astype(np.uint8)).save(a.out)
        print('wrote', a.out)
        return
    render_video(g, bg, built, a)


def render_video(g, bg, built, a):
    from wall_subs import phrase_mask
    H, W = bg.shape[:2]
    a._title = None
    if a.title:
        m = phrase_mask(a.title, 44)
        al = cv2.GaussianBlur(m, (0, 0), 0.4)
        col = np.repeat(CREAM[None, None, :], al.shape[0], 0).repeat(al.shape[1], 1)
        hh, ww_ = al.shape
        a._title = (al, col, int(W / 2 - ww_ / 2), int(H / 2 - hh / 2 + 30))
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = a.until
    if total <= 0 and a.audio:
        r = subprocess.run([ff, '-i', a.audio], capture_output=True, text=True)
        m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr)
        if m:
            total = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    total = max(total, built[-1]['end'] + a.hold + 3.0)
    nfr = int(round(total * a.fps))
    cmd = [ff, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
           '-r', str(a.fps), '-i', '-']
    if a.audio:
        cmd += ['-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'copy']
    cmd += ['-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19',
            '-preset', 'medium', '-shortest', a.video]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                            stderr=subprocess.PIPE)
    for f in range(nfr):
        t = f / a.fps
        img = g.frame(t) * ww.end_alpha(t, built, a)
        img = ww.add_title(img, t, built, a)
        proc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
        if f % 300 == 0:
            print(f'  frame {f}/{nfr}', flush=True)
    proc.stdin.close()
    err = proc.stderr.read().decode('utf-8', 'replace')
    if proc.wait():
        print(err[-2000:])
        raise SystemExit(1)
    print('done', a.video)


if __name__ == '__main__':
    main()
