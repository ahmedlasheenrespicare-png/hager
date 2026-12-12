"""Word-by-word poem painted on the wall, synced to the voice.

 * word timing: syllable weights, then each boundary snaps to the quietest
   point of the real audio envelope nearby (so the ink lands on the spoken word)
 * the word being spoken glows warm (#FFD9BE + soft halo), the rest stay cream
 * every new word drops a few wet paint specks under it for 0.45 s
 * long sentences scroll up the wall (teleprompter) instead of flipping pages
 * each cue stays 1.4 s after its end, then melts; the film ends on black with
   the poem's first line as a title

  python3 wall_words.py BG.png subs.srt out.mp4 --audio clip.mp4 --manmask mask.png
"""
import argparse, os, re, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

import imageio_ffmpeg
from wall_subs import (parse_srt, phrase_mask, paint_texture, splatter, CREAM, FONT, SS)
from letters import shape

HOT = np.array([255, 217, 190], np.float32)
AR = set('ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي')
LONG = set('اوىي')


# ------------------------------------------------------------------ timing
def est_syllables(w):
    letters = [c for c in w if c in AR]
    if not letters:
        return 1.0
    lv = sum(1 for i, c in enumerate(letters) if c in LONG and i > 0)
    cons = len(letters) - lv
    return max(1.0, cons / 1.55 + 0.35 * lv)


