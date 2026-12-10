"""Word-by-word poem painted on the wall, synced to the voice.

 * every word lands on the wall at its own moment (cue time split by word length)
 * the word being spoken glows warm (#FFD9BE), the rest stay cream ink
 * a word pops in over 0.10 s; each cue stays 1.4 s after its end, then fades
 * long sentences flow onto a second page of three lines instead of shrinking

  python3 wall_words.py BG.png subs.srt out.mp4 --audio clip.mp4 --manmask mask.png
"""
import argparse, os, re, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

import imageio_ffmpeg
from wall_subs import (parse_srt, phrase_mask, paint_texture, splatter, CREAM, FONT, SS)
from letters import shape

HOT = np.array([255, 217, 190], np.float32)


# ------------------------------------------------------------------ measuring
def text_wh(word, S):
    font = ImageFont.truetype(FONT, int(S * SS))
    bb = font.getbbox(shape(word))
    return (bb[2] - bb[0]) / SS, (bb[3] - bb[1]) / SS


def _linew(line, S, gap_r=0.30):
    return sum(c[1] for c in line) + gap_r * S * (len(line) - 1)


def pack(words, S, maxw, gap_r=0.30, min_scale=0.62):
    """one word per line like the mural; only short lines take a second word"""
    lines, cur = [], []
    for i, w in enumerate(words):
        ww, hh = text_wh(w, S)
        if not cur:
            cur = [(i, ww, hh)]
            continue
        cand = cur + [(i, ww, hh)]
        short = _linew(cur, S, gap_r) < 0.50 * maxw
        if short and min(1.0, maxw / _linew(cand, S, gap_r)) >= min_scale:
            cur = cand
        else:
            lines.append(cur)
            cur = [(i, ww, hh)]
    if cur:
        lines.append(cur)
    # too many lines -> merge the cheapest adjacent pair that still reads big
    while len(lines) > 3:
        best, bi = 9e9, None
        for k in range(len(lines) - 1):
            cand = lines[k] + lines[k + 1]
            tot = _linew(cand, S, gap_r)
            if tot < best and min(1.0, maxw / tot) >= min_scale:
                best, bi = tot, k
        if bi is None:
            break
        lines[bi:bi + 2] = [lines[bi] + lines[bi + 1]]
    return [(line, min(1.0, maxw / _linew(line, S, gap_r))) for line in lines]


def fit_size(words, maxw, top=150, floor=110):
    for S in range(top, floor - 1, -5):
        if len(pack(words, S, maxw)) <= 3:
            return S
    return 125


def rotated(a, angle):
    pad = int(max(a.shape) * 0.6) + 10
    M = np.pad(a.astype(np.float32), pad)
    R = cv2.getRotationMatrix2D((M.shape[1] / 2, M.shape[0] / 2), angle, 1.0)
    out = cv2.warpAffine(M, R, (M.shape[1], M.shape[0]), flags=cv2.INTER_LINEAR)
    ys, xs = np.nonzero(out > 0.02)
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def build_cue(words, times, S, lines, args, shade, manmask):
    """returns sprites with page numbers"""
    Hc, Wc = shade.shape[:2]
    maxw = args.right - args.left
    gap = 0.30 * S
    sprites = []
    for li, (line, sc) in enumerate(lines):
        page, band = li // 3, li % 3
        nbands = 3 if len(lines) - page * 3 >= 3 else len(lines) - page * 3
        if nbands == 1:
            bands = [570]
        elif nbands == 2:
            bands = [485, 665]
        else:
            bands = [400, 565, 730]
        cy0 = bands[band]
        cursor = args.right
        for (wi, ww, hh) in line:
            word = words[wi]
            m = phrase_mask(word, S * sc)
            rng = np.random.default_rng(abs(hash(word)) % (2 ** 31))
            a = paint_texture(m, rng)
            a = np.maximum(a, splatter(m > 0.5, rng) * 0.9)
            a = rotated(a, args.angle)
            oh, ow = a.shape
            cx = cursor - ow / 2
            cy = cy0 + (args.right - cx) * np.tan(np.deg2rad(abs(args.angle)))
            x0 = int(round(cx - ow / 2)); y0 = int(round(cy - oh / 2))
            x0 = max(2, min(x0, Wc - ow - 1)); y0 = max(2, min(y0, Hc - oh - 1))
            sh = shade[y0:y0 + oh, x0:x0 + ow]
            mm = manmask[y0:y0 + oh, x0:x0 + ow]
            al = a * (mm < 128)
            rgb_c = np.clip(CREAM[None, None, :] * sh[:, :, None], 0, 255)
            rgb_h = np.clip(HOT[None, None, :] * (0.45 + 0.55 * sh[:, :, None]), 0, 255)
            sprites.append(dict(al=al.astype(np.float32),
                                rc=rgb_c.astype(np.float32), rh=rgb_h.astype(np.float32),
                                x0=x0, y0=y0, cx=cx, cy=cy, page=page,
                                t0=times[wi][0], t1=times[wi][1]))
            cursor -= ow + gap
    return sprites


