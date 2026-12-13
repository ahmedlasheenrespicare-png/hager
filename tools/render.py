"""Render the vertical (1080x1920) cinematic photo reel, in the style of the
reference TikTok edit: slow zooms, warm/cool grade, grain, animated Arabic
captions with soft shadow, and a flash crossfade between the two photos.
"""
import os
import sys
import math
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

import tools.text as T

W, H = 1080, 1920
FPS = 25
DUR = 22.6

PHOTO1 = "assets/ref/clPa3GjP65WiCbz6iEuaBUitjuzNYpm1p0jKUYUArQE.png"   # seated, front
PHOTO2 = "assets/ref/character-tuxedo-profile-v3.png"                    # profile, dark

FONT_BOLD = "assets/fonts/cairo-arabic-800-normal.ttf"
FONT_MED = "assets/fonts/cairo-arabic-700-normal.ttf"

# --------------------------------------------------------------------- grid
# 94.5 BPM (tempo of the reference edit), first downbeat at BEAT0.
BPM = 94.5
BEAT0 = 0.62
BEAT = 60.0 / BPM
FLASH_T = round(BEAT0 + 16 * BEAT, 3)      # photo change, on a bar line
XF = 0.55                                   # crossfade length

# caption timeline: (start, end, text)
CAPTIONS = [
    "ولآ حَاجة تِشغِلني أنا رايق",
    "على مين هتزعل وإنتَ ضايق",
    "كِلّها فِتات مواجع غايبة",
    "مِش واخدة على قلبي بصبرني",
    "ولآ حَاجة تِشغِلني أنا رايق",
    "على مين هتزعل وإنتِ ضايق",
    "على حالي كِلّه بيحسدني",
    "ولآ حَاجة تِشغِلني أنا رايق",
]
# every caption changes on a bar line (4 beats), same grid as the camera punch
CAP_BEATS = 4
CAPTIONS = [
    (round(BEAT0 + k * CAP_BEATS * BEAT, 3),
     round(BEAT0 + (k + 1) * CAP_BEATS * BEAT - 0.02, 3), txt)
    for k, txt in enumerate(CAPTIONS)
]

CAP_Y = 0.648      # caption centre, fraction of height
CAP_MAXW = 0.76    # max caption width, fraction of width
LINE_GAP = 1.42
CAP_PX = 128



# --------------------------------------------------------------------- utils
def ease_out(x):
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    return 3 * x * x - 2 * x * x * x


def clamp01(x):
    return 0.0 if x < 0 else (1.0 if x > 1 else x)


def lerp(a, b, t):
    return a + (b - a) * t


# -------------------------------------------------------------------- punch
PUNCH_AMP = 0.030          # zoom punch magnitude (fraction of frame)
PUNCH_ROT_AMP = 0.60       # degrees of counter-roll on a hit
PUNCH_BLUR = 0.55          # blur whip strength
FLASH_AMP = 0.075          # light flash on the accent beats


def beat_index(t):
    return int(round((t - BEAT0) / BEAT))


def pulse_state(t):
    """Camera impulse for the hit nearest t -> (zoom, dx, dy, roll, blur, flash)."""
    if t < BEAT0 - 0.06:
        return 1.0, 0.0, 0.0, 0.0, 0.0, 0.0
    ph = ((t - BEAT0) % BEAT)
    accent = (beat_index(t) % 4 == 0)
    amp = PUNCH_AMP * (1.30 if accent else 1.0)
    env = math.exp(-ph / (0.135 if accent else 0.105))
    env *= 1.0 + 0.40 * math.exp(-ph / 0.020)       # snap, not a swell
    zoom = 1.0 + amp * env
    tremble = env * math.exp(-ph / 0.045)
    dx = 0.012 * tremble * math.sin(ph * 2 * math.pi * 11.0)
    dy = 0.010 * tremble * math.sin(ph * 2 * math.pi * 13.0 + 1.7)
    roll = PUNCH_ROT_AMP * tremble * math.sin(ph * 2 * math.pi * 7.0 + 0.6)
    blur = PUNCH_BLUR * env
    flash = (FLASH_AMP if accent else FLASH_AMP * 0.30) * env
    return zoom, dx, dy, roll, blur, flash


PUNCH_Z, PUNCH_PAN, PUNCH_ROT = 1.0, (0.0, 0.0), 0.0


