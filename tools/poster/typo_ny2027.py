"""New-Year 2027 typography pass: ghost '6' drifting up, top & bottom captions."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

import sys
SRC = 'output/ny2027-base.png'
GHOST_ON = '--clean' not in sys.argv
OUT = ('output/ny2027-poster-clean.png' if not GHOST_ON
       else 'output/ny2027-poster-final.png')
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CREAM = (242, 233, 214)
GHOST = (226, 216, 196)

base = Image.open(SRC).convert('RGB')
W, H = base.size


def tracked(draw, text, font, y, fill, tracking, center=0.5):
    widths = [draw.textlength(c, font=font) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (W * center) - total / 2
    for c, cw in zip(text, widths):
        draw.text((x, y), c, font=font, fill=fill)
        x += cw + tracking
    return total


# ---------- 1. ghost "6" tilted, drifting up and out of frame ----------
GH_H = 0.34                                   # glyph height as fraction of H
f6 = ImageFont.truetype(BOLD, int(H * GH_H))
tmp = ImageDraw.Draw(Image.new('L', (10, 10)))
bb = tmp.textbbox((0, 0), '6', font=f6)
gw, gh = bb[2] - bb[0], bb[3] - bb[1]

canvas = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(canvas)
cx, cy = int(W * 0.625), int(H * 0.115)       # between his head and the big "7"
d.text((cx - gw // 2 - bb[0], cy - gh // 2 - bb[1]), '6', font=f6, fill=255)

rot = Image.new('L', (W, H), 0)
rot.paste(canvas.rotate(-13, resample=Image.BICUBIC, center=(cx, cy)), (0, 0))
rot = rot.filter(ImageFilter.GaussianBlur(1.0))
# fade the bottom of the glyph so it dissolves behind the subject
fade = Image.new('L', (W, H), 0)
fd = ImageDraw.Draw(fade)
top, bot = int(H * -0.02), int(H * 0.155)
for y in range(top, bot):
    t = 1.0 - (y - top) / float(bot - top)
    fd.line([(0, y), (W, y)], fill=int(255 * max(0.0, t) ** 0.7))
mask = Image.composite(rot, Image.new('L', (W, H), 0), fade)
alpha = mask.point(lambda v: int(v * 0.34))
if GHOST_ON:
    base = Image.composite(Image.new('RGB', (W, H), GHOST), base, alpha)

# ---------- 2. captions ----------
layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
scrim = Image.new('L', (W, H), 0)
sd = ImageDraw.Draw(scrim)
sd.rectangle([0, int(H * 0.905), W, H], fill=255)
scrim = scrim.filter(ImageFilter.GaussianBlur(70))
layer = Image.composite(Image.new('RGBA', (W, H), (0, 0, 0, 150)), layer, scrim)

d = ImageDraw.Draw(layer)
ft = ImageFont.truetype(BOLD, int(H * 0.0155))
tracked(d, 'THANK YOU FOR THE LESSONS', ft, int(H * 0.030), CREAM + (238,), int(W * 0.0075))

fb = ImageFont.truetype(BOLD, int(H * 0.0215))
tracked(d, 'A NEW BEGINNING', fb, int(H * 0.9385), CREAM + (248,), int(W * 0.0125))

rule_y = int(H * 0.9295)
d.line([(int(W * 0.405), rule_y), (int(W * 0.595), rule_y)], fill=CREAM + (105,), width=2)

out = Image.alpha_composite(base.convert('RGBA'), layer).convert('RGB')
out.save(OUT, quality=95)
print('wrote', OUT, out.size)
