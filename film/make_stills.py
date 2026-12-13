#!/usr/bin/env python3
"""Key stills for the «مشويات جنه» launch film: open / glass / stage / wall.
Style: warm off-white canvas, black UI, liquid-glass approximations, cursor."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
import arabic_reshaper
from bidi.algorithm import get_display

S = 1440                 # still size
SS = 2                   # overlay supersample
W, H = S * SS, S * SS
OFFWHITE = (244, 239, 230, 255)
BLACK = (12, 12, 12, 255)
GOLD = (214, 168, 92, 255)

ARCHIVO = "film/fonts/Archivo[wdth,wght].ttf"
GEIST = "film/fonts/Geist[wght].ttf"
ALM_XB = "assets/Almarai-ExtraBold.ttf"
ALM_B = "assets/Almarai-Bold.ttf"


def vary(f, axes):
    try:
        f.set_variation_by_axes(axes)
    except Exception:
        pass
    return f


def f_arch(size):
    return vary(ImageFont.truetype(ARCHIVO, size), [125, 800])


def f_geist(size, w=500):
    return vary(ImageFont.truetype(GEIST, size), [w])


def f_ar(size, xb=True):
    return ImageFont.truetype(ALM_XB if xb else ALM_B, size)


def ar_img(text, font, fill, stroke=0, stroke_fill=None):
    shaped = get_display(arabic_reshaper.reshape(text))
    probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    bb = probe.textbbox((0, 0), shaped, font=font, stroke_width=stroke)
    pad = stroke + 6
    img = Image.new("RGBA", (bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((pad - bb[0], pad - bb[1]), shaped, font=font,
                             fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    return img


def paste_center(base, img, cx, cy):
    base.paste(img, (round(cx - img.width / 2), round(cy - img.height / 2)), img)


def cursor(ov, x, y, s=2.6):
    """macOS-ish arrow at overlay (2x) coords."""
    pts = [(0, 0), (0, 23), (5.6, 17.2), (9.2, 24.6), (12.8, 22.9),
           (9.2, 15.8), (16.2, 15.8)]
    d = ImageDraw.Draw(ov)
    poly = [(x + px * s, y + py * s) for px, py in pts]
    d.polygon(poly, fill=(14, 14, 14, 255), outline=(255, 255, 255, 255), width=3)


def rrect_mask(size, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1),
                                        radius=radius, fill=255)
    return m


def glass_fill(base, box, radius, blur=16, bright=1.14, sat=0.92):
    """Blur+lighten the scene behind a rounded rect and composite it."""
    region = base.crop(box).filter(ImageFilter.GaussianBlur(blur))
    region = ImageEnhance.Brightness(region).enhance(bright)
    region = ImageEnhance.Color(region).enhance(sat)
    mask = rrect_mask((box[2] - box[0], box[3] - box[1]), radius)
    base.paste(region, (box[0], box[1]), mask)


def glass_rim(ovd, box, radius, alpha=210):
    """White rim + chromatic offsets + top light (overlay coords already 2x)."""
    ovd.rounded_rectangle(box, radius=radius, outline=(255, 255, 255, alpha), width=4)
    ovd.rounded_rectangle((box[0] + 3, box[1] + 3, box[2] + 3, box[3] + 3),
                          radius=radius, outline=(130, 225, 255, 60), width=3)
    ovd.rounded_rectangle((box[0] - 3, box[1] - 3, box[2] - 3, box[3] - 3),
                          radius=radius, outline=(255, 195, 130, 60), width=3)
    x0, y0, x1, y1 = box
    ovd.line([(x0 + radius * 0.7, y0 + 2), (x1 - radius * 0.7, y0 + 2)],
             fill=(255, 255, 255, 240), width=4)


def glass_text(base, ov, text, font, cx, cy, fill_hint=(255, 255, 255, 255),
               blur=22, bright=1.22, stroke=6):
    """Liquid-glass glyphs: scene blurred inside the letters + rim on top."""
    img = ar_img(text, font, fill_hint, stroke=0)
    x, y = round(cx - img.width / 2), round(cy - img.height / 2)
    pad = blur * 2 + 10
    region = base.crop((x - pad, y - pad, x + img.width + pad, y + img.height + pad))
    region = ImageEnhance.Brightness(region.filter(ImageFilter.GaussianBlur(blur))).enhance(bright)
    fill_layer = Image.new("RGBA", region.size, (0, 0, 0, 0))
    fill_layer.paste(region.convert("RGBA"), (0, 0))
    fill_layer.putalpha(img.split()[3])
    base.paste(fill_layer, (x - pad, y - pad), fill_layer)
    # rim
    rim = ar_img(text, font, (255, 255, 255, 225), stroke=stroke,
                 stroke_fill=(255, 255, 255, 225))
    rim = rim.resize((rim.width, rim.height), Image.LANCZOS)
    ov.alpha_composite(rim, (2 * (x - pad) - 2 * (x - pad) + 2 * x - rim.width // 2 * 0,
                             2 * y)) if False else None
    ov.alpha_composite(rim, (2 * x - (rim.width - img.width) // 2,
                             2 * y - (rim.height - img.height) // 2))


def cover(im, w, h):
    if im.height == 720 and im.width == 1280:      # strip source letterbox bars
        im = im.crop((0, 46, 1280, 681))
    r = max(w / im.width, h / im.height)
    im2 = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im2.width - w) // 2
    y = (im2.height - h) // 2
    return im2.crop((x, y, x + w, y + h))


def finish(base, ov, path):
    out = base.copy()
    out.alpha_composite(ov.resize((S, S), Image.LANCZOS))
    out.convert("RGB").save(path)
    print("saved", path)


# ---------------------------------------------------------------- OPEN
def still_open():
    base = Image.new("RGBA", (S, S), OFFWHITE)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ovd = ImageDraw.Draw(ov)

    # squeezed wordmark above the pill
    f = 0.52
    w1 = ar_img("مشويات", f_ar(210), (16, 14, 12, 255))
    w2 = ar_img("جنه", f_ar(210), (16, 14, 12, 255))
    s1 = w1.resize((max(1, round(w1.width * f)), w1.height), Image.LANCZOS)
    s2 = w2.resize((max(1, round(w2.width * f)), w2.height), Image.LANCZOS)
    gap = 30
    total = s1.width + gap + s2.width
    wx, wy = round(760 - total / 2), 470
    base.alpha_composite(s1, (wx + s2.width + gap, wy))   # RTL: مشويات right
    base.alpha_composite(s2, (wx, wy))
    # gold period remnant at the left end (RTL end of the word)
    d = ImageDraw.Draw(base)
    dot_r = 30
    d.ellipse((wx - 2 * dot_r - 14, wy + s2.height // 2 - dot_r,
               wx - 14, wy + s2.height // 2 + dot_r), fill=GOLD)

    # black pill grown from the dot
    pill = (330, 760, 1130, 970)
    d.rounded_rectangle(pill, radius=105, fill=BLACK)
    label = ar_img("الراقية · منذ 2020", f_ar(74, xb=False), (244, 239, 230, 255))
    paste_center(base, label, (pill[0] + 95 + pill[2]) / 2 + 30, (pill[1] + pill[3]) / 2)
    # gold dot sitting on the pill cap
    cx0, cy0 = pill[0] + 105, (pill[1] + pill[3]) / 2
    d.ellipse((cx0 - 30, cy0 - 30, cx0 + 30, cy0 + 30), fill=GOLD)

    # iris blades hint (closing from the top-right)
    ovd.polygon([(W, 0), (W, 760), (W - 780, 0)], fill=(12, 12, 12, 255))
    ovd.polygon([(W, 0), (W, 330), (W - 330, 0)], fill=GOLD[:3] + (255,))

    # micro UI: beat counter (Geist)
    ovd.text((2 * 90, 2 * 1330), "01 / OPEN", font=f_geist(46, 600),
             fill=(120, 112, 100, 255))
    cursor(ov, 2 * 1150, 2 * 1010, 2.8)
    finish(base, ov, "film/still_open.png")


# ---------------------------------------------------------------- GLASS
def still_glass():
    day = cover(Image.open("film/photos/03_dining.png").convert("RGBA"), S, S)
    gold = cover(Image.open("film/photos/03b_dining_gold.png").convert("RGBA"), S, S)
    # relight: soft split at the knob x = 62%
    split = int(S * 0.62)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    md.rectangle((split, 0, S, S), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(46))
    base = day.copy()
    base.paste(gold, (0, 0), mask)

    # glass word «جنه» top-left
    glass_text(base, Image.new("RGBA", (W, H), (0, 0, 0, 0)),  # fill only first
               "جنه", f_ar(250), 330, 300) if False else None
    # (fill via dedicated pass so the rim can land on the overlay)
    word = ar_img("جنه", f_ar(250), (255, 255, 255, 255))
    wx, wy = round(330 - word.width / 2), round(300 - word.height / 2)
    pad = 54
    region = base.crop((wx - pad, wy - pad, wx + word.width + pad, wy + word.height + pad))
    region = ImageEnhance.Brightness(region.filter(ImageFilter.GaussianBlur(24))).enhance(1.24)
    fl = region.crop((pad, pad, pad + word.width, pad + word.height)).convert("RGBA")
    fl.putalpha(word.split()[3])
    base.paste(fl, (wx, wy), fl)

    # glass toolbar
    tbox = (110, 1130, 1330, 1330)
    glass_fill(base, tbox, 70, blur=18, bright=1.16)

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ovd = ImageDraw.Draw(ov)
    glass_rim(ovd, (2 * tbox[0], 2 * tbox[1], 2 * tbox[2], 2 * tbox[3]), 140)
    # word rim
    rim = ar_img("جنه", f_ar(250), (255, 255, 255, 235), stroke=4,
                 stroke_fill=(255, 255, 255, 235))
    rim2 = rim.resize((rim.width * 2, rim.height * 2), Image.LANCZOS)
    ov.alpha_composite(rim2, (2 * wx - (rim2.width - word.width * 2) // 2,
                              2 * wy - (rim2.height - word.height * 2) // 2))

    # icons: sun (left), adjust sliders (right)
    sx, sy = 2 * 215, 2 * 1230
    ovd.ellipse((sx - 44, sy - 44, sx + 44, sy + 44), outline=(255, 255, 255, 235), width=8)
    for a in range(8):
        ang = a * math.pi / 4
        ovd.line([(sx + math.cos(ang) * 66, sy + math.sin(ang) * 66),
                  (sx + math.cos(ang) * 92, sy + math.sin(ang) * 92)],
                 fill=(255, 255, 255, 235), width=8)
    ax = 2 * 1225
    for i, ky in enumerate((1180, 1230, 1280)):
        y = 2 * ky
        ovd.line([(ax - 90, y), (ax + 90, y)], fill=(255, 255, 255, 200), width=7)
        kx = ax + (-34, 52, -8)[i]
        ovd.ellipse((kx - 20, y - 20, kx + 20, y + 20),
                    fill=(255, 255, 255, 245), outline=(120, 120, 120, 90), width=3)

    # slider track + filled part + glass knob at62%
    ty = 2 * 1290
    ovd.rounded_rectangle((2 * 330, ty - 6, 2 * 1120, ty + 6), radius=6,
                          fill=(255, 255, 255, 120))
    kx = 2 * split
    ovd.rounded_rectangle((2 * 330, ty - 6, kx, ty + 6), radius=6,
                          fill=(255, 255, 255, 235))
    # knob = glass lens
    kr = 2 * 52
    kbox = (kx - kr, ty - kr, kx + kr, ty + kr)
    region = base.crop((kbox[0] // 2, kbox[1] // 2, kbox[2] // 2, kbox[3] // 2))
    region = ImageEnhance.Brightness(region.filter(ImageFilter.GaussianBlur(10))).enhance(1.3)
    km = Image.new("L", region.size, 0)
    ImageDraw.Draw(km).ellipse((0, 0, region.width - 1, region.height - 1), fill=255)
    base.paste(region.convert("RGBA"), (kbox[0] // 2, kbox[1] // 2), km)
    ovd.ellipse(kbox, outline=(255, 255, 255, 240), width=7)
    ovd.arc((kbox[0] + 14, kbox[1] + 12, kbox[2] - 14, kbox[3] - 12),
            start=200, end=330, fill=(255, 255, 255, 245), width=9)
    ovd.ellipse((kbox[0] - 5, kbox[1] - 5, kbox[0] + 5, kbox[1] + 5),
                fill=(140, 230, 255, 200))
    ovd.ellipse((kbox[2] - 5, kbox[3] - 5, kbox[2] + 5, kbox[3] + 5),
                fill=(255, 190, 120, 200))

    ovd.text((2 * 90, 2 * 1380), "02 / GLASS", font=f_geist(46, 600),
             fill=(255, 255, 255, 210))
    cursor(ov, 2 * (split + 60), 2 * (1290 + 40), 2.6)
    finish(base, ov, "film/still_glass.png")


# ---------------------------------------------------------------- STAGE
def still_stage():
    base = Image.new("RGBA", (S, S), OFFWHITE)
    # phone + wallpaper
    ph = (250, 110, 870, 1330)
    d = ImageDraw.Draw(base)
    d.rounded_rectangle(ph, radius=95, fill=(14, 14, 14, 255))
    scr = (270, 130, 850, 1310)
    wall = cover(Image.open("film/photos/10_neonlogo.png").convert("RGBA"),
                 scr[2] - scr[0], scr[3] - scr[1])
    wall = ImageEnhance.Brightness(wall).enhance(0.62)
    base.paste(wall, (scr[0], scr[1]))
    m = Image.new("L", wall.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, wall.width - 1, wall.height - 1),
                                        radius=78, fill=255)
    base.paste(wall, (scr[0], scr[1]), m)

    # glass clock digits + date
    cx = (scr[0] + scr[2]) / 2
    digits = "9:41"
    f_clock = f_geist(250, 500)
    probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    bb = probe.textbbox((0, 0), digits, font=f_clock)
    dw, dh = bb[2] - bb[0], bb[3] - bb[1]
    dx, dy = round(cx - dw / 2), 430
    region = base.crop((dx - 30, dy - 30, dx + dw + 30, dy + dh + 30))
    region = ImageEnhance.Brightness(region.filter(ImageFilter.GaussianBlur(14))).enhance(1.35)
    tmp = Image.new("RGBA", (dw, dh), (0, 0, 0, 0))
    ImageDraw.Draw(tmp).text((-bb[0], -bb[1]), digits, font=f_clock, fill=(255, 255, 255, 255))
    fl = region.crop((30, 30, 30 + dw, 30 + dh)).convert("RGBA")
    fl.putalpha(tmp.split()[3])
    base.paste(fl, (dx, dy), fl)

    date = ar_img("الأربعاء، 9 ديسمبر", f_ar(56, xb=False), (255, 255, 255, 235))
    paste_center(base, date, cx, 370)

    # glass music player
    pl = (310, 1080, 810, 1265)
    glass_fill(base, pl, 46, blur=16, bright=1.2, sat=0.95)
    thumb = cover(Image.open("film/photos/06_flames.png").convert("RGBA"), 108, 108)
    tm = Image.new("L", thumb.size, 0)
    ImageDraw.Draw(tm).rounded_rectangle((0, 0, 107, 107), radius=24, fill=255)
    base.paste(thumb, (335, 1112), tm)
    paste_center(base, ar_img("شوي على الفحم", f_ar(46), (255, 255, 255, 250)), 585, 1145)
    paste_center(base, ar_img("قائمة المشويات · playlist", f_ar(30, xb=False),
                              (255, 255, 255, 190)), 585, 1198)
    d2 = ImageDraw.Draw(base)
    d2.rounded_rectangle((340, 1232, 780, 1240), radius=4, fill=(255, 255, 255, 110))
    d2.rounded_rectangle((340, 1232, 560, 1240), radius=4, fill=(255, 255, 255, 235))
    d2.ellipse((552, 1226, 568, 1246), fill=(255, 255, 255, 255))
    # play glyph
    d2.polygon([(760, 1105), (760, 1145), (796, 1125)], fill=(255, 255, 255, 240))

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ovd = ImageDraw.Draw(ov)
    # clock rim
    rim = ar_img("", f_clock, (0, 0, 0, 0))
    tmp_r = Image.new("RGBA", (dw + 16, dh + 16), (0, 0, 0, 0))
    ImageDraw.Draw(tmp_r).text((8 - bb[0], 8 - bb[1]), digits, font=f_clock,
                               fill=(255, 255, 255, 0), stroke_width=6,
                               stroke_fill=(255, 255, 255, 235))
    tmp_r2 = tmp_r.resize((tmp_r.width * 2, tmp_r.height * 2), Image.LANCZOS)
    ov.alpha_composite(tmp_r2, (2 * dx - 16, 2 * dy - 16))
    # liquid dynamic island: pill → tongue → pinch-off droplet
    icx, icy = 2 * 560, 2 * 225
    ovd.rounded_rectangle((icx - 300, icy - 90, icx + 300, icy + 90),
                          radius=90, fill=(10, 10, 10, 255))
    # smooth liquid tongue to the right (single tapered polygon)
    dxc = icx + 300 + 2 * 560 + 2 * 90
    x0t = icx + 300
    xdt = dxc - 118
    n = 48
    top, bot = [], []
    for i in range(n + 1):
        tt = i / n
        x = x0t + (xdt - x0t) * tt
        s = tt * tt * (3 - 2 * tt)
        hh = 88 + (24 - 88) * s
        top.append((x, icy - hh))
        bot.append((x, icy + hh))
    ovd.polygon(top + list(reversed(bot)), fill=(10, 10, 10, 255))
    # droplet (pinched off)
    ovd.ellipse((dxc - 62, icy - 62, dxc + 62, icy + 62), fill=(10, 10, 10, 255))
    ovd.polygon([(dxc - 118, icy - 26), (dxc - 66, icy), (dxc - 118, icy + 26)],
                fill=(10, 10, 10, 255))

    # Mac window arriving from the right (rolls up like a blind)
    mw = (1140, 300, 1660, 1240)
    ovd.rounded_rectangle((2 * mw[0] // 2, 0, 0, 0), radius=0, fill=(0, 0, 0, 0)) if False else None
    # draw on base (it's opaque UI), rim on overlay
    d.rounded_rectangle((1140, 300, 1440, 1240), radius=28, fill=(248, 245, 238, 255),
                        outline=(14, 14, 14, 255), width=5)
    # titlebar + traffic lights
    d.line([(1140, 372), (1440, 372)], fill=(14, 14, 14, 255), width=4)
    for i, c in enumerate(((255, 95, 86), (255, 189, 46), (39, 201, 63))):
        d.ellipse((1176 + i * 56, 326, 1212 + i * 56, 362), fill=c + (255,))
    # landing-page hero + bars
    hero = cover(Image.open("film/photos/09_platter.png").convert("RGBA"), 268, 320)
    base.paste(hero, (1166, 402))
    d.rounded_rectangle((1166, 752, 1420, 800), radius=10, fill=(14, 14, 14, 255))
    d.rounded_rectangle((1166, 820, 1380, 856), radius=10, fill=(14, 14, 14, 200))
    d.rounded_rectangle((1166, 900, 1400, 972), radius=36, fill=(14, 14, 14, 255))
    paste_center(base, ar_img("اطلب الآن", f_ar(40), (244, 239, 230, 255)), 1283, 936)

    ovd.text((2 * 90, 2 * 1380), "03 / STAGE", font=f_geist(46, 600),
             fill=(120, 112, 100, 255))
    cursor(ov, 2 * 1188, 2 * 260, 2.6)
    finish(base, ov, "film/still_stage.png")


# ---------------------------------------------------------------- WALL
def still_wall():
    base = cover(Image.open("film/wall.png").convert("RGBA"), S, S)
    # warm grade + soft vignette
    a = np.array(base.convert("RGB"), dtype=float)
    a[..., 0] = np.clip(a[..., 0] * 1.04 + 6, 0, 255)
    a[..., 2] = np.clip(a[..., 2] * 0.94, 0, 255)
    yy, xx = np.mgrid[0:S, 0:S]
    d2 = np.sqrt(((xx - S / 2) / (S / 2)) ** 2 + ((yy - S / 2) / (S / 2)) ** 2)
    vig = np.clip(1 - 0.22 * np.clip(d2 - 0.6, 0, None), 0.85, 1)[..., None]
    base = Image.fromarray((a * vig).astype("uint8")).convert("RGBA")

    # hanging shadow
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((176, 320, 1292, 1116), radius=10,
                                         fill=(0, 0, 0, 110))
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    base.alpha_composite(sh, (14, 26))

    d = ImageDraw.Draw(base)
    # black molding
    d.rounded_rectangle((160, 300, 1280, 1100), radius=8, fill=(16, 14, 12, 255))
    d.rectangle((160, 300, 1280, 1100), outline=(38, 34, 30, 255), width=3)
    # mat
    d.rectangle((230, 370, 1210, 1030), fill=(244, 239, 230, 255))
    d.rectangle((300, 440, 1140, 960), outline=(210, 203, 190, 255), width=2)
    # print
    photo = cover(Image.open("film/photos/09_platter.png").convert("RGBA"), 840, 520)
    base.paste(photo, (300, 440))
    # inner shadow of mat
    d.rectangle((300, 440, 1140, 960), outline=(120, 110, 96, 120), width=6)

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ovd = ImageDraw.Draw(ov)
    # subtle top rim light on the molding
    ovd.line([(2 * 172, 2 * 312), (2 * 1268, 2 * 312)], fill=(255, 255, 255, 60), width=4)
    ovd.text((2 * 90, 2 * 1380), "04 / WALL", font=f_geist(46, 600),
             fill=(255, 255, 255, 190))
    finish(base, ov, "film/still_wall.png")


if __name__ == "__main__":
    still_open()
    still_glass()
    still_stage()
    still_wall()