def zoom_blur(im, amount):
    """Radial (zoom) blur by averaging scaled copies -- the 'whip' on a hit."""
    if amount <= 0.05:
        return im
    steps = 5
    acc = np.zeros((H, W, 3), np.float32)
    wsum = 0.0
    for k in range(steps):
        f = 1.0 + amount * 0.105 * k / steps
        cw, ch = W / f, H / f
        x0, y0 = (W - cw) / 2, (H - ch) / 2
        sm = im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
        w = 1.0 - k / (steps + 1.0)
        acc += np.asarray(sm, np.float32) * w
        wsum += w
    acc /= wsum
    base = np.asarray(im, np.float32)
    k = min(0.72, amount * 0.78)
    out = base * (1 - k) + acc * k
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


# ------------------------------------------------------------------ sources
SOURCE_SPEC = {
    # path: (crop box or None, (pad_top, pad_bottom), vertical centre bias)
    PHOTO1: ((110, 50, 720, 1136), (0, 0), 0.5),
    PHOTO2: (None, (90, 120), 0.46),
}


def load_source(path):
    """Crop to a well-composed 9:16 region and upscale once to a working canvas."""
    box, pad, _ = SOURCE_SPEC[path]
    im = Image.open(path).convert("RGB")
    if pad != (0, 0):
        w, h = im.size
        canvas = Image.new("RGB", (w, h + sum(pad)), (10, 8, 8))
        canvas.paste(im, (0, pad[0]))
        im = canvas
    if box is not None:
        im = im.crop(box)
    w, h = im.size
    ar = W / H
    if w / h > ar:                       # too wide -> trim the sides
        nw = int(round(h * ar))
        x0 = (w - nw) // 2
        im = im.crop((x0, 0, x0 + nw, h))
    else:                                # too tall -> trim top/bottom
        nh = int(round(w / ar))
        y0 = int((h - nh) * 0.34)
        im = im.crop((0, y0, w, y0 + nh))
    up = (int(W * 1.22), int(H * 1.22))
    im = im.resize(up, Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2.4, percent=72, threshold=2))
    return im


def camera_frame(src, t_sec, zoom0, zoom1, ease="out", drift=(0.0, 0.0),
                 roll=0.0, pan=(0.0, 0.0)):
    """Crop a moving window out of the working canvas -> 1080x1920 frame.

    `zoom` is multiplied by the beat punch, `pan` is an extra offset in
    fractions of the available slack, `roll` tilts the frame (degrees).
    """
    p = clamp01(t_sec / max(DUR, 1e-6))
    e = ease_out(p) if ease == "out" else ease_in_out(p)
    z = lerp(zoom0, zoom1, e) * PUNCH_Z if PUNCH_Z else lerp(zoom0, zoom1, e)
    sw, sh = src.size
    cw, ch = sw / z, sh / z
    slack_x, slack_y = sw - cw, sh - ch
    cx = clamp01(0.5 + drift[0] * e + PUNCH_PAN[0] + pan[0])
    cy = clamp01(0.5 + drift[1] * e + PUNCH_PAN[1] + pan[1])
    x0 = float(np.clip(slack_x * cx, 0, slack_x))
    y0 = float(np.clip(slack_y * cy, 0, slack_y))
    im = src.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
    deg = roll + PUNCH_ROT
    if abs(deg) > 0.01:
        # over-size before rotating so no empty corners appear
        k = 1.0 + abs(math.radians(deg)) * 1.35
        big = im.resize((int(W * k), int(H * k)), Image.BILINEAR)
        big = big.rotate(deg, resample=Image.BILINEAR)
        ox = (big.width - W) // 2
        oy = (big.height - H) // 2
        im = big.crop((ox, oy, ox + W, oy + H))
    return im


# -------------------------------------------------------------------- grade
def build_grade_lut():
    """Filmic S-curve with warm highlights, cool shadows, gentle saturation."""
    x = np.linspace(0, 1, 256)
    # gentle S curve, slightly lifted toe
    s = x + 0.10 * np.sin(np.pi * np.clip(x * 0.98 + 0.01, 0, 1)) * (1 - x) ** 0.45
    s = np.clip(s, 0, 1)
    mid = np.exp(-((s - 0.45) ** 2) / 0.10)          # midtone mask
    r = np.clip(s * 1.055 + 0.014 + 0.012 * mid, 0, 1)
    g = np.clip(s * 1.008 + 0.008 + 0.004 * mid, 0, 1)
    b = np.clip(s * 0.940 + 0.042 * (1 - s) ** 1.6, 0, 1)
    return np.clip(np.stack([r, g, b], axis=1) * 255, 0, 255).astype(np.uint8)


LUT = build_grade_lut()


