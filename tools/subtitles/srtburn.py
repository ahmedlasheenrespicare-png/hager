"""Burn SRT subtitles onto a video using the hand-built kashida/mural lettering."""
import os, re, subprocess, sys, tempfile, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
import arabic_reshaper
from bidi.algorithm import get_display
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'NotoKufi-700.ttf')
CREAM = (238, 224, 198)


# ---------------------------------------------------------------- SRT parsing
def parse_time(s):
    s = s.strip().replace(',', '.')
    h, m, rest = s.split(':')
    return int(h) * 3600 + int(m) * 60 + float(rest)


def parse_srt(path):
    raw = open(path, 'rb').read().decode('utf-8-sig', 'replace')
    raw = raw.replace('\r\n', '\n').replace('\r', '\n')
    cues = []
    for block in re.split(r'\n\s*\n', raw):
        lines = [l for l in block.split('\n') if l.strip() != '']
        if not lines:
            continue
        idx = 0
        if re.fullmatch(r'\d+', lines[0].strip()):
            idx = int(lines[0])
            lines = lines[1:]
        if not lines or '-->' not in lines[0]:
            continue
        a, b = lines[0].split('-->')
        text = ' '.join(lines[1:]).strip()
        text = re.sub(r'<[^>]+>', '', text)          # strip <i> etc.
        text = re.sub(r'\{\\[^}]*\}', '', text)      # strip {\an8} etc.
        if text:
            cues.append((idx, parse_time(a), parse_time(b), text))
    return cues


# ---------------------------------------------------------------- text layout
def shape(t):
    return get_display(arabic_reshaper.reshape(t))


STYLE = {'band': 0.0, 'hz': 0.24, 'fat': 0.040, 'stretch': 0}
MURAL = {'band': 0.090, 'hz': 0.26, 'fat': 0.060, 'stretch': 1}
KASHIDA = {'band': 0.0, 'hz': 0.24, 'fat': 0.050, 'stretch': 2}


def word_mask(word, size, band=None, hz=None, fat=None, stretch=None):
    band = STYLE['band'] if band is None else band
    hz = STYLE['hz'] if hz is None else hz
    fat = STYLE['fat'] if fat is None else fat
    stretch = abs(STYLE['stretch'] if stretch is None else stretch)
    """render one word in the kashida style; returns float mask 0..1"""
    from letters import render_word, style, SS
    if stretch is None:
        stretch = 1
    a, FS = render_word(word, stretch, font_path=FONT, size=size)
    s = style(a, FS, band=band, hz=hz, fat=fat, round_r=0.006)
    s = cv2.resize(s.astype(np.float32), None, fx=1.0 / SS, fy=1.0 / SS,
                   interpolation=cv2.INTER_AREA)
    ys, xs = np.nonzero(s > 0.02)
    return s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def layout_line(words, size, max_w):
    """fit words into one line; shrink then wrap"""
    masks = [word_mask(w, size) for w in words]
    gap = int(size * 0.28)
    total = sum(m.shape[1] for m in masks) + gap * (len(masks) - 1)
    return masks, gap, total


def render_cue(text, W, H, size, max_lines=2, bottom_ratio=0.075):
    words = text.split()                          # logical order (first word = rightmost)
    limit = W * 0.86
    gap = int(size * 0.28)

    def build(sz):
        masks = [word_mask(w, sz) for w in words]
        g = int(sz * 0.28)
        lines, cur, cur_w = [], [], 0
        for m in masks:
            need = m.shape[1] + (g if cur else 0)
            if cur and cur_w + need > limit and len(lines) < max_lines - 1:
                lines.append((cur, cur_w))
                cur, cur_w = [m], m.shape[1]
            else:
                cur.append(m)
                cur_w += need
        lines.append((cur, cur_w))
        widest = max(l[1] for l in lines)
        return masks, g, lines, widest

    while size > 20:
        masks, gap, lines, widest = build(size)
        if widest <= limit:
            break
        size = int(size * 0.94)

    plant = np.zeros((H, W), np.float32)
    line_h = max(m.shape[0] for m in masks)
    line_gap = int(size * 0.22)
    total_h = line_h * len(lines) + line_gap * (len(lines) - 1)
    y = H - int(H * bottom_ratio) - total_h
    for ln, lw in lines:
        x = (W - lw) // 2 + lw          # start at the right edge, fill right-to-left
        for m in ln:
            h, w = m.shape
            x -= w
            y0 = y + (line_h - h) // 2
            sx, sy = max(0, -x), max(0, -y0)
            dx, dy = max(0, x), max(0, y0)
            cw = min(w - sx, W - dx)
            ch = min(h - sy, H - dy)
            if cw > 0 and ch > 0:
                plant[dy:dy + ch, dx:dx + cw] = np.maximum(
                    plant[dy:dy + ch, dx:dx + cw], m[sy:sy + ch, sx:sx + cw])
            x -= gap
        y += line_h + line_gap
    return plant


