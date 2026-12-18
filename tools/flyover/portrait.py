#!/usr/bin/env python3
"""The fly-over, on a portrait instead of a page.

Same camera laws as `film.py` (56° off vertical, focal 1880, one integrated
speed curve, thin depth of field), but the subject is a photograph lying on the
studio floor, and the closing card is a crop of the face rather than a page top.

    python3 tools/flyover/portrait.py --build
    python3 tools/flyover/portrait.py --still 0,1.6,2.5,5,6.5,9.3,11
"""
import argparse
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film as F  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "out-portrait")
FONTS = os.path.join(ROOT, "scene", "assets", "fonts")
SRC = "/tmp/arena-coding-uploads/IMG_5609.jpg"

# ---- the photograph, in CSS page px (1440 wide)
PH_W, PH_H = 1440, 1699
PW, PH = F.W, F.H

# ---- the ending: a crop of the face, landed as a card
CROP_Z0, CROP_H = 285, 862
CARD_W = 1018.0
CARD_S = CARD_W / PH_W                 # 0.7069
CARD_TOP = 296
CARD_H = CROP_H * CARD_S

STRIP_S = (PH - 96) / PH_H

# ---- the glide: head top → the bow tie, same curve, slower cruise
Z0 = 820.0
CRUISE = 62.0
D0, D1 = 1780.0, 1300.0     # the lens pushes in as it nears the print's end


def patch_film():
    F.CRUISE = CRUISE
    F.Z_TABLE = None
    F.cam_page_bottom = float(PH_H)
    F.Z0 = Z0
    F.D0, F.D1 = D0, D1


