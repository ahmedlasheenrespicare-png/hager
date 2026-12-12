"""Lettering generator: Arabic word -> thick-kashida stencil mask."""
import arabic_reshaper, numpy as np, cv2, math
from bidi.algorithm import get_display
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

SS = 3  # supersample factor


def shape(t):
    return get_display(arabic_reshaper.reshape(t))


def render_word(word, stretch, font_path='/tmp/fonts/NotoKufi-700.ttf', size=200):
    """word: e.g. 'اتقن' ; stretch: tatweel count per gap (int or list)."""
    n = len(word)
    gaps = [word[i] for i in range(n - 1)]
    joins = ['ا', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'إ', 'أ', 'آ', 'ة', 'ء', 'ى']
    if isinstance(stretch, int):
        stretch = [stretch] * (n - 1)
    s = word[0]
    for i in range(1, n):
        prev = word[i - 1]
        t = 0 if prev in joins else stretch[i - 1]
        s += 'ـ' * t + word[i]
    FS = size * SS
    font = ImageFont.truetype(font_path, FS)
    txt = shape(s)
    bb = font.getbbox(txt)
    pad = int(0.65 * FS)
    W = bb[2] - bb[0] + 2 * pad
    H = bb[3] - bb[1] + 2 * pad
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).text((pad - bb[0], pad - bb[1]), txt, font=font, fill=255)
    a = np.array(m) > 127
    return a, FS


def style(a, FS, band=0.42, hz=0.10, fat=0.022, round_r=0.010):
    """Thicken horizontal strokes into heavy kashida bands, keep stems slim."""
    lab, n = ndimage.label(a)
    dots = np.zeros_like(a)
    body = a.copy()
    for i in range(1, n + 1):
        comp = lab == i
        ys, xs = np.nonzero(comp)
        if max(ys.max() - ys.min(), xs.max() - xs.min()) < 0.16 * FS:
            dots |= comp
            body &= ~comp
    if band > 0.02:
        k = max(3, int(hz * FS))
        core = cv2.erode(body.astype(np.uint8), np.ones((1, k), np.uint8)) > 0
        thick_k = max(3, int(band * FS))
        bars = cv2.dilate(core.astype(np.uint8), np.ones((thick_k, k), np.uint8)) > 0
        body = body | bars
    f = max(1, int(fat * FS))
    body = cv2.dilate(body.astype(np.uint8), np.ones((f, f), np.uint8)) > 0
    dots = cv2.dilate(dots.astype(np.uint8), np.ones((max(1, f // 2), max(1, f // 2)), np.uint8)) > 0
    # square Kufi dots
    dl, dn = ndimage.label(dots)
    sq = np.zeros_like(dots, np.uint8)
    for i in range(1, dn + 1):
        ys, xs = np.nonzero(dl == i)
        if len(ys) < 20:
            continue
        cy, cx = int(ys.mean()), int(xs.mean())
        side = int(round(math.sqrt(len(ys)) * 0.82))
        x0, x1 = cx - side // 2, cx + side // 2
        y0, y1 = cy - side // 2, cy + side // 2
        sq[y0:y1, x0:x1] = 255
    dots = sq > 0
    comb = (body | dots).astype(np.uint8)
    comb = cv2.GaussianBlur(comb.astype(np.float32), (0, 0), max(1.0, round_r * FS))
    return comb > 0.5


if __name__ == '__main__':
    import sys
    for w, st in [('اتقن', 10), ('شغلك', 10)]:
        a, FS = render_word(w, st, size=200)
        s = style(a, FS)
        img = np.where(s[:, :, None], np.array([235, 222, 200], np.uint8),
                       np.array([150, 35, 30], np.uint8)).astype(np.uint8)
        Image.fromarray(img).save(f'/tmp/work/word_{w}.png')
        print(w, s.shape)
