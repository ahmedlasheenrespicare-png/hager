#!/usr/bin/env python3
"""Idea: the wall is not a wall, it is light.

The red mural is gone. The frame is a dark room with a single warm (or cold)
glow behind him: he keeps his real photograph as the only lit object, his own
shadow is thrown into the empty space, the poem glows on nothing, a wet floor
gives him ground, plus haze, vignette and grain. Nothing else is visible, so
the wall reads as transparent - it only holds him and the words.

  python3 light_wall.py BG.png subs.srt --manmask m.png --at 28.9 --out x.png
  python3 light_wall.py BG.png subs.srt --manmask m.png --video o.mp4 --audio clip.mp4
"""
import argparse, re, subprocess
import numpy as np, cv2, imageio_ffmpeg
from PIL import Image
from scipy import ndimage

import wall_words as ww
from wall_subs import parse_srt, CREAM

PRESETS = {
    'warm': dict(warm=(1.0, 0.42, 0.22), amb=(6, 8, 11), floor=0.55, bloom=0.30, seed=4),
    'cool': dict(warm=(0.45, 0.62, 1.0), amb=(5, 7, 12), floor=0.60, bloom=0.22, seed=9),
}


class LightWall:
    def __init__(self, bg, built, shade, mask, o):
        self.bg, self.built, self.shade, self.o = bg, built, shade, o
        H, W = bg.shape[:2]
        self.H, self.W = H, W
        self.bg8 = bg.astype(np.uint8)
        self.paint = (CREAM[None, None, :] * shade[:, :, None]).astype(np.float32)
        ma = cv2.GaussianBlur(mask.astype(np.float32) / 255.0, (0, 0), 1.4)
        self.ma = ma[:, :, None]
        R, G = bg[:, :, 0], bg[:, :, 1]
        S = R + G + bg[:, :, 2] + 1.0
        score = R / S - 1.4 * (G / S)                     # wall is very red
        wallish = np.clip((score - 0.07) / 0.10, 0, 1)
        # inside his silhouette the wall must not survive as a red rim
        self.man = bg * (1 - (wallish * ma)[:, :, None]) \
            + np.array([22, 11, 9], np.float32)[None, None, :] * (wallish * ma)[:, :, None]

        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        p = PRESETS[o.look]
        d = np.sqrt(((xx - 780) / 620.0) ** 2 + ((yy - 330) / 520.0) ** 2)
        glow = np.clip(1 - d, 0, 1) ** 2.2
        base = np.zeros((H, W, 3), np.float32)
        base += np.array(p['warm'], np.float32)[None, None, :] * 90.0 * glow[:, :, None] * o.glow
        base += np.array(p['amb'], np.float32)[None, None, :]
        rng = np.random.default_rng(p['seed'])
        haze = np.zeros((H, W), np.float32)
        for s, amp in ((64, 1.0), (24, 0.55), (10, 0.3)):
            n = cv2.resize(rng.random((max(2, H // s), max(2, W // s))).astype(np.float32),
                           (W, H), interpolation=cv2.INTER_CUBIC)
            haze += cv2.GaussianBlur(n, (0, 0), s * 0.5) * amp
        haze = (haze - haze.min()) / (np.ptp(haze) + 1e-6)
        base += haze[:, :, None] * np.array([26, 16, 12], np.float32)[None, None, :] * 0.5
        sh = cv2.GaussianBlur(np.roll(ma, o.shadow_dx, axis=1), (0, 0), 34)
        base *= (1 - o.shadow * np.clip(sh * 1.3, 0, 1)[:, :, None])
        # wet floor reflection of him, fading up
        yf = int(np.nonzero(ma.max(1) > 0.5)[0].max())
        src_h = min(yf, H - yf - 1)
        refl = np.zeros_like(bg)
        if src_h > 4:
            refl[yf:yf + src_h] = self.man[yf - src_h:yf][::-1]
        ra = np.zeros((H, W), np.float32)
        if src_h > 4:
            ra[yf:yf + src_h] = ma[yf - src_h:yf][::-1]
        fall = np.clip(1 - (np.arange(H)[:, None] - yf) / 280.0, 0, 1)
        refl = cv2.GaussianBlur(refl, (0, 0), 2.2)
        base += refl * ra[:, :, None] * fall[:, :, None] * p['floor']
        # vignette + grain plate
        vg = np.clip(1 - (((xx - W / 2) / (W * 0.62)) ** 2 +
                          ((yy - H / 2) / (H * 0.62)) ** 2), 0, 1)[:, :, None] ** 0.6
        self.mul = (0.55 + 0.45 * vg).astype(np.float32)
        self.grain = [rng.normal(0, 4.0, (H, W, 1)).astype(np.float32) for _ in range(3)]
        self.bloom_k = p['bloom']
        self.static = base.astype(np.float32)

    def frame(self, t):
        o = self.o
        wall = ww.render_at(t, self.built, self.bg, self.shade, o)
        ta = text_alpha(wall.astype(np.uint8), self.bg8)
        bloom = cv2.GaussianBlur(ta[:, :, 0], (0, 0), 52)[:, :, None]
        out = self.static + np.array([255, 196, 140], np.float32)[None, None, :] * bloom * self.bloom_k
        out += (self.paint - out) * ta
        out += (self.man - out) * self.ma
        out *= self.mul
        out += self.grain[int(t * 30) % 3]
        return np.clip(out, 0, 255)


def text_alpha(wall8, bg8):
    from glass_look import text_alpha as _ta
    return _ta(wall8, bg8)


def build_args(ap):
    ap.add_argument('bg'); ap.add_argument('srt')
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--look', default='warm', choices=list(PRESETS))
    ap.add_argument('--glow', type=float, default=1.0)
    ap.add_argument('--shadow', type=float, default=0.80)
    ap.add_argument('--shadow-dx', type=int, default=120)
    ap.add_argument('--at', type=float, default=28.9)
    ap.add_argument('--out', default='light.png')
    ap.add_argument('--video', default=None)
    ap.add_argument('--audio', default=None)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--end-fade', type=float, default=1.0)
    ap.add_argument('--title', default='')
    ap.add_argument('--until', type=float, default=0.0)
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
    fat = np.array(Image.open(a.manmask).convert('L').resize((W, H)))
    mask = ww.refine_man_mask(bg, fat)
    env = ww.load_env(a.audio) if a.audio else np.ones(10, np.float32)
    built = ww.prep_cues(parse_srt(a.srt), a, env, 100, 99.0)
    g = LightWall(bg, built, shade, mask, a)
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
        print(err[-2000:]); raise SystemExit(1)
    print('done', a.video)


if __name__ == '__main__':
    main()
