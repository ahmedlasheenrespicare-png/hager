#!/usr/bin/env python3
"""v5, with life on the wall: dappled leaf shade drifting across it, plus a
warm haze, a vignette and film grain.

The poem, its halo, the drips and the timing are untouched - the overlay only
moves light over the same mural.

  python3 wall_overlay.py BG.png subs.srt --manmask m.png --still 28.9 --out x.png
  python3 wall_overlay.py BG.png subs.srt --manmask m.png --video o.mp4 --audio clip.mp4
"""
import argparse, re, subprocess
import numpy as np, cv2, imageio_ffmpeg
from PIL import Image

import wall_words as ww
from wall_subs import parse_srt, CREAM


class Overlay:
    def __init__(self, bg, built, shade, man_a, o):
        self.bg, self.built, self.shade, self.o = bg, built, shade, o
        H, W = bg.shape[:2]
        self.H, self.W = H, W
        self.man_a = man_a[:, :, None]
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        rng = np.random.default_rng(7)
        # warm haze, static
        n = np.zeros((H, W), np.float32)
        for s, amp in ((90, 1.0), (38, 0.6), (14, 0.35)):
            g = cv2.resize(rng.random((max(2, H // s), max(2, W // s))).astype(np.float32),
                           (W, H), interpolation=cv2.INTER_CUBIC)
            n += cv2.GaussianBlur(g, (0, 0), s * 0.4) * amp
        n = (n - n.min()) / (np.ptp(n) + 1e-6)
        self.haze = (np.array([255, 206, 176], np.float32)[None, None, :] *
                     (n[:, :, None] ** 1.6) * o.haze)
        vg = np.clip(1 - (((xx - W / 2) / (W * 0.66)) ** 2 +
                          ((yy - H / 2) / (H * 0.66)) ** 2), 0, 1)[:, :, None] ** 0.55
        self.vig = (0.72 + 0.28 * vg).astype(np.float32)
        self.grain = [rng.normal(0, o.grain, (H, W, 1)).astype(np.float32) for _ in range(4)]
        # leaf clusters, built once at half size
        self.hw, self.hh = W // 2, H // 2
        self.leaves = []
        clusters = [(rng.uniform(0, self.hw), rng.uniform(0, self.hh)) for _ in range(9)]
        for i in range(int(o.leaf_n)):
            cx, cy = clusters[int(rng.integers(0, len(clusters)))]
            self.leaves.append((cx + rng.normal(0, 95), cy + rng.normal(0, 110),
                                rng.uniform(6, 18), rng.uniform(3, 9), rng.uniform(0, 180),
                                rng.uniform(0, 6.28), rng.uniform(0.6, 1.4)))
        self.twigs = []
        for i in range(int(o.leaf_n * 0.3)):
            x0, y0 = rng.uniform(0, self.hw), rng.uniform(0, self.hh)
            self.twigs.append((x0, y0, rng.uniform(-45, 45), rng.uniform(20, 70), rng.uniform(1.5, 3.0)))

    def leaf_mask(self, t):
        m = np.zeros((self.hh, self.hw), np.uint8)
        s, w = self.o.leaf_speed, self.o.leaf_sway
        for (x, y, ax, by, ang, ph, sp) in self.leaves:
            cx = int(x + w * np.sin(0.7 * s * t + ph))
            cy = int(y + 0.6 * w * np.sin(0.5 * s * t + ph * 1.7))
            cv2.ellipse(m, (cx, cy), (int(ax), int(by)), int(ang + 6 * np.sin(0.4 * s * t + ph)),
                        0, 360, 255, -1)
        for (x0, y0, dx, dy, th) in self.twigs:
            cv2.line(m, (int(x0), int(y0)), (int(x0 + dx), int(y0 + dy)), 255, int(th))
        m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 4.5 * self.o.leaf_soft) / 255.0
        m = cv2.resize(m, (self.W, self.H), interpolation=cv2.INTER_LINEAR)
        return m

    def frame(self, t):
        o = self.o
        base = ww.render_at(t, self.built, self.bg, self.shade, o)
        base = base * (1 - self.man_a) + self.bg * self.man_a
        m = self.leaf_mask(t)
        shade = np.clip(m * 1.15, 0, 1)
        out = base * (1 - o.leaf_dark * shade[:, :, None])
        # the paint must stay crisp: atmosphere only touches the wall around it
        lum = 0.299 * out[:, :, 0] + 0.587 * out[:, :, 1] + 0.114 * out[:, :, 2]
        prot = (1.0 - 0.9 * np.clip((lum - 130.0) / 70.0, 0, 1))[:, :, None]
        # sun keeps working in the gaps between the leaves
        gaps = cv2.GaussianBlur(1.0 - shade, (0, 0), 38)[:, :, None]
        out = out + np.array([255, 216, 172], np.float32)[None, None, :] * \
            (gaps ** 1.25) * o.leaf_light * prot
        out = out + self.haze * prot
        out = out * (self.vig * prot + (1 - prot))
        out = out + self.grain[int(t * 30) % 4]
        return np.clip(out, 0, 255)


def build_args(ap):
    ap.add_argument('bg'); ap.add_argument('srt')
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--audio', default=None)
    ap.add_argument('--still', type=float, default=28.9)
    ap.add_argument('--out', default='overlay.png')
    ap.add_argument('--video', default=None)
    ap.add_argument('--start', type=float, default=0.0)
    ap.add_argument('--until', type=float, default=0.0)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--end-fade', type=float, default=1.0)
    ap.add_argument('--title', default='')
    ap.add_argument('--leaf-n', type=float, default=95)
    ap.add_argument('--leaf-dark', type=float, default=0.34)
    ap.add_argument('--leaf-light', type=float, default=0.06)
    ap.add_argument('--leaf-speed', type=float, default=1.0)
    ap.add_argument('--leaf-sway', type=float, default=7.0)
    ap.add_argument('--leaf-soft', type=float, default=1.0)
    ap.add_argument('--haze', type=float, default=0.09)
    ap.add_argument('--grain', type=float, default=2.0)
    ap.add_argument('--crf', type=int, default=21)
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
    g = Overlay(bg, built, shade, man_a, a)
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
    cmd += ['-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', str(a.crf),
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
