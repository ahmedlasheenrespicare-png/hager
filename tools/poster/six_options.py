"""Four ways to make the leaving '6' clearly visible on the NY2027 tuxedo poster."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

SRC = 'output/ny2027-base.png'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CREAM = (242, 233, 214)
BAND = 210

photo = Image.open(SRC).convert('RGB')
W, H = photo.size


def track_len(d, text, font, tracking):
    return sum(d.textlength(c, font=font) for c in text) + tracking * (len(text) - 1)


def tracked(d, text, font, x, y, fill, tracking):
    for c in text:
        d.text((x, y), c, font=font, fill=fill)
        x += d.textlength(c, font=font) + tracking


def compose(ghost_in_band=False):
    """Photo + bottom band + top caption; optionally a big faded 6 behind the band text."""
    a = np.asarray(photo).astype(np.float32)
    last = a[-6:, :, :].mean(axis=0)
    ext = np.repeat(last[np.newaxis, :, :], BAND, axis=0)
    ramp = np.linspace(0.0, 1.0, BAND)[:, np.newaxis, np.newaxis]
    ext = ext * (1 - ramp * 0.75)
    ext += np.random.normal(0, 2.0, ext.shape)
    img = Image.fromarray(np.vstack([a.astype(np.uint8), np.clip(ext, 0, 255).astype(np.uint8)])).convert('RGB')
    Ht = img.size[1]

    if ghost_in_band:
        lay = Image.new('L', (W, Ht), 0)
        f = ImageFont.truetype(BOLD, int(BAND * 1.25))
        bb = ImageDraw.Draw(lay).textbbox((0, 0), '6', font=f)
        cx, cy = int(W * 0.815), H + BAND // 2
        ImageDraw.Draw(lay).text((cx - (bb[2] - bb[0]) / 2 - bb[0], cy - (bb[3] - bb[1]) / 2 - bb[1]),
                                 '6', font=f, fill=255)
        lay = lay.filter(ImageFilter.GaussianBlur(2))
        alpha = lay.point(lambda v: int(v * 0.24))
        img = Image.composite(Image.new('RGB', (W, Ht), CREAM), img, alpha)

    d = ImageDraw.Draw(img)
    ft = ImageFont.truetype(BOLD, int(H * 0.0155))
    tlen = track_len(d, 'THANK YOU FOR THE LESSONS', ft, int(W * 0.0075))
    tracked(d, 'THANK YOU FOR THE LESSONS', ft, (W - tlen) / 2, int(H * 0.030), CREAM, int(W * 0.0075))

    fb = ImageFont.truetype(BOLD, int(H * 0.0185))
    tb = track_len(d, 'A NEW BEGINNING', fb, int(W * 0.0125))
    tracked(d, 'A NEW BEGINNING', fb, (W - tb) / 2, H + 96, CREAM, int(W * 0.0125))
    d.line([(int(W * 0.415), H + 62), (int(W * 0.585), H + 62)], fill=CREAM, width=2)
    return img


def stamp(img, x_left=None, y=None, alpha=110, size=0.017):
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(BOLD, int(H * size))
    track = int(W * 0.006)
    t = '2026'
    w = track_len(d, t, f, track)
    x = x_left if x_left is not None else int(W * 0.968) - w
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    do = ImageDraw.Draw(ov)
    tracked(do, t, f, x, y, CREAM + (alpha,), track)
    h = int(H * size)
    do.line([(x - 8, y + h * 0.62), (x + w + 8, y + h * 0.46)], fill=(242, 233, 214, int(alpha * 1.3)), width=3)
    return Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')


# 1 — band: 2026 struck  ·  caption  ·  2027
img = compose()
d = ImageDraw.Draw(img)
f = ImageFont.truetype(BOLD, int(H * 0.0175))
track = int(W * 0.009)
y = H + 100
ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
do = ImageDraw.Draw(ov)
w26 = track_len(do, '2026', f, track)
tracked(do, '2026', f, int(W * 0.030), y, CREAM + (120,), track)
do.line([(int(W * 0.030) - 8, y + 40), (int(W * 0.030) + w26 + 8, y + 26)], fill=(242, 233, 214, 150), width=3)
w27 = track_len(do, '2027', f, track)
tracked(do, '2027', f, int(W * 0.970) - w27, y, CREAM + (250,), track)
img = Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')
img.save('output/ny-six-1-band.png', quality=95)

# 2 — small struck 2026 top-right on the photo
img = stamp(compose(), y=int(H * 0.062))
img.save('output/ny-six-2-stamp.png', quality=95)

# 3 — big faded 6 behind the bottom caption
compose(ghost_in_band=True).save('output/ny-six-3-bandghost.png', quality=95)

# 4 — small tilted 6 drifting up out of the top-right corner
img = compose()
lay = Image.new('L', (W, img.size[1]), 0)
fs = int(H * 0.085)
f4 = ImageFont.truetype(BOLD, fs)
bb = ImageDraw.Draw(lay).textbbox((0, 0), '6', font=f4)
gw, gh = bb[2] - bb[0], bb[3] - bb[1]
cx, cy = int(W * 0.885), int(H * 0.040)
ImageDraw.Draw(lay).text((cx - gw / 2 - bb[0], cy - gh / 2 - bb[1]), '6', font=f4, fill=255)
lay = lay.rotate(-20, resample=Image.BICUBIC, center=(cx, cy)).filter(ImageFilter.GaussianBlur(1.0))
img = Image.composite(Image.new('RGB', img.size, CREAM), img, lay.point(lambda v: int(v * 0.72)))
img.save('output/ny-six-4-corner.png', quality=95)

print('done')
