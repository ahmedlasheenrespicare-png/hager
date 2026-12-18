"""Wrap a photo in a dark top/bottom caption band (NY2027 poster frame)."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CREAM = (242, 233, 214)

TOP_TXT = 'THANK YOU FOR THE LESSONS'
BOT_TXT = 'A NEW BEGINNING'


def band(img, extra, top=True, darken=0.75):
    a = np.asarray(img).astype(np.float32)
    src = a[:6] if top else a[-6:]
    col = src.mean(axis=0)
    ext = np.repeat(col[np.newaxis, :, :], extra, axis=0)
    ramp = np.linspace(0, 1, extra)[:, None, None]
    if top:
        ramp = ramp[::-1]
    ext = ext * (1 - ramp * darken)
    ext += np.random.normal(0, 2.0, ext.shape)
    ext = np.clip(ext, 0, 255).astype(np.uint8)
    out = np.vstack([ext, a.astype(np.uint8)]) if top else np.vstack([a.astype(np.uint8), ext])
    return Image.fromarray(out)


def tracked(d, text, font, y, tracking, W, fill=CREAM):
    widths = [d.textlength(c, font=font) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (W - total) / 2
    for c, cw in zip(text, widths):
        d.text((x, y), c, font=font, fill=fill)
        x += cw + tracking


def build(path, out):
    img = Image.open(path).convert('RGB')
    W, H = img.size
    cut = int(H * 0.088)
    img = band(img, cut, top=True)
    img = band(img, int(H * 0.105), top=False)
    Ht = img.size[1]
    d = ImageDraw.Draw(img)

    f_top = ImageFont.truetype(BOLD, int(H * 0.0140))
    tracked(d, TOP_TXT, f_top, int(cut * 0.42), int(W * 0.0072), W)

    f_bot = ImageFont.truetype(BOLD, int(H * 0.0200))
    tracked(d, BOT_TXT, f_bot, Ht - int(H * 0.105) + int(H * 0.028), int(W * 0.0125), W)
    ry = Ht - int(H * 0.105) + int(H * 0.017)
    d.line([(int(W * 0.415), ry), (int(W * 0.585), ry)], fill=CREAM, width=2)
    img.save(out, quality=95)
    print('wrote', out, img.size)


if __name__ == '__main__':
    for p in sys.argv[1:]:
        build(p, p.replace('.png', '-poster.png'))