def render_at(t, built, bg, a):
    H, W = bg.shape[:2]
    canvas = bg.copy()
    cue = None
    for c in built:
        if c['start'] <= t < c['vis_end']:
            cue = c
    if cue is None:
        return canvas
    hold_end = 1e9 if cue.get('last') else cue['end'] + a.hold
    mul = 1.0 if t < hold_end else max(0.0, 1.0 - (t - hold_end) / max(a.fade, 1e-3))
    for pg, p_start in cue['pages']:
        if t < p_start:
            continue
        pmul = mul
        if pg + 1 in cue['page_start']:
            nxt = cue['page_start'][pg + 1]
            if t >= nxt:
                pmul *= max(0.0, 1.0 - (t - nxt) / 0.25)
        for sp in cue['sprites']:
            if sp['page'] != pg or t < sp['t0']:
                continue
            age = t - sp['t0']
            k, amp = 1.0, 1.0
            if age < a.pop:
                u = age / a.pop
                k = 0.90 + 0.10 * u
                amp = min(1.0, u * 2.2)
            hot = sp['t0'] <= t < sp['t1']
            al, rgb = sp['al'], (sp['rh'] if hot else sp['rc'])
            if k != 1.0:
                hh, ww = al.shape
                nh, nw = max(1, int(hh * k)), max(1, int(ww * k))
                al = cv2.resize(al, (nw, nh), interpolation=cv2.INTER_LINEAR)
                rgb = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LINEAR)
                x0 = int(round(sp['cx'] - nw / 2)); y0 = int(round(sp['cy'] - nh / 2))
            else:
                x0, y0 = sp['x0'], sp['y0']
            hh, ww = al.shape
            x0 = max(0, x0); y0 = max(0, y0)
            x1, y1 = min(W, x0 + ww), min(H, y0 + hh)
            ww, hh = x1 - x0, y1 - y0
            if ww <= 0 or hh <= 0:
                continue
            al2 = al[:hh, :ww, None] * (amp * pmul)
            rgb = rgb[:hh, :ww]
            reg = canvas[y0:y1, x0:x1]
            canvas[y0:y1, x0:x1] = reg * (1 - al2) + rgb * al2
    return canvas


def prep_cues(cues, args, shade, manmask, total):
    built = []
    for i, (s0, e0, text) in enumerate(cues):
        words = text.split()
        wts = [len(w) + 1 for w in words]
        acc, times, tot = 0.0, [], float(sum(wts))
        for w in wts:
            times.append((s0 + (e0 - s0) * acc / tot, s0 + (e0 - s0) * (acc + w) / tot))
            acc += w
        S = fit_size(words, args.right - args.left)
        lines = pack(words, S, args.right - args.left)
        sprites = build_cue(words, times, S, lines, args, shade, manmask)
        page_start = {}
        for sp in sprites:
            page_start[sp['page']] = min(page_start.get(sp['page'], 1e9), sp['t0'])
        last = i + 1 >= len(cues)
        vis_end = total if last else min(cues[i + 1][0], e0 + args.hold + args.fade)
        built.append(dict(start=s0, end=e0, vis_end=vis_end, sprites=sprites, last=last,
                          pages=sorted(page_start.items()), page_start=page_start))
        print(f'{s0:6.2f}-{e0:6.2f} S={S} lines={len(lines)} '
              f'pages={max(page_start) + 1}  {text}')
    return built


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bg'); ap.add_argument('srt'); ap.add_argument('out')
    ap.add_argument('--audio', default=None)
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520)
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--hold', type=float, default=1.4)
    ap.add_argument('--fade', type=float, default=0.35)
    ap.add_argument('--pop', type=float, default=0.10)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--zoom', type=float, default=1.06)
    ap.add_argument('--until', type=float, default=0.0)
    a = ap.parse_args()

    bg = np.array(Image.open(a.bg).convert('RGB')).astype(np.float32)
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    lw = cv2.GaussianBlur(luma, (0, 0), 7)
    ref = np.median(lw[(lw > 50) & (lw < 250)])
    shade = np.clip(lw / ref, 0.32, 1.28) ** 0.85 * 1.05
    manmask = np.array(Image.open(a.manmask).convert('L').resize((W, H)))

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = a.until
    if total <= 0 and a.audio:
        r = subprocess.run([ff, '-i', a.audio], capture_output=True, text=True)
        m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr)
        if m:
            total = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))

    cues = parse_srt(a.srt)
    total = max(total, cues[-1][1])
    built = prep_cues(cues, a, shade, manmask, total)

    nfr = int(round(total * a.fps))
    cmd = [ff, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
           '-r', str(a.fps), '-i', '-']
    if a.audio:
        cmd += ['-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'copy']
    vf = []
    if a.zoom > 1.0:
        vf.append("zoompan=z='min(1+{:.7f}*on,{:.3f})':x='iw/2-(iw/zoom/2)':"
                  "y='ih/2-(ih/zoom/2)':d=1:s={}x{}:fps={}".format(
                      (a.zoom - 1.0) / max(1, nfr), a.zoom, W, H, a.fps))
    vf.append('format=yuv420p')
    cmd += ['-vf', ','.join(vf), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium',
            '-shortest', a.out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                            stderr=subprocess.PIPE)
    for f in range(nfr):
        proc.stdin.write(np.clip(render_at(f / a.fps, built, bg, a), 0, 255)
                         .astype(np.uint8).tobytes())
        if f % 300 == 0:
            print(f'  frame {f}/{nfr}', flush=True)
    proc.stdin.close()
    err = proc.stderr.read().decode('utf-8', 'replace')
    if proc.wait():
        print(err[-2500:])
        raise SystemExit(1)
    print('done', a.out)


if __name__ == '__main__':
    main()