def grade(im):
    a = np.array(im)
    idx = a
    out = np.empty_like(a)
    for c in range(3):
        out[:, :, c] = LUT[:, c][idx[:, :, c]]
    # keep some skin richness, then lean filmic
    grey = (out[:, :, 0] * 0.299 + out[:, :, 1] * 0.587 + out[:, :, 2] * 0.114)
    out = (out * 1.04 - grey[:, :, None] * 0.04)      # +4% saturation
    out = (out * 0.955 + grey[:, :, None] * 0.045)    # then a hair of filmic pull
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def build_vignette():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy = W * 0.5, H * 0.46
    d = np.sqrt(((x - cx) / (W * 0.72)) ** 2 + ((y - cy) / (H * 0.62)) ** 2)
    v = np.clip(1.0 - 0.62 * np.clip(d - 0.42, 0, None) ** 1.5, 0, 1)
    # extra darkening at the very bottom (caption legibility)
    v *= 1 - 0.22 * np.clip((y / H - 0.78) / 0.22, 0, 1) ** 1.3
    return v[:, :, None].astype(np.float32)


VIG = build_vignette()

_rng = np.random.default_rng(3)
GRAIN = []
for _ in range(10):
    g = _rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
    g = np.repeat(np.repeat(g, 2, 0), 2, 1)[:H, :W]
    g = g * 5.2 + 128.0
    GRAIN.append(np.clip(g, 0, 255).astype(np.uint8))


def add_grain(im, idx):
    a = np.array(im).astype(np.int16)
    g = GRAIN[idx % len(GRAIN)].astype(np.int16) - 128
    a = np.clip(a + g[:, :, None], 0, 255).astype(np.uint8)
    return Image.fromarray(a)


# ------------------------------------------------------------------ captions
def wrap_lines(text, px, maxw_px):
    """Greedy wrap on word boundaries; return (lines, px_used)."""
    def wid(t, p):
        return T.text_width(FONT_BOLD, t, p)

    px_used = px
    w = wid(text, px_used)
    if w > maxw_px:                      # shrink to fit on one line first
        px_used = max(20, int(px * maxw_px / w))
    words = text.split(" ")
    if wid(text, px_used) <= maxw_px:
        return [text], px_used
    lines, cur = [], ""
    for word in words:
        cand = (cur + " " + word).strip()
        if not cur or wid(cand, px_used) <= maxw_px:
            cur = cand
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    # balance the visual weight of two lines
    if len(lines) == 2:
        a, b = lines
        if len(b.split()) > len(a.split()) and len(a.split()) < 3:
            # move a word down for a more even rag
            w2 = a.split()
            if len(w2) > 2:
                lines = [" ".join(w2[:-1]), w2[-1] + " " + b]
    return lines, px_used


def _ink_mask(text, px):
    mask, _ = T.render_text(text, FONT_BOLD, px)
    return Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8))


def build_caption(text, px=CAP_PX, maxw_px=int(W * CAP_MAXW)):
    """Render a (possibly two-line) caption: white type, soft shadow, thin rim."""
    lines, upx = wrap_lines(text, px, maxw_px)
    asc = T.load_font(FONT_BOLD, upx)["ascent"]
    line_step = int(asc * LINE_GAP)
    masks = [_ink_mask(l, upx) for l in lines]
    mh, mw = masks[0].size[1], max(m.width for m in masks)
    block_h = line_step * (len(masks) - 1) + mh
    pad = 36
    size = (mw + pad * 2, block_h + pad * 2)

    ink = Image.new("L", size, 0)
    for k, m in enumerate(masks):
        ink.paste(m, (pad + (mw - m.width) // 2, pad + k * line_step))

    sh = ink.point(lambda v: int(v * 0.85)).filter(ImageFilter.GaussianBlur(9))
    shadow = Image.new("RGBA", size, (0, 0, 0, 0))
    shadow.putalpha(sh)

    wide = ink.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.3))
    rim = ImageChops.subtract(wide, ink).filter(ImageFilter.GaussianBlur(0.7))
    rim_img = Image.new("RGBA", size, (0, 0, 0, 0))
    rim_img.putalpha(rim.point(lambda v: int(v * 0.65)))

    fill = Image.new("RGBA", size, (0, 0, 0, 0))
    fill.paste((253, 252, 250, 255), (0, 0), ink)

    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    canvas = Image.alpha_composite(canvas, shadow)
    canvas = Image.alpha_composite(canvas, rim_img)
    canvas = Image.alpha_composite(canvas, fill)
    return canvas


CAP_IMGS = {t: build_caption(t) for _, _, t in CAPTIONS}