def load_env(path, sr=100):
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.run([ff, '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000',
                          '-f', 's16le', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    hop = 160
    n = len(a) // hop
    if n == 0:
        return np.ones(10, np.float32)
    e = np.sqrt((a[:n * hop].reshape(n, hop) ** 2).mean(1))
    k = np.exp(-0.5 * (np.arange(-8, 9) / 3.0) ** 2)
    k /= k.sum()
    e = np.convolve(e, k, 'same')
    return (e / (np.percentile(e, 97) + 1e-9)).astype(np.float32)


def word_windows(words, t0, t1, env, sr=100, snap=0.10, mingap=0.09):
    wts = [est_syllables(w) + 0.25 for w in words]
    tot = sum(wts)
    bounds, acc = [], 0.0
    for w in wts[:-1]:
        acc += w
        bounds.append(t0 + (t1 - t0) * acc / tot)
    snapped, prev = [], t0
    for i, b in enumerate(bounds):
        lo = max(0, int((b - snap) * sr)); hi = min(len(env), int((b + snap) * sr))
        nb = b
        if hi > lo + 2:
            nb = (lo + int(np.argmin(env[lo:hi]))) / sr
        nb = max(nb, prev + mingap)
        nb = min(nb, t1 - mingap * (len(bounds) - i))
        snapped.append(nb); prev = nb
    edges = [t0] + snapped + [t1]
    return [(edges[k], edges[k + 1]) for k in range(len(words))]


# ------------------------------------------------------------------ layout
def text_wh(word, S):
    font = ImageFont.truetype(FONT, int(S * SS))
    bb = font.getbbox(shape(word))
    return (bb[2] - bb[0]) / SS, (bb[3] - bb[1]) / SS


def _linew(line, S, gap_r=0.30):
    return sum(c[1] for c in line) + gap_r * S * (len(line) - 1)


def pack(words, S, maxw, gap_r=0.30, min_scale=0.62):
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
    return [(line, min(1.0, maxw / _linew(line, S, gap_r))) for line in lines]


def fit_size(words, maxw, top=150, floor=118):
    best = floor
    for S in range(top, floor - 1, -5):
        best = S
        if len(pack(words, S, maxw)) <= 3:
            return S
    return best


def rotated(a, angle):
    pad = int(max(a.shape) * 0.6) + 10
    M = np.pad(a.astype(np.float32), pad)
    R = cv2.getRotationMatrix2D((M.shape[1] / 2, M.shape[0] / 2), angle, 1.0)
    out = cv2.warpAffine(M, R, (M.shape[1], M.shape[0]), flags=cv2.INTER_LINEAR)
    ys, xs = np.nonzero(out > 0.02)
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def make_drips(al, rng, n=14, pad=42):
    """wet paint specks hanging under a word that has just been written"""
    h, w = al.shape
    d = np.zeros((h + pad, w), np.float32)
    cols = np.nonzero(al[int(h * 0.45):, :].max(0) > 0.5)[0]
    if len(cols) == 0:
        return d
    for _ in range(2):                                   # two fat blobs
        x = int(rng.choice(cols)); y = int(h * 0.55 + rng.uniform(0, h * 0.5))
        y = max(3, min(h + pad - 4, y))
        cv2.circle(d, (x, y), int(rng.uniform(5, 8)), 1.0, -1)
        cv2.line(d, (x, y - int(rng.integers(6, 24))), (x, y + int(rng.integers(4, 16))), 1.0, 2)
    for _ in range(n):
        x = int(rng.choice(cols) + rng.integers(-3, 4))
        x = max(0, min(w - 1, x))
        y = int(h * 0.55 + rng.uniform(0, h * 0.55 + pad))
        y = max(2, min(h + pad - 3, y))
        cv2.circle(d, (x, y), int(max(1, round(rng.uniform(2.2, 6.0)))), 1.0, -1)
        if rng.random() < 0.6:
            cv2.line(d, (x, y - int(rng.integers(4, 26))), (x, y), 1.0, 2)
    return cv2.GaussianBlur(d, (0, 0), 0.55)


def build_cue(words, times, S, lines, args):
    """two passes: paint every word, then stack the lines by their real ink"""
    maxw = args.right - args.left
    gap = 0.30 * S
    tn = np.tan(np.deg2rad(abs(args.angle)))
    items = []
    for li, (line, sc) in enumerate(lines):
        cursor = args.right
        for (wi, ww, hh) in line:
            word = words[wi]
            m = phrase_mask(word, S * sc)
            rng = np.random.default_rng(abs(hash(word)) % (2 ** 31))
            a = paint_texture(m, rng)
            a = np.maximum(a, splatter(m > 0.5, rng) * 0.9)
            a = rotated(a, args.angle)
            oh, ow = a.shape
            rows = np.nonzero(a.max(1) > 0.5)[0]
            if len(rows) == 0:
                cursor -= ow + gap
                continue
            items.append(dict(al=a.astype(np.float32),
                              glow=(1.15 * np.clip(cv2.GaussianBlur(a, (0, 0), 4.0) - a, 0, 1) +
                                    0.55 * np.clip(cv2.GaussianBlur(a, (0, 0), 13.0) - a, 0, 1)),
                              drip=make_drips(a, rng),
                              line=li, cx=cursor - ow / 2, ow=ow, oh=oh,
                              ink0=int(rows.min()), ink1=int(rows.max()),
                              t0=times[wi][0], t1=times[wi][1]))
            cursor -= ow + gap
    if not items:
        return [], 170.0
    ink = {}
    for it in items:
        ink[it['line']] = max(ink.get(it['line'], 0), it['ink1'] - it['ink0'])
    spacing = float(min(205.0, max(172.0, max(ink.values()) + 24)))
    base = 0.0 if len(lines) > 3 else (3 - len(lines)) / 2.0
    for it in items:
        slot = it['line'] + base
        cy = args.center + (slot - 1.0) * spacing + (args.right - it['cx']) * tn
        it['slot'] = slot
        it['x0'] = int(round(it['cx'] - it['ow'] / 2))
        it['y0'] = int(round(cy - (it['ink0'] + it['ink1']) / 2.0))
    return items, spacing


def scroll_state(built_cue, t, dur=0.45):
    """how many line-slots have scrolled up at time t (float, eased)"""
    s = 0.0
    for (ti, target) in built_cue['events']:
        if target <= 0:
            continue
        if t < ti:
            break
        u = min(1.0, (t - ti) / dur)
        s = max(s, target * (u * u * (3 - 2 * u)))
    return s



# ------------------------------------------------------------------ camera
def detect_beats(path, sr=100, lo_hz=170.0):
    """times of the low-end hits (the pulse the camera breathes with)"""
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.run([ff, '-v', 'error', '-i', path, '-ac', '1', '-ar', '22050',
                          '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    hop = 512
    n = len(x) // hop
    if n < 4:
        return np.array([])
    S = np.abs(np.fft.rfft(x[:n * hop].reshape(n, hop), axis=1))
    fr = np.fft.rfftfreq(hop, 1 / 22050)
    low = np.sqrt((S[:, fr < lo_hz] ** 2).sum(1))
    fps = 22050 / hop
    # resample to 100 fps
    tt = np.arange(n) / fps
    grid = np.arange(0, tt[-1], 1 / sr)
    e = np.interp(grid, tt, low)
    e = e / (np.percentile(e, 98) + 1e-9)
    beats, i = [], 1
    while i < len(e) - 1:
        if e[i] > 0.55 and e[i] >= e[i - 1] and e[i] >= e[i + 1]:
            j = i + int(0.06 * sr)
            while j < len(e) - 1 and e[j] > e[i] * 0.6:
                if e[j] > e[i]:
                    i = j
                j += 1
            beats.append(i / sr)
            i = j + int(0.12 * sr)
        else:
            i += 1
    return np.array(beats)


def pulse_at(t, beats, decay=0.11):
    if len(beats) == 0:
        return 0.0
    k = np.searchsorted(beats, t)
    v = 0.0
    for b in beats[max(0, k - 3):k]:
        v += np.exp(-(t - b) / decay)
    return min(1.6, v)


def cam_matrix(z, W, H, dx=0.0, dy=0.0):
    cx, cy = W / 2.0, H / 2.0
    return np.array([[z, 0, cx - z * cx + dx], [0, z, cy - z * cy + dy]], np.float32)


def refine_man_mask(bg, fat, th=1.50):
    """Pull the fat mask back onto the real silhouette. Redness ratio R/(G+B)
    separates him (skin, tweed, cream shirt: <1.2) from the wall and its cast
    shadow (>=1.7), so face and hair stay inside while the wall stays out."""
    from scipy import ndimage
    fat = fat > 127
    rr = bg[:, :, 0] / (bg[:, :, 1] + bg[:, :, 2] + 2.0)
    m = (rr < th) & fat
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, np.ones((5, 5))))
    lab, n = ndimage.label(m)
    if n:
        k = 1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1))))
        m = lab == k
    m = ndimage.binary_dilation(m, np.ones((7, 7)))
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, np.ones((9, 9))))
    return (m.astype(np.uint8) * 255)


