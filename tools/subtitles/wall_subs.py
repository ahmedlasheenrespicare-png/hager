"""Render the poem on the mural wall: words appear two at a time, in the mural style.

Usage:
  python3 wall_subs.py BG.png subs.srt out.mp4 --audio clip.mp4 \
      [--angle 14.5] [--cx 615] [--cy 330] [--width 980]
"""
import argparse, os, re, subprocess, tempfile
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
import arabic_reshaper
from bidi.algorithm import get_display
import imageio_ffmpeg

from letters import render_word, style, SS

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'NotoKufi-700.ttf')
CREAM = np.array([234, 217, 192], np.float32)
JOINS = set('ادذرزوؤإأآةءى')

# ------------------------------------------------------------------ SRT
def parse_time(s):
    s = s.strip().replace(',', '.')
    h, m, rest = s.split(':')
    return int(h) * 3600 + int(m) * 60 + float(rest)


def parse_srt(path):
    raw = open(path, 'rb').read().decode('utf-8-sig', 'replace').replace('\r', '')
    cues = []
    for block in re.split(r'\n\s*\n', raw):
        lines = [l for l in block.split('\n') if l.strip()]
        if not lines:
            continue
        if re.fullmatch(r'\d+', lines[0].strip()):
            lines = lines[1:]
        if not lines or '-->' not in lines[0]:
            continue
        a, b = lines[0].split('-->')
        text = re.sub(r'<[^>]+>', '', ' '.join(lines[1:])).strip()
        if text:
            cues.append((parse_time(a), parse_time(b), text))
    return cues


def chunk_cues(cues, per=2):
    """split every cue into chunks of `per` words, timing by character count"""
    out = []
    for a, b, text in cues:
        words = text.split()
        groups = [words[i:i + per] for i in range(0, len(words), per)]
        weights = [sum(len(w) + 1 for w in g) for g in groups]
        total = sum(weights)
        t = a
        for g, w in zip(groups, weights):
            d = (b - a) * w / total
            out.append((t, t + d, ' '.join(g)))
            t += d
    return out


# ------------------------------------------------------------------ lettering
def tatweel(word, n):
    s = word[0]
    for i in range(1, len(word)):
        s += ('ـ' * n if word[i - 1] not in JOIN5 and n else '') + word[i]
    return s


JOIN5 = set('بتثجحخسشصضطظعغفقكلمنهيئ')


def shape(text):
    return get_display(arabic_reshaper.reshape(text))


def phrase_mask(phrase, px_height, band=0.24, hz=0.42, fat=0.038, stretch=0):
    """full phrase as one kashida line, returned at final resolution (alpha 0..1)"""
    words = [tatweel(w, stretch) for w in phrase.split()]
    s = ' '.join(words)
    FS = int(px_height * SS)
    font = ImageFont.truetype(FONT, FS)
    txt = shape(s)
    bb = font.getbbox(txt)
    pad = int(0.7 * FS)
    W = bb[2] - bb[0] + 2 * pad
    H = bb[3] - bb[1] + 2 * pad
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).text((pad - bb[0], pad - bb[1]), txt, font=font, fill=255)
    a = np.array(m) > 127
    st = style(a, FS, band=band, hz=hz, fat=fat, round_r=0.009)
    st = cv2.resize(st.astype(np.float32), None, fx=1.0 / SS, fy=1.0 / SS,
                    interpolation=cv2.INTER_AREA)
    ys, xs = np.nonzero(st > 0.02)
    return st[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def smooth_noise(shape_, sigma, rng):
    n = rng.normal(0, 1, shape_).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), sigma)
    return n / max(n.std(), 1e-6)