def paste_caption(base, t):
    """Composite every caption that is live at time t with pop/fade animation."""
    cy = int(H * CAP_Y)
    for s, e, text in CAPTIONS:
        if not (s <= t <= e):
            continue
        img = CAP_IMGS[text]
        fin = clamp01((t - s) / 0.32)
        fout = clamp01((e - t) / 0.28)
        if fin <= 0 or fout <= 0:
            continue
        pop = 1.0 + 0.065 * (1 - ease_out(fin))       # 1.065 -> 1.000
        alpha = min(ease_out(fin), fout) * 255
        yy = cy - int(30 * (1 - ease_out(fin)))       # slight rise on entry
        im = img
        if abs(pop - 1.0) > 0.002:
            im = img.resize((int(img.width * pop), int(img.height * pop)),
                            Image.LANCZOS)
        if alpha < 254:
            im = im.copy()
            im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha / 255)))
        base.alpha_composite(im, (W // 2 - im.width // 2, yy - im.height // 2))


def draw_labels(im, t):
    d = ImageDraw.Draw(im)
    # "AI-generated" disclosure, bottom-left, like the reference edit
    a = clamp01((t - 0.4) / 0.8)
    if a > 0:
        try:
            from PIL import ImageFont
            f = ImageFont.truetype("assets/fonts/cairo-latin-400-normal.ttf", 26) \
                if os.path.exists("assets/fonts/cairo-latin-400-normal.ttf") else None
        except Exception:
            f = None
        txt = "AI-generated"
        if f is not None:
            d.text((34, H - 74), txt, font=f,
                   fill=(235, 235, 235, int(200 * a)))
        else:
            d.text((34, H - 74), txt, fill=(235, 235, 235, int(200 * a)))
    return im


# --------------------------------------------------------------------- main
def render_frame(i, src1, src2):
    global PUNCH_Z, PUNCH_PAN, PUNCH_ROT
    t = i / FPS
    pz, pdx, pdy, prot, pblur, pflash = pulse_state(t)

    # ---- photo A : slow push-in ; photo B : slow pull-out
    PUNCH_Z, PUNCH_PAN, PUNCH_ROT = pz, (pdx, pdy), prot
    frameA = camera_frame(src1, t, 1.0, 1.075, "out", drift=(0.0, -0.012))
    frameB = camera_frame(src2, max(t - FLASH_T, 0) / (DUR - FLASH_T),
                          1.085, 1.0, "in", drift=(0.0, 0.01))
    PUNCH_Z, PUNCH_PAN, PUNCH_ROT = 1.0, (0.0, 0.0), 0.0

    im = frameA
    if FLASH_T - XF / 2 <= t <= FLASH_T + XF / 2:
        p = clamp01((t - (FLASH_T - XF / 2)) / XF)
        im = Image.blend(frameA, frameB, ease_in_out(p))
    elif t > FLASH_T + XF / 2:
        im = frameB

    # whip / zoom blur on the hit
    if pblur > 0.05:
        im = zoom_blur(im, pblur)

    im = grade(im)
    arr = np.asarray(im, np.float32) * VIG
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    im = add_grain(im, i)

    # beat flash (light bloom) -- sits under the captions
    if pflash > 0.004:
        fl = Image.new("RGB", (W, H), (255, 250, 242))
        im = Image.blend(im, fl, min(0.13, pflash))

    im = im.convert("RGBA")
    paste_caption(im, t)
    im = draw_labels(im, t)

    fade_in = clamp01(t / 0.55)
    fade_out = clamp01((DUR - 1.55 - t) / 1.25)
    k = min(ease_out(fade_in), ease_out(fade_out))
    if k < 0.999:
        a = np.asarray(im, np.float32)
        a[:, :, :3] *= k
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return im.convert("RGB")


def frame_worker(args):
    i, path = args
    return i, path


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    src1, src2 = load_source(PHOTO1), load_source(PHOTO2)

    if mode == "preview":
        times = [float(x) for x in sys.argv[2].split(",")]
        for t in times:
            im = render_frame(int(round(t * FPS)), src1, src2)
            im.resize((432, 768), Image.LANCZOS).save(f"build/prev_{t:.2f}.png")
            im.save(f"build/full_{t:.2f}.png")
            print("preview", t)
        return

    out_dir = "build/frames"
    os.makedirs(out_dir, exist_ok=True)
    n = int(round(DUR * FPS))
    for i in range(n):
        im = render_frame(i, src1, src2)
        im.save(f"{out_dir}/f_{i:05d}.png", compress_level=1)
        if i % 50 == 0:
            print(f"{i}/{n}", flush=True)
    print("frames done", n)


if __name__ == "__main__":
    main()