def clean_plate(bg, mask, r=14):
    m = cv2.dilate((mask > 127).astype(np.uint8), np.ones((9, 9), np.uint8)) * 255
    out = cv2.inpaint(bg.astype(np.uint8), m, r, cv2.INPAINT_TELEA)
    return out.astype(np.float32)


# ------------------------------------------------------------------ render
def render_at(t, built, bg, shade, a):
    H, W = bg.shape[:2]
    canvas = bg.copy()
    cue = None
    for c in built:
        if c['start'] <= t < c['vis_end']:
            cue = c
    if cue is not None:
        hold_end = 1e9 if cue.get('last') else cue['end'] + a.hold
        mul = 1.0 if t < hold_end else max(0.0, 1.0 - (t - hold_end) / max(a.fade, 1e-3))
        sc = scroll_state(cue, t)
        for sp in cue['sprites']:
            if t < sp['t0']:
                continue
            slot = sp['slot'] - sc
            if slot < -0.95:
                continue
            fade_slot = 1.0
            if slot < -0.55:
                fade_slot = max(0.0, (slot + 0.95) / 0.4)
            if slot > 2.0:                        # entering from below the wall
                fade_slot *= max(0.0, min(1.0, (2.55 - slot) / 0.55))
            dy = int(round(-sc * cue['spacing']))
            age = t - sp['t0']
            k, amp = 1.0, 1.0
            if age < a.pop:
                u = age / a.pop
                k = 0.90 + 0.10 * u
                amp = min(1.0, u * 2.2)
            al = sp['al']
            glow = sp['glow']
            drip = sp['drip']
            if k != 1.0:
                hh, ww = al.shape
                nh, nw = max(1, int(hh * k)), max(1, int(ww * k))
                al = cv2.resize(al, (nw, nh), interpolation=cv2.INTER_LINEAR)
                glow = cv2.resize(glow, (nw, nh), interpolation=cv2.INTER_LINEAR)
                x0 = int(round(sp['cx'] - nw / 2))
                y0 = int(round(sp['y0'] + sp['oh'] / 2 + dy - nh / 2))
            else:
                x0, y0 = sp['x0'], sp['y0'] + dy
            hh, ww = al.shape
            x0c, y0c = max(0, x0), max(0, y0)
            x1, y1 = min(W, x0 + ww), min(H, y0 + hh)
            if x1 <= x0c or y1 <= y0c:
                continue
            sx, sy = x0c - x0, y0c - y0
            if age < 0.75 and drip.size:                     # wet paint specks
                dh, dw = drip.shape
                ddx0, ddy0 = max(0, sp['x0']), max(0, sp['y0'] + dy)
                ddx1 = min(W, sp['x0'] + dw); ddy1 = min(H, sp['y0'] + dy + dh)
                if ddx1 > ddx0 and ddy1 > ddy0:
                    dslice = drip[ddy0 - (sp['y0'] + dy):ddy1 - (sp['y0'] + dy),
                              ddx0 - sp['x0']:ddx1 - sp['x0']]
                    dsh = shade[ddy0:ddy1, ddx0:ddx1]
                    dm = dslice[:, :, None] * (amp * mul * fade_slot * (1 - age / 0.75))
                    dreg = canvas[ddy0:ddy1, ddx0:ddx1]
                    canvas[ddy0:ddy1, ddx0:ddx1] = np.clip(
                        dreg * (1 - dm) + (CREAM[None, None, :] * dsh[:, :, None]) * dm, 0, 255)
            al = al[sy:sy + (y1 - y0c), sx:sx + (x1 - x0c)]
            glow = glow[sy:sy + (y1 - y0c), sx:sx + (x1 - x0c)]
            drip = drip[sy:sy + (y1 - y0c), sx:sx + (x1 - x0c)]
            sh = shade[y0c:y1, x0c:x1]
            hot = sp['t0'] <= t < sp['t1']
            g = (min(1.0, (t - sp['t0']) / 0.12) *
                 min(1.0, max(0.0, (sp['t1'] - t) / 0.12)))
            reg = canvas[y0c:y1, x0c:x1]
            if hot and g > 0:                                # warm halo
                gm = (glow[:, :, None] * (0.55 * g * mul * fade_slot))
                reg = reg + (HOT[None, None, :] * sh[:, :, None]) * gm
            rgba = al[:, :, None] * (amp * mul * fade_slot)
            base_c = HOT if hot else CREAM
            col = base_c[None, None, :] * sh[:, :, None]
            canvas[y0c:y1, x0c:x1] = np.clip(reg * (1 - rgba) + col * rgba, 0, 255)
    return np.clip(canvas, 0, 255)