def paint_texture(mask, rng, edge_amt=0.10):
    m = (mask > 0.5).astype(np.float32)
    small = smooth_noise(m.shape, 1.2, rng)
    big = smooth_noise(m.shape, 6, rng)
    m = (cv2.GaussianBlur(m, (0, 0), 0.9) > 0.5 + edge_amt * small + 0.07 * big).astype(np.float32)
    n = rng.normal(0, 1, m.shape).astype(np.float32)
    streak = cv2.GaussianBlur(n, (0, 0), sigmaX=11, sigmaY=0.8)
    streak /= max(streak.std(), 1e-6)
    inner = cv2.erode(m, np.ones((9, 9), np.uint8)).astype(np.float32)
    rim = cv2.GaussianBlur(m - inner, (0, 0), 4)
    m = m * (~((streak + 1.6 * rim) > 2.25))
    chip = smooth_noise(m.shape, 14, rng)
    inner2 = cv2.erode(m, np.ones((15, 15), np.uint8)).astype(np.float32)
    rim2 = cv2.GaussianBlur(m - inner2, (0, 0), 5)
    m = m * ((chip < 2.35) | (rim2 < 0.30))
    brush = cv2.GaussianBlur(rng.normal(0, 1, m.shape).astype(np.float32), (0, 0),
                             sigmaX=14, sigmaY=1.5)
    brush /= max(brush.std(), 1e-6)
    grain = smooth_noise(m.shape, 0.9, rng)
    m = m * np.clip(0.965 + 0.035 * brush + 0.05 * grain, 0, 1.1)
    return np.clip(m, 0, 1)


def splatter(mask, rng, n_per_edge=0.05):
    H, W = mask.shape
    img = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(img)
    mg = (mask > 0.5).astype(np.uint8)
    edge = (cv2.dilate(mg, np.ones((3, 3), np.uint8)) -
            cv2.erode(mg, np.ones((3, 3), np.uint8))) > 0
    ys, xs = np.nonzero(edge)
    if len(ys) == 0:
        return np.zeros((H, W), np.float32)
    n = int(len(ys) * n_per_edge)
    for i in rng.integers(0, len(ys), n):
        x, y = int(xs[i] + rng.normal(0, 8)), int(ys[i] + rng.normal(0, 8))
        r = float(rng.choice([0.6, 0.9, 1.3, 1.8, 2.6], p=[.34, .28, .2, .12, .06]))
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.array(img).astype(np.float32) / 255.0


def warp_place(mask, canvas_shape, angle, cx, cy):
    """rotate the mask and centre its bbox on (cx, cy) inside a full canvas"""
    H, W = canvas_shape
    h, w = mask.shape
    pad = int(max(h, w) * 0.6) + 10
    M = np.pad(mask.astype(np.float32), pad)
    hh, ww = M.shape
    R = cv2.getRotationMatrix2D((ww / 2, hh / 2), angle, 1.0)
    out = cv2.warpAffine(M, R, (ww, hh), flags=cv2.INTER_LINEAR)
    ys, xs = np.nonzero(out > 0.02)
    out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    oh, ow = out.shape
    canvas = np.zeros((H, W), np.float32)
    x0 = int(cx - ow / 2)
    y0 = int(cy - oh / 2)
    sx, sy = max(0, -x0), max(0, -y0)
    dx, dy = max(0, x0), max(0, y0)
    cw, ch = min(ow - sx, W - dx), min(oh - sy, H - dy)
    if cw > 0 and ch > 0:
        canvas[dy:dy + ch, dx:dx + cw] = out[sy:sy + ch, sx:sx + cw]
    return canvas


