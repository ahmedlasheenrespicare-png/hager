#!/usr/bin/env python3
"""fly-over — the camera, the speed curve and the frame, all from t.

No browser here, so the film is computed the way the spec describes it rather
than in WebGL: the page is a textured quad on the floor, every lifted piece is
its own quad at its own height, painter's order, and depth of field is applied
per depth band. Everything is a pure function of t inside render(t).

    python3 tools/flyover/film.py --still 0,1.6,2.5,5,6.5,9.3,11
"""
import argparse
import json
import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "out")
FONTS = os.path.join(ROOT, "scene", "assets", "fonts")

W, H = 1440, 1152
FOCAL = 1880.0            # px
TILT = math.radians(56)   # off straight-down
CRUISE = 770.0            # page px / s
D0, D1 = 1360.0, 1700.0   # camera distance, eases out, never back in
PAGE_CX = 720.0

FLOOR_MID = np.array([0xF9, 0xFB, 0xFB], np.float32)
FLOOR_EDGE = np.array([0xF2, 0xF3, 0xF6], np.float32)
SHADOW_INK = np.array([0x1A, 0x21, 0x33], np.float32)


# ---------------------------------------------------------------- easing
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def smoother(x):
    x = clamp(x)
    return x * x * x * (x * (6 * x - 15) + 10)


def lerp(a, b, k):
    return a + (b - a) * k


# ---------------------------------------------------------------- speed
def speed(t):
    """share of cruise — 0 → 0.5 → 1.0 → 1.0 → 0.12 (never a dip)"""
    if t < 0.6:
        return 0.5 * smooth(t / 0.6)
    if t < 1.25:
        return 0.5
    if t < 1.6:
        return lerp(0.5, 1.0, smooth((t - 1.25) / 0.35))
    if t < 7.3:
        return 1.0
    if t < 8.3:
        return lerp(1.0, 0.12, smooth((t - 7.3) / 1.0))
    return 0.12


def build_track(t_end=14.5, dt=1 / 480):
    n = int(t_end / dt) + 2
    z = np.zeros(n + 1)
    for i in range(1, n + 1):
        t = i * dt
        z[i] = z[i - 1] + CRUISE * speed(t - dt / 2) * dt
    return z, dt


Z_TABLE = None
Z_DT = 1 / 480


def z_of(t):
    global Z_TABLE, Z_DT
    if Z_TABLE is None:
        Z_TABLE, Z_DT = build_track()
    i = clamp(t / Z_DT, 0, len(Z_TABLE) - 1.001)
    i0 = int(i)
    k = i - i0
    return Z_TABLE[i0] * (1 - k) + Z_TABLE[i0 + 1] * k


# ---------------------------------------------------------------- camera
class Cam:
    """a pinhole looking at (0, 0, target_z) from distance `dist`, tilted `tilt`"""

    def __init__(self, target_z, dist, tilt, flat=None):
        self.tilt, self.dist, self.target_z = tilt, dist, target_z
        self.flat = flat            # (scale, top_y, x_centre) → pure 2D, straight down
        if flat is None:
            self.C = np.array([PAGE_CX, dist * math.cos(tilt), target_z + dist * math.sin(tilt)])
            f = np.array([0.0, -math.cos(tilt), -math.sin(tilt)])
            r = np.array([1.0, 0.0, 0.0])
            u = np.cross(r, f)
            self.f, self.r, self.u = f, r, u
        else:
            self.C = np.array([0.0, dist, target_z])

    # page (x, z) → screen, as a 3×3 homography
    def page_H(self):
        if self.flat is not None:
            s, top, xc = self.flat
            return np.array([[s, 0.0, W / 2 - xc * s],
                             [0.0, s, top],
                             [0.0, 0.0, 1.0]], np.float64)
        C, f, r, u = self.C, self.f, self.r, self.u
        Cr, Cu, Cf = C @ r, C @ u, C @ f
        sx = np.array([W / 2 * f[0] + FOCAL * r[0], W / 2 * f[2] + FOCAL * r[2],
                       -(W / 2 * Cf + FOCAL * Cr)])
        sy = np.array([H / 2 * f[0] - FOCAL * u[0], H / 2 * f[2] - FOCAL * u[2],
                       -H / 2 * Cf + FOCAL * Cu])
        last = np.array([f[0], f[2], -Cf])
        return np.stack([sx, sy, last]).astype(np.float64)

    def project(self, pts):
        """pts: (x, y, z) world → (sx, sy, depth)"""
        if self.flat is not None:
            s, top, xc = self.flat
            out = np.empty((len(pts), 3))
            out[:, 0] = W / 2 + (pts[:, 0] - xc) * s
            out[:, 1] = top + pts[:, 2] * s
            out[:, 2] = 5000.0
            return out
        P = np.asarray(pts, np.float64) - self.C
        d = P @ self.f
        out = np.empty((len(pts), 3))
        out[:, 0] = W / 2 + FOCAL * (P @ self.r) / d
        out[:, 1] = H / 2 - FOCAL * (P @ self.u) / d
        out[:, 2] = d
        return out


