#!/usr/bin/env python3
"""The page the film flies over — drawn, not captured.

Every measurable thing in the film (page height, section tops, piece rects)
comes out of this file: the renderer reads `out/manifest.json` and nothing else,
so a change of copy or layout never shifts the timing by hand.

CSS pixels, 1440 wide. Raster scale 1.5 so the hero stays sharp in the dive.

    python3 tools/flyover/page.py     # out/base.png, out/pieces/*.png, out/manifest.json
"""
import json
import os
import random
import textwrap

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "out")
FONTS = os.path.join(ROOT, "scene", "assets", "fonts")

CW = 1440
SCALE = 1.5
INK = (26, 33, 51)
GREY = (91, 96, 112)
LINE = (226, 228, 234)
PAPER = (255, 255, 255)
TINT = (247, 248, 251)
ACCENT = (47, 75, 255)
BRAND = "LASHiN"


def S(v):
    return int(round(v * SCALE))


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), int(round(size * SCALE)))


GEIST = lambda s: font("Geist-Medium.ttf", s)
GEISTR = lambda s: font("Geist-Regular.ttf", s)
GEISTS = lambda s: font("Geist-SemiBold.ttf", s)


class Canvas:
    def __init__(self, w_css, h_css, bg=None):
        self.img = Image.new("RGBA" if bg is None else "RGB", (S(w_css), S(h_css)),
                             (0, 0, 0, 0) if bg is None else bg)
        self.d = ImageDraw.Draw(self.img)

    def rect(self, x, y, w, h, fill=None, outline=None, width=1, r=0):
        box = [S(x), S(y), S(x + w), S(y + h)]
        if r:
            self.d.rounded_rectangle(box, radius=S(r), fill=fill, outline=outline, width=max(1, S(width)))
        else:
            self.d.rectangle(box, fill=fill, outline=outline, width=max(1, S(width)))

    def text(self, x, y, s, fnt, fill=INK, anchor="la", spacing=0):
        self.d.text((S(x), S(y)), s, font=fnt, fill=fill, anchor=anchor, spacing=S(spacing))

    def para(self, x, y, s, fnt, fill=GREY, width=40, lh=1.35):
        for i, ln in enumerate(textwrap.wrap(s, width=width)):
            self.text(x, y + i * (fnt.size / SCALE) * lh, ln, fnt, fill)


def soft_block(w, h, c1, c2, r=20, seed=0):
    """photo placeholder: vertical gradient + a few abstract forms, rounded."""
    w2, h2 = S(w), S(h)
    g = Image.new("RGB", (w2, h2))
    d = ImageDraw.Draw(g)
    for i in range(h2):
        t = i / max(1, h2 - 1)
        d.line([(0, i), (w2, i)], fill=tuple(int(c1[k] + (c2[k] - c1[k]) * t) for k in range(3)))
    rnd = random.Random(seed)
    for _ in range(3):
        cx, cy = rnd.uniform(0.1, 0.9) * w2, rnd.uniform(0.15, 0.85) * h2
        rr = rnd.uniform(0.12, 0.3) * w2
        col = tuple(min(255, max(0, int(v + rnd.uniform(-28, 28)))) for v in c2)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=col)
    mask = Image.new("L", (w2, h2), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w2 - 1, h2 - 1], radius=S(r), fill=255)
    out = Image.new("RGBA", (w2, h2), (0, 0, 0, 0))
    out.paste(g, (0, 0), mask)
    return out


# the spec's lift numbers assume a camera further away; at 1360 px / 1880 focal
# a 118 px, 46 deg lift fills the frame, so every lift is scaled by these.
LIFT_SCALE = 0.36
ANGLE_SCALE = 0.5

PAD = 152          # safe margin: the flight frames x 136…1304, nothing may sit outside it
CONTENT = CW - 2 * PAD


