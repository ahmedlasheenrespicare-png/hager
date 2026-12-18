#!/usr/bin/env python3
"""The wall lives: a slow liquid warp over the whole mural.

No waves, no rain physics - just the surface breathing like a liquid: the wall
and the paint on it drift a few pixels on several scales, light glides over the
creases, and the man (who stands in front of it) stays solid. Built so the
letters breathe with the surface but never stop being readable.

  python3 liquid_wall.py BG.png subs.srt --manmask m.png --still 28.9 --out x.png
  python3 liquid_wall.py BG.png subs.srt --manmask m.png --video o.mp4 --audio clip.mp4 \
          --start 24 --until 34
"""
import argparse, re, subprocess
import numpy as np, cv2, imageio_ffmpeg
from PIL import Image

import wall_words as ww
from wall_subs import parse_srt, CREAM


class LiquidWall:
    def __init__(self, bg, built, shade, man_a, o):
        self.bg, self.built, self.shade, self.o = bg, built, shade, o
        H, W = bg.shape[:2]
        self.H, self.W = H, W
        self.man_a = man_a[:, :, None]
        self.yy, self.xx = np.mgrid[0:H, 0:W].astype(np.float32)
        self.flat_cache = {}

    # ---- the surface field: several scales, irrational ratios -> never loops
    def field(self, t):
        o, x, y = self.o, self.xx, self.yy
        s, A = o.speed, o.amp
        p1 = 2 * np.pi * y / 470.0 + 0.9 * np.sin(x / 310.0 - 0.055 * s * t) + 0.42 * s * t
        p2 = 2 * np.pi * y / 205.0 + 0.75 * np.sin(x / 170.0 + 0.085 * s * t) - 0.71 * s * t
        p3 = 2 * np.pi * x / 380.0 + 0.8 * np.sin(y / 260.0 + 0.06 * s * t) + 0.33 * s * t
        dy = A * (0.62 * np.sin(p1) + 0.34 * np.sin(p2))
        dx = A * (0.30 * np.sin(p3) + 0.22 * np.cos(p1 + 1.1))
        if o.flow:                              # a slow downward drag, like liquid
            dy = dy + o.flow * np.sin(2 * np.pi * y / 900.0 + 0.25 * s * t)
        return dx, dy

    def glints(self, t, dx, dy):
        gx = cv2.Sobel(dx, cv2.CV_32F, 1, 0, ksize=3) * 0.5
        gy = cv2.Sobel(dy, cv2.CV_32F, 0, 1, ksize=3) * 0.5
        ang = 0.6 * np.sin(0.09 * t)
        lx, ly = np.cos(ang + 2.1), np.sin(ang + 2.1)
        mag = np.sqrt(gx * gx + gy * gy)
        slope = (gx * lx + gy * ly)
        g = np.clip(mag * 7.0, 0, 1) ** 2.6 * np.clip(slope * 4.0 + 0.35, 0, 1)
        band = 0.55 + 0.45 * np.sin(2 * np.pi * self.yy / 620.0 - 0.5 * t)
        return (g * band * self.o.glint)[:, :, None]

    def frame(self, t):
        o = self.o
        dx, dy = self.field(t)
        mx = (self.xx + dx).astype(np.float32)
        my = (self.yy + dy).astype(np.float32)
        wall = cv2.remap(self.bg, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        # the words are painted on that moving wall: keep them sharp, breathe 18%
        painted = ww.render_at(t, self.built, wall, self.shade, o)
        k = 0.18
        warped = cv2.remap(painted, (self.xx + dx * k).astype(np.float32),
                           (self.yy + dy * k).astype(np.float32),
                           cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        gl = self.glints(t, dx, dy) * (1 - self.man_a)
        warped = warped + np.array([255, 226, 200], np.float32)[None, None, :] * gl
        # the man stands in front of the liquid: put his real pixels back
        out = warped * (1 - self.man_a) + self.bg * self.man_a
        return np.clip(out, 0, 255)


def build_args(ap):
    ap.add_argument('bg'); ap.add_argument('srt')
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--audio', default=None)
    ap.add_argument('--still', type=float, default=28.9)
    ap.add_argument('--out', default='liquid.png')
    ap.add_argument('--video', default=None)
    ap.add_argument('--start', type=float, default=0.0)
    ap.add_argument('--until', type=float, default=0.0)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--end-fade', type=float, default=1.0)
    ap.add_argument('--title', default='')
    ap.add_argument('--amp', type=float, default=3.5)
    ap.add_argument('--speed', type=float, default=1.0)
    ap.add_argument('--flow', type=float, default=0.0)
    ap.add_argument('--glint', type=float, default=0.55)
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520)
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--center', type=float, default=505)
    ap.add_argument('--hold', type=float, default=1.4)
    ap.add_argument('--fade', type=float, default=0.35)
    ap.add_argument('--pop', type=float, default=0.10)


def main():
    ap = argparse.ArgumentParser(); build_args(ap)
    a = ap.parse_args()
    bg = np.array(Image.open(a.bg).convert('RGB')).astype(np.float32)
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    lw = cv2.GaussianBlur(luma, (0, 0), 7)
    ref = np.median(lw[(lw > 50) & (lw < 250)])
    shade = (np.clip(lw / ref, 0.32, 1.28) ** 0.85 * 1.05).astype(np.float32)
    mm = ww.refine_man_mask(bg, np.array(Image.open(a.manmask).convert('L').resize((W, H))))
    man_a = cv2.GaussianBlur((mm > 127).astype(np.float32), (0, 0), 1.6)
    env = ww.load_env(a.audio) if a.audio else np.ones(10, np.float32)
    built = ww.prep_cues(parse_srt(a.srt), a, env, 100, 99.0)
    g = LiquidWall(bg, built, shade, man_a, a)
    if a.video:
        render(g, bg, built, a); return
    Image.fromarray(g.frame(a.still).astype(np.uint8)).save(a.out)
    print('wrote', a.out)


def render(g, bg, built, a):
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
    if not (a.start > 0 and a.until > 0):
        total = max(total, built[-1]['end'] + a.hold + 3.0)
    f0, f1 = int(round(a.start * a.fps)), int(round(total * a.fps))
    cmd = [ff, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
           '-r', str(a.fps), '-i', '-']
    if a.audio:
        cmd += ['-ss', f'{a.start:.3f}', '-i', a.audio, '-map', '0:v', '-map', '1:a',
                '-c:a', 'copy']
    cmd += ['-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19',
            '-preset', 'medium', '-shortest', a.video]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                            stderr=subprocess.PIPE)
    for f in range(f0, f1):
        t = f / a.fps
        img = g.frame(t) * ww.end_alpha(t, built, a)
        img = ww.add_title(img, t, built, a)
        proc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
        if (f - f0) % 150 == 0:
            print(f'  frame {f - f0}/{f1 - f0}', flush=True)
    proc.stdin.close()
    err = proc.stderr.read().decode('utf-8', 'replace')
    if proc.wait():
        print(err[-2000:]); raise SystemExit(1)
    print('done', a.video)


if __name__ == '__main__':
    main()