def end_alpha(t, built, a):
    if a.end_fade <= 0:
        return 1.0
    t0 = built[-1]['end'] + a.hold
    if t <= t0:
        return 1.0
    u = min(1.0, (t - t0) / 1.2)
    return 1.0 - (u * u * (3 - 2 * u))


def add_title(canvas, t, built, a):
    if a._title is None:
        return canvas
    al, col, x0, y0 = a._title
    t_start = built[-1]['end'] + a.hold + 1.35
    if t <= t_start:
        return canvas
    u = min(1.0, (t - t_start) / 0.6)
    H, W = canvas.shape[:2]
    hh, ww = al.shape
    x1, y1 = min(W, x0 + ww), min(H, y0 + hh)
    rg = canvas[y0:y1, x0:x1]
    aa = al[:y1 - y0, :x1 - x0, None] * u
    canvas[y0:y1, x0:x1] = rg * (1 - aa) + col[:y1 - y0, :x1 - x0] * aa
    return canvas


def prep_cues(cues, args, env, sr, total):
    built = []
    for i, (s0, e0, text) in enumerate(cues):
        words = text.split()
        S = fit_size(words, args.right - args.left)
        lines = pack(words, S, args.right - args.left)
        times = word_windows(words, s0, e0, env, sr)
        sprites, spacing = build_cue(words, times, S, lines, args)
        events = []
        seen = -1
        for sp in sorted(sprites, key=lambda s: s['t0']):
            if sp['line'] > seen:
                seen = sp['line']
                events.append((sp['t0'], max(0, sp['line'] - 2)))
        last = i + 1 >= len(cues)
        vis_end = total if last else min(cues[i + 1][0], e0 + args.hold + args.fade)
        built.append(dict(start=s0, end=e0, vis_end=vis_end, sprites=sprites, last=last,
                          events=events, spacing=spacing))
        moved = [round(times[k][0], 2) for k in range(len(words))]
        print(f'{s0:6.2f}-{e0:6.2f} S={S} lines={len(lines)} words={len(words)} '
              f't={moved}  {text}')
    return built


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bg'); ap.add_argument('srt'); ap.add_argument('out')
    ap.add_argument('--audio', default=None)
    ap.add_argument('--manmask', required=True)
    ap.add_argument('--angle', type=float, default=14.5)
    ap.add_argument('--right', type=float, default=520)
    ap.add_argument('--left', type=float, default=70)
    ap.add_argument('--center', type=float, default=505, help='vertical centre of the 3 slots')
    ap.add_argument('--hold', type=float, default=1.4)
    ap.add_argument('--fade', type=float, default=0.35)
    ap.add_argument('--pop', type=float, default=0.10)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--camera', type=int, default=1, help='beat camera on/off')
    ap.add_argument('--push', type=float, default=0.045, help='slow push-in over the poem')
    ap.add_argument('--beat-zoom', type=float, default=0.0045, help='zoom kick per bass hit')
    ap.add_argument('--pull', type=float, default=0.012, help='release at the last accent')
    ap.add_argument('--parallax', type=float, default=3.6, help='man layer drift in px')
    ap.add_argument('--zoom', type=float, default=1.0)
    ap.add_argument('--end-fade', type=float, default=1.0, help='0 = keep the wall to the end')
    ap.add_argument('--title', default='', help='small line on black at the end')
    ap.add_argument('--until', type=float, default=0.0)
    a = ap.parse_args()

    bg = np.array(Image.open(a.bg).convert('RGB')).astype(np.float32)
    H, W = bg.shape[:2]
    luma = 0.299 * bg[:, :, 0] + 0.587 * bg[:, :, 1] + 0.114 * bg[:, :, 2]
    lw = cv2.GaussianBlur(luma, (0, 0), 7)
    ref = np.median(lw[(lw > 50) & (lw < 250)])
    shade = (np.clip(lw / ref, 0.32, 1.28) ** 0.85 * 1.05).astype(np.float32)
    manmask = refine_man_mask(
        bg, np.array(Image.open(a.manmask).convert('L').resize((W, H))))
    a._shade_shape = (H, W)
    man_a = cv2.GaussianBlur((manmask > 127).astype(np.float32), (0, 0), 1.6)
    wall_plate = clean_plate(bg, manmask) if a.camera else bg
    beats = detect_beats(a.audio) if (a.camera and a.audio) else np.array([])
    if len(beats):
        print(f'{len(beats)} beats, first {beats[0]:.2f}s, '
              f'median gap {np.median(np.diff(beats)):.3f}s')

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = a.until
    if total <= 0 and a.audio:
        r = subprocess.run([ff, '-i', a.audio], capture_output=True, text=True)
        m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr)
        if m:
            total = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    cues = parse_srt(a.srt)
    total = max(total, cues[-1][1])
    env = load_env(a.audio) if a.audio else np.ones(10, np.float32)

    a._title = None
    if a.title:
        m = phrase_mask(a.title, 44)
        al = cv2.GaussianBlur(m, (0, 0), 0.4)
        col = np.repeat(CREAM[None, None, :], al.shape[0], 0).repeat(al.shape[1], 1)
        hh, ww = al.shape
        a._title = (al, col, int(W / 2 - ww / 2), int(H / 2 - hh / 2 + 30))

    built = prep_cues(cues, a, env, 100, total)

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
    t_end = built[-1]['end'] + a.hold
    for f in range(nfr):
        t = f / a.fps
        wall = render_at(t, built, wall_plate, shade, a)
        if a.camera:
            p = pulse_at(t, beats)
            z = 1.0 + a.push * min(1.0, t / max(1.0, t_end))
            z *= (1.0 + a.beat_zoom * p)
            if t > t_end - 0.9:                       # release on the last accent
                u = min(1.0, (t - (t_end - 0.9)) / 1.6)
                z *= 1.0 - a.pull * (u * u * (3 - 2 * u))
            dx = a.parallax * (np.sin(2 * np.pi * (t + 2.0) / 13.0) + 0.45 * p)
            dy = 0.6 * a.parallax * np.sin(2 * np.pi * (t + 6.0) / 17.0)
            Mw = cam_matrix(z, W, H)
            Mm = cam_matrix(z, W, H, dx, dy)
            wall = cv2.warpAffine(wall, Mw, (W, H), flags=cv2.INTER_LINEAR,
                                  borderMode=cv2.BORDER_REPLICATE)
            man_w = cv2.warpAffine(bg, Mm, (W, H), flags=cv2.INTER_LINEAR,
                                   borderMode=cv2.BORDER_REPLICATE)
            a_w = cv2.warpAffine(man_a, Mm, (W, H), flags=cv2.INTER_LINEAR,
                                 borderMode=cv2.BORDER_CONSTANT, borderValue=0)[:, :, None]
            wall = wall * (1 - a_w) + man_w * a_w
        wall *= end_alpha(t, built, a)
        wall = add_title(wall, t, built, a)
        proc.stdin.write(np.clip(wall, 0, 255).astype(np.uint8).tobytes())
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