# ---------------------------------------------------------------- assets
def build():
    os.makedirs(os.path.join(OUT, "pieces"), exist_ok=True)
    sc = 1.5          # raster scale of the photo
    im = Image.open(SRC).convert("RGB").resize((int(PH_W * sc), int(PH_H * sc)), Image.LANCZOS)
    base = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2BGR)

    # the pieces: the eyes and the bow tie, feathered so no rectangle shows
    specs = [
        ("eyes", 347, 640, 787, 210, 0.0, 0.0, "ellipse", False),
        ("bow", 405, 1470, 683, 229, 0.0, 0.0, "rect", False),
    ]
    pieces = []
    hole = np.zeros(base.shape[:2], np.uint8)
    for pid, x, y, w, h, lift, angle, shape, dig in specs:
        x0, y0, x1, y1 = int(x * sc), int(y * sc), int((x + w) * sc), int((y + h) * sc)
        crop = base[y0:y1, x0:x1].copy()
        fpx = int(70 * sc)
        if shape == "ellipse":
            yy = (np.arange(crop.shape[0])[:, None] - crop.shape[0] / 2) / (crop.shape[0] / 2)
            xx = (np.arange(crop.shape[1])[None, :] - crop.shape[1] / 2) / (crop.shape[1] / 2)
            rr = np.sqrt(xx ** 2 + yy ** 2)
            alpha = np.clip((1.0 - rr) / 0.55, 0, 1) ** 1.1
        else:
            yy = np.arange(crop.shape[0])[:, None]
            xx = np.arange(crop.shape[1])[None, :]
            d = np.minimum(np.minimum(yy, crop.shape[0] - 1 - yy),
                           np.minimum(xx, crop.shape[1] - 1 - xx)).astype(np.float32)
            alpha = np.clip(d / fpx, 0, 1) ** 0.8
        rgba = np.dstack([crop, (alpha * 255).astype(np.uint8)])
        cv2.imwrite(os.path.join(OUT, "pieces", pid + ".png"), rgba)
        pieces.append({"id": pid, "x": x, "y": y, "w": w, "h": h,
                       "lift": lift, "angle": angle,
                       "shadow": (pid == "bow"), "soft": False,
                       "file": os.path.join(OUT, "pieces", pid + ".png")})
        # inpaint the hole the piece leaves behind (only where it really lifts)
        if dig:
            m = np.zeros(base.shape[:2], np.uint8)
            m[max(0, y0 - fpx):y1 + fpx, max(0, x0 - fpx):x1 + fpx] = 255
            hole = np.maximum(hole, m)

    flat = base.copy()
    clean = cv2.inpaint(base, hole, 12, cv2.INPAINT_TELEA)
    # rounded corners on the photo itself: the studio floor shows through them
    r = int(24 * sc)
    mask = np.zeros(clean.shape[:2], np.uint8)
    cv2.rectangle(mask, (r, r), (clean.shape[1] - r, clean.shape[0] - r), 255, -1)
    for c in [(r, r), (clean.shape[1] - r, r), (r, clean.shape[0] - r), (clean.shape[1] - r, clean.shape[0] - r)]:
        cv2.circle(mask, c, r, 255, -1)
    clean4 = np.dstack([clean, np.full(mask.shape, 255, np.uint8)])

    cv2.imwrite(os.path.join(OUT, "base.png"), clean4.astype(np.uint8))

    cv2.imwrite(os.path.join(OUT, "flat.png"), flat.astype(np.uint8))
    man = {"width": PH_W, "height": PH_H, "scale": sc, "brand": "LASHiN",
           "base": os.path.join(OUT, "base.png"), "pieces": pieces}
    json.dump(man, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    print(f"photo {PH_W}x{PH_H} css → {clean.shape[1]}x{clean.shape[0]} px · {len(pieces)} pieces")


# ---------------------------------------------------------------- camera
# ---------------------------------------------------------------- beat grid
# transients measured on the final cut of the song (25 ms RMS envelope):
# (time in the film, strength 0..1)
ACCENTS = [(0.20, 0.66), (1.60, 0.54), (2.30, 0.36), (2.95, 0.34), (3.70, 0.34),
           (4.38, 0.64), (5.78, 0.38), (6.50, 0.39), (7.18, 0.34), (7.95, 0.32),
           (8.58, 0.92), (9.48, 0.51), (9.98, 0.98), (10.88, 0.44), (11.23, 0.53)]
PUNCH = 0.018            # lens push on every beat (%)
BREATH = 1.5             # px the camera floats forward/back on the beat
BEAT = 0.70              # s between beats (86 bpm)
SHAKE_HIT = 9.98         # the card lands here: one 2 px jolt, no more


def accent_env(t, decay=0.20):
    """sum of decaying pulses on every musical beat, 0..1.3"""
    v = 0.0
    for ta, st in ACCENTS:
        if 0.0 <= t - ta < 1.1:
            v += st * math.exp(-(t - ta) / decay)
    return min(v, 1.3)


def breath_at(t):
    """speed breathing, phase-locked to the grid; tapers in and out so the
    scripted moves (rise, strip, dive, card) are untouched"""
    if t < 0.30 or t > 8.15:
        return 0.0
    g = F.smooth((t - 0.30) / 0.90) * (1 - F.smooth((t - 7.55) / 0.60))
    return -BREATH * g * math.sin(2 * math.pi * (t - 0.20) / BEAT)


def punch_scale(t):
    return 1.0 + PUNCH * accent_env(t)


def cam_at(t):
    zc = Z0 + F.z_of(t) + breath_at(t)
    if t <= 8.30:
        dist = F.lerp(F.D0, F.D1, F.smooth((t - 0.15) / 7.6)) / punch_scale(t)
        return F.Cam(zc, dist, F.TILT)

    if t < 9.25:                                    # rise: log zoom out, flatten
        u = (t - 8.30) / 0.95
        prog = F.smooth(u)
        d0 = F.lerp(F.D0, F.D1, F.smooth((8.3 - 0.15) / 7.6))
        d1 = F.FOCAL / STRIP_S
        dist = math.exp(F.lerp(math.log(d0), math.log(d1), prog)) / punch_scale(t)
        tilt = F.TILT * (1 - F.smooth((t - 8.15) / 0.80))
        zt = F.lerp(Z0 + F.z_of(8.30), PH_H / 2, prog)
        cam = F.Cam(zt, dist, tilt)
        q = cam.project(np.array([[0, 0, PH_H], [PH_W, 0, PH_H]], float))
        off = (PH - 42) - float(np.mean(q[:, 1]))
        g = F.smooth((t - 8.55) / 0.55)
        if abs(off) < 4000:
            cam.settle_off = off * g
        return cam

    if t < 9.47:                                    # overhead strip, creep 3.5%
        p = (t - 9.25) / 0.22
        s = STRIP_S * (1 + 0.035 * p) * punch_scale(t)
        top = (PH - 42) - PH_H * s / punch_scale(t) - (PH_H * STRIP_S * (punch_scale(t) - 1)) / 2 - PH_H * s * 0.035 * p
        top = (PH - 42) - PH_H * STRIP_S * (1 + 0.035 * p) * punch_scale(t)
        top = (PH - 42) - PH_H * s
        top += PH_H * STRIP_S * (1 + 0.035 * p) * (punch_scale(t) - 1) / 2
        return F.Cam(0, 9000, 0, flat=(s, top, F.PAGE_CX))

    if t < 9.97:                                    # dive to the face card
        p = (t - 9.47) / 0.50
        k = F.smoother(p)
        s_from = STRIP_S * 1.035
        s = math.exp(F.lerp(math.log(s_from), math.log(CARD_S), k))
        # where the crop's top edge has to end up
        top_from = (PH - 42) - PH_H * s_from
        top_to = CARD_TOP - CROP_Z0 * CARD_S
        top = F.lerp(top_from, top_to, F.smooth(F.clamp(p / 0.45)))
        pk = punch_scale(t)
        top -= (PH_H * s * (pk - 1)) / 2
        return F.Cam(0, 9000, 0, flat=(s * pk, top, F.PAGE_CX))

    creep = 1 + 0.02 * F.smooth((t - 10.6) / 3.9)
    s_c = CARD_S * creep * punch_scale(t)
    return F.Cam(0, 9000, 0, flat=(s_c, CARD_TOP - CROP_Z0 * s_c + (CARD_H - CROP_H * s_c) / 2,
                                   F.PAGE_CX))


# ---------------------------------------------------------------- scene
class PortraitScene(F.Scene):
    def __init__(self):
        man = json.load(open(os.path.join(OUT, "manifest.json")))
        self.man = man
        self.scale = man["scale"]
        p4 = cv2.imread(os.path.join(OUT, "base.png"), cv2.IMREAD_UNCHANGED)
        self.page = p4[:, :, :3]
        self.page_alpha = p4[:, :, 3]
        self.flat_img = cv2.imread(os.path.join(OUT, "flat.png"), cv2.IMREAD_COLOR)
        self.page_h = self.page.shape[0]
        self.pieces = []
        for pc in man["pieces"]:
            im = cv2.imread(pc["file"], cv2.IMREAD_UNCHANGED)
            self.pieces.append(dict(pc, img=im))
        self.floor = self.make_floor()

    def render(self, t):
        cam = cam_at(t)
        frame = self.floor.copy()
        frame = self._jolt(frame, t)
        if t >= 9.97:
            return self.card(t)
        if cam.flat is None:
            frame = self.page_floor_shadow(frame, cam)
            frame = self.draw_page(frame, cam, t)
            order = sorted(self.pieces, key=lambda pc: -F.piece_depth(cam, pc))
            for pc in self.pieces:
                lift, ang = F.lift_at(pc, t)
                if lift <= 0.3 and ang <= 0.3:
                    continue
                if not F.visible_piece(cam, pc):
                    continue
                frame = self.draw_piece(frame, cam, pc, lift, ang)
            return frame
        return self.flat_photo(t, cam)

    def _jolt(self, frame, t):
        """the card hit: a 2 px downward jolt over ~4 frames, then still"""
        if t < SHAKE_HIT or t > SHAKE_HIT + 0.30:
            return frame
        dy = int(round(2.4 * math.exp(-(t - SHAKE_HIT) / 0.045)))
        if dy <= 0:
            return frame
        out = np.empty_like(frame)
        out[dy:] = frame[:-dy]
        out[:dy] = frame[0]
        return out

    # ---- overhead / dive: the photo as a card, cropped to the face
    def flat_photo(self, t, cam):
        s, top, _ = cam.flat
        ph = int(round(PH_H * s))
        pw = int(round(PH_W * s))
        img = cv2.resize(self.flat_img, (max(4, pw), max(4, ph)), interpolation=cv2.INTER_AREA)
        x0 = int(round(PW / 2 - pw / 2))
        y0 = int(round(top))
        R = int(round(F.lerp(24, 38, F.smooth((t - 9.47) / 0.5)) * s * 1.0))
        _m = Image.new("L", (max(4, pw), max(4, ph)), 0)
        ImageDraw.Draw(_m).rounded_rectangle([0, 0, max(4, pw) - 1, max(4, ph) - 1],
                                             radius=max(2, R), fill=255)
        alpha = np.asarray(_m)
        layer = np.dstack([img, alpha]).astype(np.float32)
        frame = self.floor.copy()
        sh = np.zeros((PH, PW), np.float32)
        ys0, ys1 = max(0, y0 + 8), min(PH, y0 + ph + 8)
        xs0, xs1 = max(0, x0), min(PW, x0 + pw)
        if ys1 > ys0 and xs1 > xs0:
            sh[ys0:ys1, xs0:xs1] = alpha[max(0, ys0 - y0 - 8):ys1 - y0 - 8, xs0 - x0:xs1 - x0] / 255.0
        sh = cv2.GaussianBlur(sh, (0, 0), 20)
        frame = frame * (1 - 0.20 * sh[..., None]) + F.SHADOW_INK[None, None] * (0.20 * sh[..., None])
        frame = F.paste_rgba(frame, layer, x0, y0)

        return frame

    # ---- the end card
    def card(self, t):
        S2 = 2
        w2, h2 = PW * S2, PH * S2
        yy, xx = np.mgrid[0:h2, 0:w2].astype(np.float32)
        d = np.sqrt(((xx - w2 / 2) / (w2 / 2)) ** 2 + ((yy - h2 / 2) / (h2 / 2)) ** 2) / 1.414
        d = np.clip(d, 0, 1)[..., None] ** 1.4
        bg = F.FLOOR_MID[None, None] * (1 - d) + F.FLOOR_EDGE[None, None] * d
        img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).convert("RGBA")

        creep = 1 + 0.02 * F.smooth((t - 10.6) / 3.9)
        cw = int(CARD_W * creep * S2)
        ch = int(CARD_H * creep * S2)
        x0 = int(w2 / 2 - cw / 2)
        y0 = int(CARD_TOP * S2)

        sc = self.scale
        crop = self.flat_img[int(CROP_Z0 * sc):int((CROP_Z0 + CROP_H) * sc)]
        crop = cv2.resize(crop, (cw, ch), interpolation=cv2.INTER_AREA)
        hero = Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)).convert("RGBA")

        R = int(38 * S2 / 2)
        mask = Image.new("L", (cw, ch), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=R, fill=255)

        # soft blurs before the card so they never grey it out
        blob = Image.new("RGBA", (w2, h2), (0, 0, 0, 0))
        bd = ImageDraw.Draw(blob)
        for bx, by, rr in [(-0.05, 1.02, 0.40), (0.68, 1.06, 0.44)]:
            cx_, cy_ = bx * w2, by * h2
            bd.ellipse([cx_ - rr * w2, cy_ - rr * h2, cx_ + rr * w2, cy_ + rr * h2],
                       fill=(26, 33, 51, 44))
        img = Image.alpha_composite(img, blob.filter(ImageFilter.GaussianBlur(70 * S2 / 2)))

        shadow = Image.new("L", (w2, h2), 0)
        shadow.paste(mask, (x0, y0 + int(9 * S2)))
        sh = np.asarray(shadow.filter(ImageFilter.GaussianBlur(26 * S2 / 2)), np.float32)[..., None] / 255 * 0.22
        base = np.asarray(img, np.float32)
        base[..., :3] = base[..., :3] * (1 - sh) + F.SHADOW_INK[None, None] * sh
        img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA")
        img.paste(hero, (x0, y0), mask)
        dr = ImageDraw.Draw(img)

        f_g = lambda s_: ImageFont.truetype(os.path.join(FONTS, "Geist-Medium.ttf"), int(s_ * S2))
        f_s = lambda s_: ImageFont.truetype(os.path.join(FONTS, "InstrumentSerif-Italic.ttf"), int(s_ * S2))
        f_b = lambda s_: ImageFont.truetype(os.path.join(FONTS, "Geist-SemiBold.ttf"), int(s_ * S2))

        # badge
        if t > 10.02:
            fb = f_b(21)
            label = "LASHiN"
            tw_ = dr.textlength(label, font=fb)
            pw_ = tw_ + 66 * S2
            px0 = (w2 - pw_) / 2
            dr.rounded_rectangle([px0, 40 * S2, px0 + pw_, 84 * S2], radius=22 * S2, fill=(255, 255, 255, 255))
            dr.ellipse([px0 + 20 * S2, 52 * S2, px0 + 40 * S2, 72 * S2], fill=(26, 33, 51, 255))
            dr.text((px0 + 50 * S2, 62 * S2), label, font=fb, fill=(26, 33, 51, 255), anchor="lm")

        # line 1
        words1 = ["Ahmed", "Lashin"]
        f1 = f_g(74)
        gap = dr.textlength(" ", font=f1)
        ws = [dr.textlength(w_, font=f1) for w_ in words1]
        x = (w2 - (sum(ws) + gap * (len(words1) - 1))) / 2
        for i, w_ in enumerate(words1):
            a = F.smooth((t - (10.12 + i * 0.06)) / 0.22)
            if a > 0:
                dr.text((x, 100 * S2 + (1 - a) * 14 * S2), w_, font=f1, fill=(26, 33, 51, int(255 * a)))
            x += ws[i] + gap

        # italic tail
        words2 = ["2027"]
        f2 = f_s(82)
        tw2 = dr.textlength(words2[0], font=f2)
        x = (w2 - tw2) / 2
        a = F.smooth((t - 10.36) / 0.34)
        if a > 0:
            lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
            ImageDraw.Draw(lay).text((x, 186 * S2 + (1 - a) * 16 * S2), words2[0], font=f2,
                                     fill=(0x8B, 0x8B, 0x92, int(255 * a)))
            if a < 1:
                lay = lay.filter(ImageFilter.GaussianBlur((1 - a) * 6 * S2))
            img = Image.alpha_composite(img, lay)

        out = np.asarray(img.convert("RGB"), np.float32)[:, :, ::-1]
        return np.ascontiguousarray(cv2.resize(out, (PW, PH), interpolation=cv2.INTER_AREA))