Z0 = 369.0          # page z under the frame centre at t = 0 (top half of the hero)


def cam_at(t):
    """the whole move: flight → rise → overhead → dive → card (flat from 9.25)"""
    zc = Z0 + z_of(t)
    # ---- flight
    if t <= 8.30:
        dist = lerp(D0, D1, smooth((t - 0.15) / 7.6))
        tilt = TILT
        return Cam(zc, dist, tilt)

    # ---- rise 8.30 → 9.25: log zoom out, tilt flattens, bottom edge lands at 42 px
    if t < 9.25:
        u = (t - 8.30) / 0.95
        # trapezoid speed on the log scale: 7.75-8.35 speeding up, even, slow to stop
        if u < 0.10:
            k = smoother(u / 0.10) * 0.0
        zc0, zc1 = Z0 + z_of(8.30), 2480.0
        prog = smooth(u) if True else u
        d0, d1 = lerp(D0, D1, smooth((8.3 - 0.15) / 7.6)), 8400.0
        dist = math.exp(lerp(math.log(d0), math.log(d1), prog))
        tilt = TILT * (1 - smooth((t - 8.15) / 0.80))
        zt = lerp(zc0, zc1, prog)
        cam = Cam(zt, dist, tilt)
        # settle the page bottom on the 42 px line: a screen offset that is
        # already gone by the time the tilt is flat
        Hm = cam.page_H()
        pb = np.array([[0, 0, cam_page_bottom], [1440, 0, cam_page_bottom]], np.float64)
        q = cam.project(pb)
        off = (H - 42) - float(np.mean(q[:, 1]))
        g = smooth((t - 8.55) / 0.55)
        if abs(off) < 3000:
            cam.settle_off = off * g
        return cam

    # ---- overhead + dive + card: straight down, pure 2D
    s_strip = (H - 42) / cam_page_bottom
    if t < 9.47:                                  # overhead: creep 3.5% closer
        p = (t - 9.25) / 0.22
        s = s_strip * (1 + 0.035 * p)
        top = (H - 42) - cam_page_bottom * s
        return Cam(0, 8400, 0, flat=(s, top, PAGE_CX))

    if t < 9.97:                                  # dive: log scale, top pinned
        p = (t - 9.47) / 0.50
        k = smoother(p)                            # quadratic ease in-out
        s_from = s_strip * 1.035
        s_to = 1018.0 / 1440.0
        s = math.exp(lerp(math.log(s_from), math.log(s_to), k))
        top = lerp((H - 42) - cam_page_bottom * s_from, 0.0, smooth(clamp(p / 0.35)))
        drop = smooth(clamp((p - 0.72) / 0.28))
        top = lerp(top, 283.0, drop)
        return Cam(0, 8400, 0, flat=(s, top, PAGE_CX))

    s = 1018.0 / 1440.0 * (1 + 0.02 * smooth((t - 10.6) / 3.9))
    return Cam(0, 8400, 0, flat=(s, 283.0, PAGE_CX))