def build():
    H = 6200
    page = Canvas(CW, H, PAPER)
    p = page
    pieces = []

    def piece(pid, x, y, w, h, draw, lift=0.0, angle=0.0, shadow=True):
        c = Canvas(w, h)
        draw(c)
        pieces.append({"id": pid, "x": x, "y": y, "w": w, "h": h,
                       "lift": lift * LIFT_SCALE, "angle": angle * ANGLE_SCALE,
                       "shadow": shadow, "img": c.img})
        p.img.paste(c.img, (S(x), S(y)), c.img)

    # ---------------- nav
    p.text(PAD, 38, BRAND, GEISTS(21))
    for i, s in enumerate(["Work", "Studio", "Journal", "Contact"]):
        p.text(CW - PAD - 96 - i * 108, 42, s, GEISTR(15), GREY)

    # ---------------- hero
    p.text(PAD, 168, "Every pixel,", GEIST(92))
    p.text(PAD, 276, "in its place.", GEIST(92))
    p.para(PAD, 400, "A studio for identity, sound and image. We build things "
                     "slowly and ship them sharp.", GEISTR(20), GREY, width=44)

    def draw_button(c):
        c.rect(0, 0, 214, 56, fill=INK, r=28)
        c.text(107, 27, "Book a call", GEIST(16), (255, 255, 255), anchor="mm")
        c.text(172, 27, "→", GEIST(18), (255, 255, 255), anchor="mm")
    piece("button", PAD, 486, 214, 56, draw_button, lift=34, angle=26)

    for i, (label, w) in enumerate([("Brand", 96), ("Sound", 100), ("Film", 84)]):
        x = PAD + 238 + sum([0, 112, 116][:i])

        def draw_chip(c, label=label, w=w):
            c.rect(0, 0, w, 40, fill=PAPER, outline=LINE, r=20)
            c.text(w / 2, 19, label, GEIST(15), INK, anchor="mm")
        piece(f"chip{i}", x, 494, w, 40, draw_chip, lift=62, angle=30)

    def draw_phone(c):
        c.rect(0, 0, 420, 700, fill=(14, 18, 30), r=44)
        c.rect(9, 9, 402, 682, fill=(30, 36, 54), r=36)
        c.rect(30, 46, 360, 120, fill=(44, 52, 74), r=18)
        c.rect(30, 182, 330, 16, fill=(60, 68, 92), r=8)
        c.rect(30, 210, 280, 16, fill=(52, 60, 84), r=8)
        for i in range(3):
            c.rect(30, 262 + i * 118, 360, 100, fill=(40, 47, 68), r=16)
        c.rect(164, 22, 92, 9, fill=(86, 94, 118), r=5)
    piece("phone", 812, 148, 420, 700, draw_phone, lift=26, angle=18)

    # ---------------- selected work  1000–2000
    p.rect(0, 1000, CW, 1000, fill=TINT)
    p.text(PAD, 1072, "Selected work", GEIST(46))
    p.text(CW - PAD - 150, 1084, "2019 — 2027", GEISTR(15), GREY)
    for i, (c1, c2, title) in enumerate([
        ((232, 236, 244), (176, 186, 210), "Helio"),
        ((255, 231, 214), (247, 178, 140), "Northbound"),
        ((220, 240, 234), (150, 200, 186), "Cassia"),
    ]):
        x = PAD + i * 372

        def draw_photo(c, c1=c1, c2=c2, title=title, seed=i):
            im = soft_block(348, 470, c1, c2, r=20, seed=seed)
            c.img.paste(im, (0, 0), im)
            c.text(26, 412, title, GEIST(23), (24, 28, 42))
        piece(f"work{i}", x, 1180, 348, 470, draw_photo, lift=118, angle=46)

    # ---------------- what we do  2000–3000
    p.rect(0, 2000, CW, 1000, fill=PAPER)
    p.text(PAD, 2072, "What we do", GEIST(46))
    p.para(PAD, 2180, "Identity systems, packaging, motion and type. One team, "
                      "one voice, no handovers.", GEIST(32), INK, width=38, lh=1.3)
    for i, label in enumerate(["Identity", "Packaging", "Motion", "Type"]):
        x, y = 790 + (i % 2) * 262, 2150 + (i // 2) * 112

        def draw_fchip(c, label=label):
            c.rect(0, 0, 244, 72, fill=TINT, r=24)
            c.text(26, 36, label, GEIST(18), INK, anchor="lm")
        piece(f"fchip{i}", x, y, 244, 72, draw_fchip, lift=44 + 12 * i, angle=30 + 6 * i)

    def draw_wide(c):
        im = soft_block(CONTENT, 340, (238, 240, 248), (198, 208, 226), r=24, seed=9)
        c.img.paste(im, (0, 0), im)
    piece("feature", PAD, 2430, CONTENT, 340, draw_wide, lift=30, angle=22)

    # ---------------- process  3000–4000
    p.rect(0, 3000, CW, 1000, fill=TINT)
    p.text(PAD, 3072, "Process", GEIST(46))
    for i, (num, title, body) in enumerate([
        ("01", "Listen", "Two weeks, no decks."),
        ("02", "Draw", "Type first, colour after."),
        ("03", "Build", "In the browser, not a PDF."),
        ("04", "Ship", "Then keep it alive."),
    ]):
        x, y = PAD + (i % 2) * 582, 3170 + (i // 2) * 330

        def draw_card(c, num=num, title=title, body=body):
            c.rect(0, 0, 554, 290, fill=PAPER, r=22)
            c.text(30, 30, num, GEISTR(15), ACCENT)
            c.text(30, 78, title, GEIST(32))
            c.text(30, 138, body, GEISTR(18), GREY)
        piece(f"card{i}", x, y, 554, 290, draw_card, lift=26, angle=16)

    # ---------------- logo strip  4000–4600
    p.rect(0, 4000, CW, 600, fill=PAPER)
    p.text(PAD, 4060, "Trusted by", GEISTR(15), GREY)
    for i in range(5):
        x = PAD + i * 232
        p.rect(x, 4150, 200, 48, fill=(240, 241, 247), r=12)
        p.text(x + 20, 4164, ["Aperture", "Noma", "Vela", "Orbit", "Tessera"][i],
               GEISTR(15), (150, 156, 172))

    # ---------------- testimonial  4600–5200
    p.rect(0, 4600, CW, 600, fill=PAPER)

    def draw_quote(c):
        c.rect(0, 0, CONTENT, 400, fill=(252, 252, 253), outline=LINE, r=28)
        c.text(56, 62, "\u201cThey rebuilt the brand in six weeks", GEIST(40))
        c.text(56, 118, "and it still feels like ours.\u201d", GEIST(40))
        c.rect(56, 282, 56, 56, fill=(214, 220, 236), r=28)
        c.text(130, 296, "Nadia Farid", GEIST(18))
        c.text(130, 322, "Founder, Cassia", GEISTR(15), GREY)
    piece("testimonial", PAD, 4680, CONTENT, 400, draw_quote, lift=112, angle=30)

    # ---------------- journal  5200–5700
    p.rect(0, 5200, CW, 500, fill=TINT)
    p.text(PAD, 5242, "Journal", GEIST(36))
    for i, title in enumerate(["The type we didn't ship", "Notes on a slow launch"]):
        x = PAD + i * 582

        def draw_post(c, title=title):
            c.rect(0, 0, 554, 200, fill=PAPER, r=20)
            c.rect(24, 24, 104, 152, fill=(226, 231, 241), r=14)
            c.text(152, 40, title, GEIST(21))
            c.text(152, 82, "6 min read", GEISTR(15), GREY)
        piece(f"post{i}", x, 5300, 554, 200, draw_post, lift=34, angle=20)

    # ---------------- footer  5700–6200
    p.rect(0, 5700, CW, 500, fill=INK)
    p.text(PAD, 5760, "Let's make", GEIST(92), (255, 255, 255))
    p.text(PAD, 5864, "something that lasts.", GEIST(92), (255, 255, 255))
    p.text(PAD, 6010, "hello@lashin.studio", GEISTR(20), (168, 176, 196))
    p.text(CW - PAD - 118, 6014, "Cairo · Berlin", GEISTR(15), (140, 148, 168))

    # one copy WITH the pieces (used once everything is lying flat again:
    # overhead, dive, end card) and one WITHOUT them (the flight)
    page.img.convert("RGB").save(os.path.join(OUT, "flat.png"))

    # the base page must not carry the pieces: they fly as their own quads.
    # fill each rect with the colour of the surface it sat on
    for pc in pieces:
        sx, sy, w, h = S(pc["x"]), S(pc["y"]), S(pc["w"]), S(pc["h"])
        probe = (max(0, sx - 5), sy + h // 2) if pc["x"] > 20 else (sx + w + 5, sy + h // 2)
        col = page.img.getpixel((min(probe[0], page.img.width - 1), min(probe[1], page.img.height - 1)))
        page.d.rectangle([sx, sy, sx + w - 1, sy + h - 1], fill=col)

    return page, pieces, H


def main():
    os.makedirs(os.path.join(OUT, "pieces"), exist_ok=True)
    page, pieces, H = build()
    page.img.convert("RGB").save(os.path.join(OUT, "base.png"))
    man = {"width": CW, "height": H, "scale": SCALE, "brand": BRAND, "pieces": []}
    for pc in pieces:
        path = os.path.join(OUT, "pieces", pc["id"] + ".png")
        pc["img"].save(path)
        man["pieces"].append({k: v for k, v in pc.items() if k != "img"} | {"file": path})
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(man, fh, indent=1)
    print(f"page {CW}x{H} css → {page.img.size} px · {len(pieces)} pieces")
    for pc in man["pieces"]:
        print(f"  {pc['id']:12s} y{pc['y']:5d}–{pc['y']+pc['h']:<5d} lift {pc['lift']:5.1f} · {pc['angle']:.0f}°")


if __name__ == "__main__":
    main()