def stills(times, outdir="/tmp"):
    os.makedirs(outdir, exist_ok=True)
    patch_film()
    sc = PortraitScene()
    for t in times:
        f = np.clip(sc.render(t), 0, 255).astype(np.uint8)
        p = os.path.join(outdir, f"p_{t:05.2f}.png")
        ok = cv2.imwrite(p, f)
        print(("· " if ok else "!! failed ") + p)


def video(out, fps=60, subframes=3, shutter=0.6, crf=16):
    import subprocess
    import time
    patch_film()
    ff = os.environ.get("FFMPEG", "ffmpeg")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{PW}x{PH}", "-r", str(fps),
           "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sc = PortraitScene()
    n = int(round(14.5 * fps))
    t0 = time.time()
    for i in range(n):
        acc = np.zeros((PH, PW, 3), np.float32)
        for k in range(subframes):
            dt = ((k + 0.5) / subframes - 0.5) * shutter / fps
            acc += sc.render(i / fps + dt)
        p.stdin.write(np.clip(acc / subframes, 0, 255).astype(np.uint8).tobytes())
        if i % 30 == 0 or i == n - 1:
            el = time.time() - t0
            print(f"{i}/{n}  {el:6.0f}s  eta {el / (i + 1) * (n - i - 1):5.0f}s", flush=True)
    p.stdin.close()
    p.wait()
    print("done", out, flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true")
    ap.add_argument("--still", default="")
    ap.add_argument("--out", default="/tmp")
    ap.add_argument("--video", default="")
    ap.add_argument("--subframes", type=int, default=3)
    ap.add_argument("--crf", type=int, default=16)
    a = ap.parse_args()
    if a.build:
        build()
    if a.still:
        stills([float(v) for v in a.still.split(",")], a.out)
    if a.video:
        video(a.video, 60, a.subframes, 0.6, a.crf)