cam_page_bottom = 6200.0


# ---------------------------------------------------------------- assets
class Scene:
    def __init__(self):
        man = json.load(open(os.path.join(OUT, "manifest.json")))
        self.man = man
        self.scale = man["scale"]
        self.page = cv2.imread(os.path.join(OUT, "base.png"), cv2.IMREAD_COLOR)
        self.flat_img = cv2.imread(os.path.join(OUT, "flat.png"), cv2.IMREAD_COLOR)
        self.page_h = self.page.shape[0]
        self.pieces = []
        for pc in man["pieces"]:
            im = cv2.imread(pc["file"], cv2.IMREAD_UNCHANGED)
            self.pieces.append(dict(pc, img=im))
        self.floor = self.make_floor()

    @staticmethod
    def make_floor():
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 1.414
        d = np.clip(d, 0, 1)[..., None] ** 1.4
        return (FLOOR_MID[None, None] * (1 - d) + FLOOR_EDGE[None, None] * d).astype(np.float32)

    # -------------------------------------------------- piece 3D
    @staticmethod
    def piece_quad(pc, lift, angle_deg):
        """the piece as a 3D quad (u,v) → (x,y,z); turns about its own middle,
        top edge rising toward the lens."""
        th = math.radians(angle_deg)
        x0, y0, w, h = pc["x"], pc["y"], pc["w"], pc["h"]
        mid = y0 + h / 2
        pts = []
        for (u, v) in [(0, 0), (w, 0), (w, h), (0, h)]:
            d = (h / 2 - v)                      # + toward the far (top) edge
            pts.append((x0 + u, lift + d * math.sin(th), mid - d * math.cos(th)))
        return np.array(pts, np.float64)

    def draw_piece(self, frame, cam, pc, lift, angle, alpha=1.0):
        quad = self.piece_quad(pc, lift, angle)
        q = cam.project(quad)
        if (q[:, 2] <= 60).any():
            return frame
        src = np.array([[0, 0], [pc["img"].shape[1], 0],
                        [pc["img"].shape[1], pc["img"].shape[0]], [0, pc["img"].shape[0]]], np.float64)
        M = cv2.getPerspectiveTransform(src.astype(np.float32), q[:, :2].astype(np.float32))
        centre_depth = float(np.mean(q[:, 2]))
        r = 0.0 if pc.get("soft") is False else blur_radius(centre_depth)
        img = pc["img"]
        if r > 0.6:
            img = blur_fast(img, r * 0.55)
        # shadow first (already composited by caller), then the piece
        warped = cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_LINEAR,
                                     borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        return composite(frame, warped, alpha)

    def draw_piece_shadow(self, frame, cam, pc, lift):
        if not pc.get("shadow", True):
            return frame
        off_x, off_z = 0.10 * lift, 4 + 0.36 * lift
        quad = self.piece_quad(pc, 0.0, 0.0)
        quad[:, 0] += off_x
        quad[:, 2] += off_z
        q = cam.project(quad)
        if (q[:, 2] <= 60).any():
            return frame
        h, w = pc["img"].shape[:2]
        solid = np.zeros((h, w, 4), np.uint8)
        a = pc["img"][:, :, 3]
        solid[:, :, 0] = SHADOW_INK[2]
        solid[:, :, 1] = SHADOW_INK[1]
        solid[:, :, 2] = SHADOW_INK[0]
        solid[:, :, 3] = (a.astype(np.float32) * 0.26).astype(np.uint8)
        src = np.array([[0, 0], [w, 0], [w, h], [0, h]], np.float32)
        M = cv2.getPerspectiveTransform(src, q[:, :2].astype(np.float32))
        sh = cv2.warpPerspective(solid, M, (W, H), flags=cv2.INTER_LINEAR)
        depth = float(np.mean(q[:, 2]))
        rad = (7 + 0.5 * lift) * (FOCAL / max(depth, 1)) * 0.35
        if rad > 0.6:
            sh = blur_fast(sh, min(rad, 60))
        return composite(frame, sh, 1.0)

    # -------------------------------------------------- floor page
    def draw_page(self, frame, cam, t):
        Hm = cam.page_H()
        # clip the source to what is in front of the lens and on screen
        if cam.flat is None:
            z_top, z_bot = visible_z(cam)
        else:
            s, top, _ = cam.flat
            z_top, z_bot = (-top - 40) / s, (H - top + 40) / s
        z_top = max(0.0, z_top)
        z_bot = min(cam_page_bottom, z_bot)
        if z_bot <= z_top + 8:
            return frame
        y0, y1 = int(z_top * self.scale), int(z_bot * self.scale)
        y0, y1 = max(0, y0), min(self.page_h, y1)
        src = self.page[y0:y1]
        sc = self.scale
        M = Hm @ np.array([[1 / sc, 0, 0], [0, 1 / sc, y0 / sc], [0, 0, 1]], np.float64)
        M = (M / M[2, 2]).astype(np.float64)
        warped = cv2.warpPerspective(src, M, (W, H), flags=cv2.INTER_LINEAR,
                                     borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255))
        alpha = getattr(self, "page_alpha", None)
        if alpha is not None:
            cov = cv2.warpPerspective(alpha[y0:y1].astype(np.float32) / 255.0, M, (W, H),
                                      flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT,
                                      borderValue=0)
        else:
            cov = cv2.warpPerspective(np.ones((y1 - y0, src.shape[1]), np.float32), M, (W, H),
                                      flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT,
                                      borderValue=0)
        cov = np.clip(cov, 0, 1)
        warped, _ = dof_page(warped, cam)
        return frame * (1 - cov[..., None]) + warped * cov[..., None]

    def render(self, t):
        cam = cam_at(t)
        frame = self.floor.copy()

        if t >= 9.97:
            return self.title_card(t)

        if cam.flat is None:
            # floor shadow of the page: the page's silhouette, blurred, wide
            frame = self.page_floor_shadow(frame, cam)
            frame = self.draw_page(frame, cam, t)
            order = sorted(self.pieces, key=lambda pc: -piece_depth(cam, pc))
            for pc in order:
                lift, ang = lift_at(pc, t)
                if lift <= 0.4 and ang <= 0.4:
                    continue
                if not visible_piece(cam, pc):
                    continue
                frame = self.draw_piece_shadow(frame, cam, pc, lift)
                frame = self.draw_piece(frame, cam, pc, lift, ang)
            return frame

        # ---- flat (overhead / dive): page as a card on the floor
        return self.flat_page(t, cam)

    def page_floor_shadow(self, frame, cam):
        """the page's soft wide shadow on the floor (offset a hair down-page)"""
        z_top, z_bot = visible_z(cam)
        z_top, z_bot = max(0.0, z_top - 30), min(cam_page_bottom, z_bot + 30)
        quad = np.array([[0, 0, z_top], [1440, 0, z_top], [1440, 0, z_bot], [0, 0, z_bot]])
        q = cam.project(quad)
        if (q[:, 2] <= 60).any():
            return frame
        src = np.array([[0, 0], [256, 0], [256, 256], [0, 256]], np.float32)
        M = cv2.getPerspectiveTransform(src, q[:, :2].astype(np.float32))
        sh = cv2.warpPerspective(np.ones((256, 256), np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
        sh = blur_fast(np.clip(sh, 0, 1), 30)
        k = sh * 0.20
        return frame * (1 - k[..., None]) + SHADOW_INK[None, None] * k[..., None]

    # -------------------------------------------------- flat phases
    def flat_page(self, t, cam):
        """overhead → dive: the page as one card on the floor, straight down"""
        s_, top, xc = cam.flat
        pw, ph = int(round(1440 * s_)), int(round(cam_page_bottom * s_))
        page = cv2.resize(self.flat_img, (max(1, pw), max(1, ph)), interpolation=cv2.INTER_AREA)
        x0 = int(round(W / 2 - xc * s_))
        y0 = int(round(top))
        R = max(2, int(round(24 * s_ * 1.6)))
        mask = np.zeros((ph, pw, 4), np.float32)
        mask[:, :, :3] = page.astype(np.float32)
        alpha = np.zeros((ph, pw), np.uint8)
        cv2.rectangle(alpha, (R, R), (pw - R, ph - R), 255, -1)
        for c_ in [(R, R), (pw - R, R), (R, ph - R), (pw - R, ph - R)]:
            cv2.circle(alpha, c_, R, 255, -1)
        mask[:, :, 3] = alpha
        frame = self.floor.copy()
        # soft wide shadow, offset a little down the screen
        sh = np.zeros((H, W), np.float32)
        ys0, ys1 = max(0, y0 + 10), min(H, y0 + ph + 10)
        xs0, xs1 = max(0, x0), min(W, x0 + pw)
        if ys1 > ys0 and xs1 > xs0:
            sh[ys0:ys1, xs0:xs1] = alpha[ys0 - y0 - 10:ys1 - y0 - 10, xs0 - x0:xs1 - x0] / 255.0
        sh = blur_fast(sh, 22)
        frame = frame * (1 - 0.22 * sh[..., None]) + SHADOW_INK[None, None] * (0.22 * sh[..., None])
        return paste_rgba(frame, mask.astype(np.float32), x0, y0)

    # -------------------------------------------------- end card
    def title_card(self, t):
        S2 = 2
        w2, h2 = W * S2, H * S2
        yy, xx = np.mgrid[0:h2, 0:w2].astype(np.float32)
        d = np.sqrt(((xx - w2 / 2) / (w2 / 2)) ** 2 + ((yy - h2 / 2) / (h2 / 2)) ** 2) / 1.414
        d = np.clip(d, 0, 1)[..., None] ** 1.4
        bg = (FLOOR_MID[None, None] * (1 - d) + FLOOR_EDGE[None, None] * d)
        img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).convert("RGBA")

        creep = 1 + 0.02 * smooth((t - 10.6) / 3.9)
        cw = int(1018 * creep * S2)
        ch = int(862 * (1018 / 1440) * creep * S2)
        x0 = int(w2 / 2 - cw / 2)
        y0 = int(296 * S2)

        hero = self.flat_img[0:int(862 * self.scale)]
        hero = cv2.resize(hero, (cw, ch), interpolation=cv2.INTER_AREA)
        hero = Image.fromarray(cv2.cvtColor(hero, cv2.COLOR_BGR2RGB)).convert("RGBA")

        # two huge soft blurs drifting in at the bottom corners
        blob = Image.new("RGBA", (w2, h2), (0, 0, 0, 0))
        bd = ImageDraw.Draw(blob)
        for bx, by, rr in [(-0.06, 1.02, 0.42), (0.66, 1.06, 0.46)]:
            cx_, cy_ = bx * w2, by * h2
            bd.ellipse([cx_ - rr * w2, cy_ - rr * h2, cx_ + rr * w2, cy_ + rr * h2],
                       fill=(26, 33, 51, 46))
        blob = blob.filter(ImageFilter.GaussianBlur(70 * S2 / 2))
        img = Image.alpha_composite(img, blob)

        R = int(38 * S2 / 2)
        mask = Image.new("L", (cw, ch), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=R, fill=255)

        # soft wide shadow under the card
        shadow = Image.new("L", (w2, h2), 0)
        shadow.paste(mask, (x0, y0 + int(10 * S2 / 2)))
        shadow = shadow.filter(ImageFilter.GaussianBlur(26 * S2 / 2))
        sh = np.asarray(shadow, np.float32)[..., None] / 255.0 * 0.20
        base = np.asarray(img, np.float32)
        base[..., :3] = base[..., :3] * (1 - sh) + SHADOW_INK[None, None] * sh
        img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA")
        img.paste(hero, (x0, y0), mask)

        dr = ImageDraw.Draw(img)
        f_geist = lambda s_: ImageFont.truetype(os.path.join(FONTS, "Geist-Medium.ttf"), int(s_ * S2))
        f_serif = lambda s_: ImageFont.truetype(os.path.join(FONTS, "InstrumentSerif-Italic.ttf"), int(s_ * S2))
        f_semi = lambda s_: ImageFont.truetype(os.path.join(FONTS, "Geist-SemiBold.ttf"), int(s_ * S2))

        # two logo tiles on the card's top corners: right one crisp at the edge
        f_tile = ImageFont.truetype(os.path.join(FONTS, "Geist-SemiBold.ttf"), int(44 * S2))
        tw = int(84 * S2)
        for tx, blur_amt in [(x0 + 30 * S2, 2.5), (x0 + cw - tw - 30 * S2, 0.0)]:
            tl = Image.new("RGBA", (tw, tw), (0, 0, 0, 0))
            td = ImageDraw.Draw(tl)
            td.rounded_rectangle([0, 0, tw - 1, tw - 1], radius=int(tw * 0.28),
                                 fill=(26, 33, 51, 255))
            td.text((tw / 2, tw / 2 + 1), "L", font=f_tile, fill=(255, 255, 255, 255), anchor="mm")
            if blur_amt:
                tl = tl.filter(ImageFilter.GaussianBlur(blur_amt))
            # its little shadow
            shl = tl.split()[3].filter(ImageFilter.GaussianBlur(6 * S2 / 2)).point(lambda v: int(v * 0.22))
            img.paste(Image.new("RGBA", tl.size, tuple(int(v) for v in SHADOW_INK) + (255,)),
                      (int(tx), int(y0 - tw + 16)), shl)
            img.paste(tl, (int(tx), int(y0 - tw + 10)), tl)
        dr = ImageDraw.Draw(img)

        # badge pill
        if t > 10.02:
            fb = f_semi(21)
            label = "LASHiN"
            tw_ = dr.textlength(label, font=fb)
            pw = tw_ + 66 * S2 / 2 * 2
            px0 = (w2 - pw) / 2
            dr.rounded_rectangle([px0, 40 * S2, px0 + pw, 84 * S2], radius=22 * S2,
                                 fill=(255, 255, 255, 255))
            dr.ellipse([px0 + 20 * S2, 52 * S2, px0 + 40 * S2, 72 * S2], fill=(26, 33, 51, 255))
            dr.text((px0 + 50 * S2, 62 * S2), label, font=fb, fill=(26, 33, 51, 255), anchor="lm")

        # line 1 — one word every 0.06 s
        words1 = ["Every", "pixel,", "placed", "by", "hand."]
        f1 = f_geist(74)
        gap = dr.textlength(" ", font=f1)
        widths = [dr.textlength(w_, font=f1) for w_ in words1]
        total = sum(widths) + gap * (len(words1) - 1)
        x = (w2 - total) / 2
        y = 100 * S2
        for i, w_ in enumerate(words1):
            a = smooth((t - (10.12 + i * 0.06)) / 0.22)
            if a > 0:
                dr.text((x, y + (1 - a) * 14 * S2), w_, font=f1,
                        fill=(26, 33, 51, int(255 * a)))
            x += widths[i] + gap

        # italic tail — one word every 0.05 s, rising 16 px out of a 12 px blur
        words2 = ["still", "breathing."]
        f2 = f_serif(82)
        gap2 = dr.textlength(" ", font=f2)
        widths2 = [dr.textlength(w_, font=f2) for w_ in words2]
        total2 = sum(widths2) + gap2 * (len(words2) - 1)
        x = (w2 - total2) / 2
        y2 = 186 * S2
        for i, w_ in enumerate(words2):
            a = smooth((t - (10.36 + i * 0.05)) / 0.34)
            if a > 0:
                lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
                ld = ImageDraw.Draw(lay)
                ld.text((x, y2 + (1 - a) * 16 * S2), w_, font=f2,
                        fill=(0x8B, 0x8B, 0x92, int(255 * a)))
                if a < 1:
                    lay = lay.filter(ImageFilter.GaussianBlur((1 - a) * 6 * S2))
                img = Image.alpha_composite(img, lay)
                dr = ImageDraw.Draw(img)
            x += widths2[i] + gap2

        out = np.asarray(img.convert("RGB"), np.float32)[:, :, ::-1]   # cv2 wants BGR
        return np.ascontiguousarray(cv2.resize(out, (W, H), interpolation=cv2.INTER_AREA))


# ---------------------------------------------------------------- helpers
def piece_depth(cam, pc):
    q = cam.project(np.array([[pc["x"] + pc["w"] / 2, 0, pc["y"] + pc["h"] / 2]]))
    return float(q[0, 2])


def visible_piece(cam, pc):
    q = cam.project(np.array([[pc["x"], 0, pc["y"]], [pc["x"] + pc["w"], 0, pc["y"] + pc["h"]]]))
    if (q[:, 2] <= 60).any():
        return False
    xs, ys = q[:, 0], q[:, 1]
    return not (xs.max() < -300 or xs.min() > W + 300 or ys.max() < -300 or ys.min() > H + 300)


def blur_radius(depth, focus=None):
    if focus is None:
        focus = FOCAL_DEPTH
    if depth <= 1:
        return 120
    if depth < focus:
        r = 75 * (focus - depth) / depth
    else:
        r = 6 * (depth - focus) / depth
    return float(max(0.0, min(120.0, r)))


FOCAL_DEPTH = 1360.0


def visible_z(cam):
    """page z window that lands inside the frame, straight from the pinhole"""
    if cam.flat is not None:
        s_, top, _ = cam.flat
        return max(0.0, (-top - 40) / s_), min(cam_page_bottom, (H - top + 40) / s_)
    D, th = cam.dist, cam.tilt
    if th < 1e-3:
        return 0.0, cam_page_bottom
    out = []
    for b in ((H / 2) / FOCAL, -(H / 2) / FOCAL):
        denom = cam.f[1] + b * cam.u[1]
        if abs(denom) < 1e-4:
            denom = -1e-4
        depth = -cam.C[1] / denom
        out.append(cam.target_z + (D - depth) / math.sin(th))
    z_far, z_near = min(out), max(out)
    return max(0.0, z_far - 60), min(cam_page_bottom, z_near + 60)


def dof_page(img, cam):
    """depth-driven blur on the floor plane, one band at a time"""
    global FOCAL_DEPTH
    FOCAL_DEPTH = cam.dist
    ys = np.arange(H, dtype=np.float32)
    b = -(ys - H / 2) / FOCAL
    denom = cam.f[1] + b * cam.u[1]
    denom = np.where(np.abs(denom) < 1e-3, -1e-3, denom)
    depth = -cam.C[1] / denom
    depth = np.clip(depth, 1, 20000)
    radii = np.array([blur_radius(float(dp)) for dp in depth])
    levels = [0, 3, 8, 18, 40, 80, 120]
    masks = np.zeros((len(levels), H), np.float32)
    for i, lv in enumerate(levels):
        masks[i] = np.exp(-((radii - lv) ** 2) / (2 * 5.0 ** 2)) + (1e-4 if lv == 0 else 0.0)
    masks = masks / np.maximum(1e-6, masks.sum(0, keepdims=True))
    out = np.zeros((H, W, 3), np.float32)
    for i, lv in enumerate(levels):
        if lv == 0:
            bl = img.astype(np.float32)
        else:
            bl = blur_fast(img, lv * 0.55).astype(np.float32)
        out += bl * masks[i][:, None, None]
    mask = np.ones((H, W), np.float32)
    return out, mask


def paste_rgba(frame, rgba, x0, y0):
    """composite a small RGBA buffer into the frame at (x0, y0), no clipping drama"""
    h, w = rgba.shape[:2]
    ys0, ys1 = max(0, y0), min(H, y0 + h)
    xs0, xs1 = max(0, x0), min(W, x0 + w)
    if ys1 <= ys0 or xs1 <= xs0:
        return frame
    blk = rgba[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0]
    a = (blk[:, :, 3:4] / 255.0)
    return np.concatenate([frame[:ys0], np.concatenate([
        frame[ys0:ys1, :xs0],
        frame[ys0:ys1, xs0:xs1] * (1 - a) + blk[:, :, :3] * a,
        frame[ys0:ys1, xs1:]], 1), frame[ys1:]], 0)


def blur_fast(img, sigma):
    """gaussian without paying for a 400-px kernel: blur small, then upscale"""
    if sigma < 0.6:
        return img
    if sigma <= 10:
        return cv2.GaussianBlur(img, (0, 0), sigma)
    h, w = img.shape[:2]
    k = max(2.0, sigma / 6.0)
    sw, sh = max(8, int(w / k)), max(8, int(h / k))
    small = cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), max(0.6, sigma / k))
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)


