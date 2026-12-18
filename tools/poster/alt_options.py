"""Four alternative typography concepts on the NY2027 tuxedo photo."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

SRC = 'output/ny2027-base.png'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
CREAM = (242, 233, 214)
DARK = (26, 26, 26)

photo = Image.open(SRC).convert('RGB')
W, H = photo.size


def two_tone(font_path, a, b):
    """A tracked text helper object."""
    return (font_path, a, b)


def text_w(d, s, font, tracking):
    return sum(d.textlength(c, font=font) for c in s) + tracking * (len(s) - 1)


def draw_tracked(d, s, font, x, y, fill, tracking):
    for c in s:
        d.text((x, y), c, font=font, fill=fill)
        x += d.textlength(c, font=font) + tracking
    return x


def bottom_scrim(img, frac=0.24, top_alpha=0, max_alpha=130):
    W, Ht = img.size
    h = int(Ht * frac)
    g = np.zeros((Ht, W, 1), np.float32)
    ramp = np.linspace(0, 1, h)[:, None, None] ** 1.6
    g[Ht - h:, :, :] = ramp * max_alpha
    arr = np.asarray(img).astype(np.float32)
    arr = arr * (1 - g / 255.0)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------- 1. minimal editorial frame
img = bottom_scrim(photo.copy(), 0.26, max_alpha=120)
d = ImageDraw.Draw(img)
inset = 46
d.rectangle([inset, inset, W - inset, H - inset], outline=CREAM + (70,), width=2)
fk = ImageFont.truetype(BOLD, int(H * 0.0092))
draw_tracked(d, "NEW YEAR'S EVE  ·  31.12.26", fk, inset + 30, inset + 34, CREAM + (205,), int(W * 0.0058))
fb = ImageFont.truetype(BOLD, int(H * 0.0122))
s = 'A NEW BEGINNING'
w = text_w(d, s, fb, int(W * 0.0085))
draw_tracked(d, s, fb, (W - w) / 2, H - inset - 96, CREAM + (245,), int(W * 0.0085))
fr = ImageFont.truetype(BOLD, int(H * 0.0088))
sr = 'MMXXVII'
wr = text_w(d, sr, fr, int(W * 0.005))
draw_tracked(d, sr, fr, W - inset - 30 - wr, H - inset - 46, CREAM + (175,), int(W * 0.005))
img.save('output/ny-alt-1-minimal.png', quality=95)

# ---------------------------------------------------------------- 2. vertical spine
img = Image.new('RGB', (W, H), CREAM)
spine_h = H - 180
temp = Image.new('RGBA', (spine_h, 160), (0, 0, 0, 0))
td = ImageDraw.Draw(temp)
f = ImageFont.truetype(BOLD, int(H * 0.0132))
ts = 'TWENTY  TWENTY-SEVEN'
tw = text_w(td, ts, f, int(W * 0.006))
draw_tracked(td, ts, f, (spine_h - tw) / 2, 44, CREAM + (245,), int(W * 0.006))
temp = temp.rotate(90, expand=True)
tall = temp.resize((140, spine_h))
img = photo.copy()
_g = np.zeros((H, W, 1), np.float32)
xs = np.arange(W)[None, :, None]
_g[:, :, :] = np.clip((150 - xs) / 150.0, 0, 1) * 90
_arr = np.asarray(img).astype(np.float32) * (1 - _g / 255.0)
img = Image.fromarray(np.clip(_arr, 0, 255).astype(np.uint8))
img.paste(tall, (44, 90), tall)
d = ImageDraw.Draw(img)
d.line([(206, 96), (206, H - 96)], fill=CREAM + (85,), width=2)
f2 = ImageFont.truetype(BOLD, int(H * 0.0088))
img = bottom_scrim(img, 0.18, max_alpha=110)
d = ImageDraw.Draw(img)
s2 = 'A NEW BEGINNING'
w2 = text_w(d, s2, f2, int(W * 0.006))
draw_tracked(d, s2, f2, W - 60 - w2, H - 96, CREAM + (230,), int(W * 0.006))

img.save('output/ny-alt-2-spine.png', quality=95)

# ---------------------------------------------------------------- 3. Arabic-Indic numerals
img = bottom_scrim(photo.copy(), 0.22, max_alpha=125)
d = ImageDraw.Draw(img)
fnum = ImageFont.truetype(BOLD, int(H * 0.042))
nums = '\u0662\u0660\u0662\u0667'
bb2 = d.textbbox((0, 0), nums, font=fnum)
wn = bb2[2] - bb2[0]
d.text(((W - wn) / 2 - bb2[0], H - 210 - bb2[1]), nums, font=fnum, fill=CREAM + (240,))
fc = ImageFont.truetype(BOLD, int(H * 0.0088))
s3 = 'A NEW BEGINNING'
w3 = text_w(d, s3, fc, int(W * 0.0075))
draw_tracked(d, s3, fc, (W - w3) / 2, H - 120, CREAM + (235,), int(W * 0.0075))
img.save('output/ny-alt-3-arabic.png', quality=95)

# ---------------------------------------------------------------- 4. film-frame marks + timecode
img = photo.copy()
img = bottom_scrim(img, 0.20, max_alpha=115)
d = ImageDraw.Draw(img)
m, L = 40, 74
for (cx, cy, dx, dy) in [(m, m, 1, 1), (W - m, m, -1, 1), (m, H - m, 1, -1), (W - m, H - m, -1, -1)]:
    d.line([(cx, cy), (cx + dx * L, cy)], fill=CREAM + (120,), width=3)
    d.line([(cx, cy), (cx, cy + dy * L)], fill=CREAM + (120,), width=3)
ftc = ImageFont.truetype(BOLD, int(H * 0.0082))
draw_tracked(d, '00:00  —  01.01.2027', ftc, m + 26, m + 24, CREAM + (215,), int(W * 0.0048))
fc4 = ImageFont.truetype(BOLD, int(H * 0.0092))
s4 = 'A NEW BEGINNING'
w4 = text_w(d, s4, fc4, int(W * 0.0068))
draw_tracked(d, s4, fc4, (W - w4) / 2, H - m - 58, CREAM + (245,), int(W * 0.0068))
img.save('output/ny-alt-4-frame.png', quality=95)

print('done')
