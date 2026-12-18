"""Split the '7' slot into a stacked pair: 6 above, 7 below."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

PLATE = 'output/ny2027-clean-inpaint.png'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CREAM = (242, 233, 214)

plate = Image.open(PLATE).convert('RGB')
W, H = plate.size

SLOT_X0, SLOT_X1 = int(W * 0.752), W
SLOT_Y0, SLOT_Y1 = int(H * 0.040), int(H * 0.398)
CX = (SLOT_X0 + SLOT_X1) // 2
CAP = 465                     # font size of each stacked numeral


def glyph(src, ch, cap_px, cx, cy, opacity, fill=CREAM, stroke=None, blur=0.0, rot=0.0):
    lay = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(lay)
    f = ImageFont.truetype(BOLD, cap_px)
    bb = d.textbbox((0, 0), ch, font=f)
    gw, gh = bb[2] - bb[0], bb[3] - bb[1]
    pos = (cx - gw / 2 - bb[0], cy - gh / 2 - bb[1])
    if stroke:
        d.text(pos, ch, font=f, fill=255, stroke_width=stroke, stroke_fill=255)
        inner = Image.new('L', (W, H), 0)
        ImageDraw.Draw(inner).text(pos, ch, font=f, fill=255)
        lay = Image.composite(Image.new('L', (W, H), 0), lay, inner.point(lambda v: 255 - v))
    else:
        d.text(pos, ch, font=f, fill=255)
    if rot:
        lay = lay.rotate(rot, resample=Image.BICUBIC, center=(cx, cy))
    if blur:
        lay = lay.filter(ImageFilter.GaussianBlur(blur))
    a = lay.point(lambda v: int(v * opacity))
    return Image.composite(Image.new('RGB', (W, H), fill), src, a)


def base():
    return plate.copy()


y_top = SLOT_Y0 + 16 + int(CAP * 0.36)
y_bot = SLOT_Y1 - 16 - int(CAP * 0.36)

# ---- 1. fade: 6 ghostly above, 7 solid below
img = glyph(plate.copy(), '6', CAP, CX, y_top, 0.30)
img = glyph(img, '7', CAP, CX, y_bot, 1.0)
img.save('output/ny-stack-1-fade.png', quality=95)

# ---- 2. two cells with a hairline divider
img = glyph(plate.copy(), '6', CAP, CX, y_top, 0.55)
img = glyph(img, '7', CAP, CX, y_bot, 1.0)
d = ImageDraw.Draw(img, 'RGBA')
mid = (y_top + CAP // 2 + y_bot - CAP // 2) // 2
d.line([(SLOT_X0 + 18, mid), (W - 18, mid)], fill=CREAM + (95,), width=2)
img.save('output/ny-stack-2-divider.png', quality=95)

# ---- 3. outline 6 over solid 7
img = glyph(plate.copy(), '6', CAP, CX, y_top, 0.85, stroke=5)
img = glyph(img, '7', CAP, CX, y_bot, 1.0)
img.save('output/ny-stack-3-outline.png', quality=95)

# ---- 4. small 6 above a big 7
small = int(CAP * 0.55)
img = glyph(plate.copy(), '6', small, CX, y_top + 40, 0.42)
img = glyph(img, '7', int(CAP * 1.02), CX, y_bot + 40, 1.0)
img.save('output/ny-stack-4-hierarchy.png', quality=95)

print('done')