def style_plant(plant, rng, size=60):
    """give the flat mask a hand-painted / weathered look (softer on small text)"""
    m = plant.copy()
    soft = size < 90
    n = rng.normal(0, 1, m.shape).astype(np.float32)
    streak = cv2.GaussianBlur(n, (0, 0), sigmaX=3.0, sigmaY=0.7)
    streak /= max(streak.std(), 1e-6)
    grain = cv2.GaussianBlur(rng.normal(0, 1, m.shape).astype(np.float32), (0, 0), 0.8)
    grain /= max(grain.std(), 1e-6)
    wob = 0.06 if soft else 0.10
    m = (cv2.GaussianBlur(m, (0, 0), 0.8) > 0.5 + wob * grain).astype(np.float32)
    if not soft:
        m = m * (~((streak > 2.1)))
    m = m * np.clip(0.96 + (0.035 if soft else 0.06) * grain, 0, 1.1)
    return np.clip(m, 0, 1)


def cue_png(text, W, H, size, rng, path, bottom_ratio=0.075):
    plant = render_cue(text, W, H, size, bottom_ratio=bottom_ratio)
    m = style_plant(plant, rng, size=size)
    # soft shadow for contrast
    sh = cv2.GaussianBlur(m, (0, 0), max(2.5, H * 0.008)) * 0.9
    out = np.zeros((H, W, 4), np.float32)
    base = np.zeros((H, W, 3), np.float32)
    alpha = np.zeros((H, W), np.float32)
    # shadow layer
    base += np.array([30, 12, 8], np.float32)
    alpha = np.clip(sh, 0, 1) * 0.75
    # paint layer on top
    col = np.array(CREAM, np.float32)
    for c in range(3):
        base[:, :, c] = base[:, :, c] * (1 - m) + col[c] * m
    alpha = np.clip(alpha * (1 - m) + m, 0, 1)
    out[:, :, :3] = base
    out[:, :, 3] = alpha * 255
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').save(path)


def probe(path):
    out = subprocess.run([FFMPEG, '-i', path], capture_output=True, text=True).stderr
    m = re.search(r'Video:.*?(\d{2,5})x(\d{2,5})', out)
    W, H = int(m.group(1)), int(m.group(2))
    return W, H


def burn(video, srt, out_path, size_ratio=0.088, cover=None, bottom_ratio=0.075):
    W, H = probe(video)
    cues = parse_srt(srt)
    print(f'{len(cues)} cues, {W}x{H}')
    tmp = tempfile.mkdtemp()
    rng = np.random.default_rng(7)
    inputs = ['-i', video]
    filters = []
    prev = '0:v'
    if cover:                                   # hide the old burned-in captions
        x, y, w, h = cover
        filters.append(f"[{prev}]delogo=x={x}:y={y}:w={w}:h={h}[vc]")
        prev = 'vc'
    for i, (idx, a, b, text) in enumerate(cues):
        png = os.path.join(tmp, f'cue{i:04d}.png')
        cue_png(text, W, H, max(24, int(H * size_ratio)), rng, png, bottom_ratio)
        inputs += ['-loop', '1', '-i', png]
        filters.append(
            f"[{prev}][{i+1}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[v{i}]")
        prev = f'v{i}'
    fc = ';'.join(filters)
    cmd = [FFMPEG, '-y'] + inputs + [
        '-filter_complex', fc, '-map', f'[{prev}]', '-map', '0:a?',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
        '-c:a', 'copy', '-shortest', out_path]
    print('running ffmpeg...')
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-3000:])
        raise SystemExit(1)
    print('done', out_path)


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('video'); ap.add_argument('srt'); ap.add_argument('out')
    ap.add_argument('--size-ratio', type=float, default=0.088)
    ap.add_argument('--bottom-ratio', type=float, default=0.075)
    ap.add_argument('--cover', type=str, default=None, help='x,y,w,h of old captions to hide')
    ap.add_argument('--style', choices=['clean', 'kashida', 'mural'], default='clean')
    a = ap.parse_args()
    if a.style == 'mural':
        STYLE.update(MURAL)
    elif a.style == 'kashida':
        STYLE.update(KASHIDA)
    cov = [int(v) for v in a.cover.split(',')] if a.cover else None
    burn(a.video, a.srt, a.out, size_ratio=a.size_ratio, cover=cov,
         bottom_ratio=a.bottom_ratio)
