#!/usr/bin/env python3
"""The v5 mural look, but the wall itself is a sheet of moving water.

The red wall keeps its colour and the poem keeps its paint, halo and drips; on
top of that the wall texture is refracted by a slow flowing field and lit by the
crests of the ripples, so the surface reads as water moving behind the words.
The letters stay sharp - they are painted on the surface - and the water is
kept quieter in the column where the poem lives.

  python3 water_wall.py BG.png subs.srt --manmask m.png --at 28.9 --out w.png
  python3 water_wall.py BG.png subs.srt --manmask m.png --frames 3 --out-prefix w
  python3 water_wall.py BG.png subs.srt --manmask m.png --video o.mp4 --audio clip.mp4
"""
import argparse, re, subprocess
import numpy as np, cv2, imageio_ffmpeg
from PIL import Image

import wall_words as ww
from wall_subs import parse_srt, CREAM
from glass_look import text_alpha


class WaterWall:
    def __init__(self, bg, built, shade, man_a, o):
        self.bg, self.built, self.shade, self.o = bg, built, shade, o
        H, W = bg.shape[:2]
        self.H, self.W, self.bg8 = H, W, bg.astype(np.uint8)
        self.man_a = man_a[:, :, None]
        self.man = bg
        self.yy, self.xx = np.mgrid[0:H, 0:W].astype(np.float32)
        # keep the water calm where the poem lives
        x = self.xx
        self.quiet = 0.62 + 0.38 * np.clip((x - (o.left - 40.0)) / 220.0, 0, 1)

    def phase(self, t):
        yy, xx, A = self.yy, self.xx, self.o.water_amp
        ph1 = (2 * np.pi * yy / 300.0 + 0.95 * np.sin(xx / 250.0 + 0.55 * t) +
               0.45 * np.sin(xx / 95.0 - 0.35 * t) + 0.9 * t)
        ph2 = 2 * np.pi * yy / 132.0 + 0.75 * np.sin(xx / 175.0 + 1.15 * t) + 2.6 * t
        dy = A * (0.62 * np.sin(ph1) + 0.38 * np.sin(ph2))
        dx = A * (0.26 * np.cos(ph1 + 1.1) - 0.16 * np.sin(ph2))
        return dx, dy, ph1, ph2

    def surface(self, t):
        o = self.o
        yy, xx = self.yy, self.xx
        dx, dy, ph1, ph2 = self.phase(t)
        w = cv2.remap(self.bg, (xx + dx).astype(np.float32), (yy + dy).astype(np.float32),
                      cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        m1 = np.clip(0.5 + 0.5 * np.cos(ph1), 0, 1)
        m2 = np.clip(0.5 + 0.5 * np.cos(ph2), 0, 1)
        mod = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * xx / 520.0 + 0.42 * t +
                                                0.7 * np.sin(xx / 150.0)))
        crest = (m1 ** 16) * (0.35 + 0.65 * mod)
        fine = (m2 ** 30) * 0.55 * mod
        soft = cv2.GaussianBlur((crest + fine).astype(np.float32), (0, 0), 3.0)
        w = w * (0.84 + 0.22 * (crest + fine))[:, :, None]
        w = w * (0.94 + 0.10 * m1)[:, :, None]
        spec = crest * 0.55 + fine * 0.30 + soft * 0.55
        w = w + np.array([255, 222, 196], np.float32)[None, None, :] * \
            (spec * self.quiet)[:, :, None] * o.water_light
        sheen = (0.05 + 0.09 * np.clip(1 - yy / self.H, 0, 1))[:, :, None]
        w = w + np.array([255, 180, 150], np.float32)[None, None, :] * sheen
        return np.clip(w, 0, 255)

    def frame(self, t, tw=None):
        tw = t if tw is None else tw
        wall = self.surface(tw)
        out = ww.render_at(t, self.built, wall, self.shade, self.o)
        if self.o.word_shadow > 0:
            # the paint sits in the water: a soft refracted shade rides with it
            flat = ww.render_at(t, self.built, self.bg, self.shade, self.o)
            ta = text_alpha(flat.astype(np.uint8), self.bg8)[:, :, 0]
            dx, dy, _, _ = self.phase(tw)
            sh = cv2.GaussianBlur(ta, (0, 0), 1.6)
            sh = cv2.remap(sh, (self.xx + dx * 0.55).astype(np.float32),
                           (self.yy + dy * 0.55 + 5).astype(np.float32),
                           cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            sh = np.clip(sh, 0, 1) * (1 - ta)
            out = out * (1 - self.o.word_shadow * sh)[:, :, None]
        out = out * (1 - self.man_a) + self.man * self.man_a
        return np.clip(out, 0, 255)


def args_quiet_left(o):
    return o.left - 40.0


def build_args(ap):
    ap.add_argument('bg'); ap.add_argument('srt')
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--audio', default=None)
    ap.add_argument('--at', type=float, default=28.9)
    ap.add_argument('--frames', type=int, default=0, help='render N stills instead of one')
    ap.add_argument('--out', default='water.png')
    ap.add_argument('--out-prefix', default='water')
    ap.add_argument('--video', default=None)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--end-fade', type=float, default=1.0)
    ap.add_argument('--title', default='')
    ap.add_argument('--until', type=float, default=0.0)
    ap.add_argument('--water-amp', type=float, default=11.0)
    ap.add_argument('--water-light', type=float, default=0.62)
    ap.add_argument('--word-shadow', type=float, default=0.26)
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520)
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--center', type=float, default=505)
    ap.add_argument('--hold', type=float, default=1.4)
    ap.add_argument('--fade', type=float, default=0.35)
    ap.add_argument('--pop', type=float, default=0.10)


def main():
    ap = argparse.ArgumentParser()
    build_args(ap)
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
    g = WaterWall(bg, built, shade, man_a, a)
    if a.video:
        render_video(g, bg, built, a)
        return
    if a.frames:
        for i in range(a.frames):
            Image.fromarray(g.frame(a.at, a.at + i * 0.85).astype(np.uint8)).save(
                f'{a.out_prefix}-{i + 1}.png')
        print('wrote', a.frames, 'frames')
        return
    Image.fromarray(g.frame(a.at).astype(np.uint8)).save(a.out)
    print('wrote', a.out)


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
        img = g.frame(t)
        img = img * ww.end_alpha(t, built, a)
        img = ww.add_title(img, t, built, a)
        proc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
        if f % 300 == 0:
            print(f'  frame {f}/{nfr}', flush=True)
    proc.stdin.close()
    err = proc.stderr.read().decode('utf-8', 'replace')
    if proc.wait():
        print(err[-2000:]); raise SystemExit(1)
    print('done', a.video)


if __name__ == '__main__':
    main()
