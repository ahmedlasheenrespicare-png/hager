"""Variant C: extend the canvas with a clean bottom margin for the caption band."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

SRC = 'output/ny2027-base.png'
OUT = 'output/ny2027-poster-banner.png'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CREAM = (242, 233, 214)
EXTRA = 210

base = Image.open(SRC).convert('RGB')
W, H = base.size

# build the extension by stretching the last rows, then fading to near-black
a = np.asarray(base).astype(np.float32)
last = a[-6:, :, :].mean(axis=0)                      # (W,3) colour of the last rows
ext = np.repeat(last[np.newaxis, :, :], EXTRA, axis=0)
ramp = np.linspace(0.0, 1.0, EXTRA)[:, np.newaxis, np.newaxis]
ext = ext * (1 - ramp * 0.75)                         # darken downward
ext += np.random.normal(0, 2.0, ext.shape)            # keep the film grain
ext = np.clip(ext, 0, 255).astype(np.uint8)

out = np.vstack([a.astype(np.uint8), ext])
img = Image.fromarray(out)

d = ImageDraw.Draw(img)
f = ImageFont.truetype(BOLD, int(H * 0.0195))


def tracked(text, font, y, fill, tracking):
    widths = [d.textlength(c, font=font) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (W - total) / 2
    for c, cw in zip(text, widths):
        d.text((x, y), c, font=font, fill=fill)
        x += cw + tracking


tracked('A NEW BEGINNING', f, 2112 + 92, CREAM, int(W * 0.0135))
d.line([(int(W * 0.405), 2112 + 58), (int(W * 0.595), 2112 + 58)], fill=CREAM, width=2)

ft = ImageFont.truetype(BOLD, int(H * 0.0155))
tracked('THANK YOU FOR THE LESSONS', ft, int(H * 0.030), CREAM, int(W * 0.0075))

img.save(OUT, quality=95)
print('wrote', OUT, img.size)