def composite(frame, rgba, alpha=1.0):
    a = (rgba[:, :, 3:4].astype(np.float32) / 255.0) * alpha
    rgb = rgba[:, :, :3].astype(np.float32)
    return frame * (1 - a) + rgb * a


def lift_at(pc, t):
    """the lift is driven by where the piece is relative to the frame centre:
    it starts as the piece enters the frame and is complete before the middle"""
    zc = Z0 + z_of(t)
    d = pc["y"] - zc                # 0 when the piece's top edge is dead centre
    k = smooth((d + 980) / 620)     # enters at d = -980, full at d = -360
    return pc["lift"] * k, pc["angle"] * k


# ---------------------------------------------------------------- main
def render_stills(times, outdir="/tmp"):
    sc = Scene()
    paths = []
    for t in times:
        f = sc.render(t)
        img = np.clip(f, 0, 255).astype(np.uint8)
        p = os.path.join(outdir, f"still_{t:05.2f}.png")
        cv2.imwrite(p, img)
        paths.append(p)
        print("·", p, f"{img.shape[1]}x{img.shape[0]}")
    return paths


def render_video(out_path, fps=60, subframes=3, shutter=0.60, crf=16, t_end=14.5, t0=0.0):
    """frames straight into ffmpeg; motion blur = `subframes` samples across a
    `shutter` fraction of a frame"""
    import subprocess
    ff = os.environ.get("FFMPEG", "ffmpeg")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", str(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                         stderr=subprocess.DEVNULL)
    sc = Scene()
    n = int(round(t_end * fps))
    i0 = int(round(t0 * fps))
    import time
    t_start = time.time()
    for i in range(i0, n):
        acc = np.zeros((H, W, 3), np.float32)
        for k in range(subframes):
            dt = ((k + 0.5) / subframes - 0.5) * shutter / fps
            acc += sc.render(i / fps + dt)
        acc /= subframes
        p.stdin.write(np.clip(acc, 0, 255).astype(np.uint8).tobytes())
        if i % 30 == 0 or i == n - 1:
            el = time.time() - t_start
            done = i - i0 + 1
            eta = el / max(1, done) * (n - i0 - done)
            print(f"{i}/{n}  {el:6.0f}s  eta {eta:5.0f}s", flush=True)
    p.stdin.close()
    p.wait()
    print("done", out_path, flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--still", default="")
    ap.add_argument("--out", default="/tmp")
    ap.add_argument("--video", default="")
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--subframes", type=int, default=3)
    ap.add_argument("--shutter", type=float, default=0.60)
    ap.add_argument("--crf", type=int, default=16)
    ap.add_argument("--t0", type=float, default=0.0)
    ap.add_argument("--t-end", type=float, default=14.5)
    a = ap.parse_args()
    if a.still:
        render_stills([float(v) for v in a.still.split(",")], a.out)
    if a.video:
        render_video(a.video, a.fps, a.subframes, a.shutter, a.crf, a.t_end, a.t0)