def render_frame(bg, shade, phrase, args, rng, size_hint):
    """words of the chunk go on the wall's two bands (like the original mural)"""
    words = phrase.split()
    slots = [args.cy1, args.cy2]
    th = np.deg2rad(abs(args.angle))
    canvas = np.zeros(bg.shape[:2], np.float32)
    for i, w in enumerate(words[:2]):
        cy = slots[i]
        m = phrase_mask(w, size_hint)
        allow = args.right - args.left
        scale = min(1.0, allow / (m.shape[1] + m.shape[0] * np.sin(th)))
        m = cv2.resize(m, (max(1, int(m.shape[1] * scale)), max(1, int(m.shape[0] * scale))),
                       interpolation=cv2.INTER_AREA)
        halfw = (m.shape[1] * np.cos(th) + m.shape[0] * np.sin(th)) / 2
        cx = args.right - halfw          # right edge anchored: words never reach the man
        canvas = np.maximum(canvas, warp_place(m, bg.shape[:2], args.angle, cx, cy))
    m = paint_texture(canvas, rng)
    m = np.maximum(m, splatter(canvas > 0.5, rng) * 0.9)
    if args.manmask and os.path.exists(args.manmask):
        mm = np.array(Image.open(args.manmask).convert('L').resize((bg.shape[1], bg.shape[0])))
        m = m * (mm < 128)
    a = np.clip(m, 0, 1)[:, :, None] * 0.985
    paint = CREAM[None, None, :] * shade[:, :, None]
    return np.clip(bg * (1 - a) + paint * a, 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bg'); ap.add_argument('srt'); ap.add_argument('out')
    ap.add_argument('--audio', default=None)
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520, help='right edge of the text block')
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--cy1', type=float, default=500, help='upper band centre y')
    ap.add_argument('--cy2', type=float, default=760, help='lower band centre y')
    ap.add_argument('--width', type=float, default=1160)
    ap.add_argument('--size', type=float, default=190, help='letter height in px')
    ap.add_argument('--manmask', default=None)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--zoom', type=float, default=1.0, help='extra zoom at the end (1.0 = none)')
    ap.add_argument('--until', type=float, default=0.0, help='hold last words until this time (0 = audio end)')
    a = ap.parse_args()

    bg = np.array(Image.open(a.bg).convert('RGB')).astype(np.float32)
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    lw = cv2.GaussianBlur(luma, (0, 0), 7)
    ref = np.median(lw[(lw > 50) & (lw < 250)])
    shade = np.clip(lw / ref, 0.32, 1.28) ** 0.85 * 1.05

    # media length: last words must stay on the wall until the voice ends
    media_len = a.until
    if media_len <= 0 and a.audio:
        r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-i', a.audio],
                           capture_output=True, text=True)
        m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr)
        if m:
            media_len = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    chunks = chunk_cues(parse_srt(a.srt))
    if media_len > chunks[-1][1]:
        s0, _, t0 = chunks[-1]
        chunks[-1] = (s0, media_len, t0)
    if chunks and chunks[0][0] > 0.02:      # bare wall before the first words
        chunks.insert(0, (0.0, chunks[0][0], ''))
    print(f'{len(chunks)} chunks, until {chunks[-1][1]:.2f}s')
    tmp = tempfile.mkdtemp()
    rng = np.random.default_rng(11)
    total = chunks[-1][1]
    fonts = []
    for i, (s0, e0, text) in enumerate(chunks):
        end = chunks[i + 1][0] if i + 1 < len(chunks) else e0
        dur = max(0.25, end - s0)
        img = render_frame(bg, shade, text, a, rng, a.size)
        p = os.path.join(tmp, f'c{i:04d}.png')
        Image.fromarray(img).save(p, compress_level=1)
        fonts.append((p, dur))
        print(f'{i:02d} {s0:6.2f}-{s0 + dur:6.2f}  {text}')
    # frame-exact: repeat every painted still for round(dur*fps) frames
    counts = [max(1, int(round(d * a.fps))) for _, d in fonts]
    want = int(round(total * a.fps))
    counts[-1] += max(0, want - sum(counts))
    if counts[-1] < 1:
        counts[-1] = 1
    seq = os.path.join(tmp, 'frames')
    os.makedirs(seq, exist_ok=True)
    n = 0
    for (p, _), c in zip(fonts, counts):
        for _ in range(c):
            os.symlink(p, os.path.join(seq, f'{n:05d}.png'))
            n += 1
    print(f'{n} frames / {n / a.fps:.2f}s')

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    vf = []
    if a.zoom > 1.0:
        vf.append("zoompan=z='min(1+{:.7f}*on,{:.3f})':x='iw/2-(iw/zoom/2)':"
                  "y='ih/2-(ih/zoom/2)':d=1:s={}x{}:fps={}".format(
                      (a.zoom - 1.0) / max(1, total * a.fps), a.zoom, W, H, a.fps))
    vf.append('format=yuv420p')
    cmd = [ff, '-y', '-framerate', str(a.fps), '-i', os.path.join(seq, '%05d.png')]
    if a.audio:
        cmd += ['-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'copy']
    cmd += ['-vf', ','.join(vf), '-r', str(a.fps),
            '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-shortest', a.out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-2500:])
        raise SystemExit(1)
    print('done', a.out)


if __name__ == '__main__':
    main()
