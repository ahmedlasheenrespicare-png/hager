#!/usr/bin/env python3
"""Split the poster into «the man + the door» and «everything behind them».

The client wants the man and the door frame he leans on to slide in from the
left over the first three seconds, so they become a real layer: a matte of the
man + the door column, and a background where they are gone — the wall filled
row by row and the occluded parts of the printed digits (and their reflections
on the floor) put back from their own clean copies.

  python3 tools/p27/layers.py --build     # man.npz + bg.png + debug masks
"""
import argparse
import os

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ASSETS = os.path.join(ROOT, "scene", "assets", "p27-lessons")
PLATE = os.path.join(ASSETS, "plate30.png")
CREAM = np.array([244.0, 227.0, 194.0])

DOOR = (528, 582)                  # the door frame / wall corner he leans on
DIG_Y = (263, 784)
REF_SQUASH, REF_A0, REF_TAU, REF_LEN = 0.42, 0.22, 140.0, 200.0

# a loose hull around him, 4-8 px outside the silhouette; the cream key does
# the precise work, the hull only stops the wall from coming along
HULL = [(400, 318), (470, 310), (534, 320), (534, 1300), (524, 1390), (500, 1428),
        (450, 1450), (380, 1452), (322, 1430), (296, 1394), (284, 1340), (288, 1282),
        (280, 1222), (268, 1162), (258, 1092), (256, 1020), (258, 950), (266, 890),
        (282, 832), (300, 790), (288, 762), (270, 712), (266, 660), (270, 600),
        (284, 552), (312, 512), (345, 488), (372, 470), (388, 440), (392, 380)]


def cream_key(img):
    """the printed type: bright, warm, unsaturated — his skin is redder/darker"""
    R, G, B = img[..., 0], img[..., 1], img[..., 2]
    return (R > 210) & (G > 185) & (B > 175)


def man_mask(img):
    h, w = img.shape[:2]
    hull = np.zeros((h, w), np.uint8)
    cv2.fillPoly(hull, [np.array(HULL, np.int32)], 1)
    hull = cv2.dilate(hull, np.ones((13, 13), np.uint8))

    m = (hull > 0) & (~cream_key(img))
    m = m.astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))

    # fill any interior hole (his face, his hands) that the open cut through
    ff = m.copy()
    mask2 = np.zeros((h + 2, w + 2), np.uint8)
    for seed in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        if ff[seed[1], seed[0]] == 0:
            cv2.floodFill(ff, mask2, seed, 1)
    return (m | (ff == 0)).astype(np.uint8)


def digit_alpha(spr):
    """how much of each pixel is cream type (0 wall … 1 type)"""
    lum = spr.mean(2)
    return np.clip((lum - 45.0) / (240.0 - 45.0), 0, 1)


def build():
    img = cv2.cvtColor(cv2.imread(PLATE), cv2.COLOR_BGR2RGB).astype(np.float32)
    h, w = img.shape[:2]

    m = man_mask(img)
    m[:, DOOR[0]:DOOR[1]] = 1                       # the door column, full height
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.0)
    a = np.clip((a - 0.40) / 0.35, 0, 1)
    # his shadow on the floor has no hard edge: let it fade instead of cutting
    fade = np.clip((1470.0 - np.arange(h, dtype=np.float32)) / 90.0, 0, 1)
    a[:, :DOOR[0]] *= fade[:, None]

    ys, xs = np.where(a > 0.02)
    bx0, bx1, by0, by1 = int(xs.min()), int(xs.max() + 1), int(ys.min()), int(ys.max() + 1)
    print(f"layer bbox x {bx0}-{bx1}  y {by0}-{by1}  ({bx1-bx0}x{by1-by0})")

    np.savez_compressed(os.path.join(ASSETS, "man.npz"),
                        rgb=(img * a[..., None])[by0:by1, bx0:bx1].astype(np.float16),
                        a=a[by0:by1, bx0:bx1].astype(np.float16),
                        box=np.array((bx0, by0, bx1, by1)))

    bg = img.copy()
    y0, y1 = DIG_Y
    cream = cream_key(img)
    xs_all = np.arange(w)

    # 1a. inside the band of the digits the wall is flat: one tone per row,
    #     taken from the wall that is not hidden behind him or the printed type
    todo = m.astype(bool).copy()
    for y in range(y0, y1):
        row_t = todo[y]
        if not row_t.any():
            continue
        ok = (~row_t) & (~cream[y])
        if ok.sum() < 20:
            continue
        bg[y, row_t] = np.median(img[y, ok], 0)
        todo[y, row_t] = False

    # 1b. everything else — the floor, the strip behind the door — is bridged
    #     row by row from the clean pixels on either side of him
    for y in range(by0, by1):
        row_t = todo[y]
        if not row_t.any():
            continue
        ok = (~row_t) & (~cream[y])
        xk = np.where(ok)[0]
        if len(xk) < 2:
            continue
        xi = np.where(row_t)[0]
        for c in range(3):
            bg[y, xi, c] = np.interp(xi, xk, img[y, xk, c])

    # 1c. soften the seam where the rebuilt wall meets the untouched wall
    ring = (cv2.dilate(m, np.ones((9, 9), np.uint8)) -
            cv2.erode(m, np.ones((9, 9), np.uint8))).astype(np.float32)[..., None] * 0.8
    b6 = cv2.GaussianBlur(bg, (0, 0), 4)
    bg = bg * (1 - ring) + b6 * ring

    # 2. soften what the eye must not read as a shape, the wall is flat anyway
    soft = cv2.GaussianBlur(bg, (0, 0), 9)
    ramp = np.clip((np.arange(h, dtype=np.float32) - (y1 + 60)) / 90.0, 0, 1)[:, None]
    wt = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 7) * ramp
    wt = np.clip(wt * 1.5 - 0.2, 0, 1)[..., None]
    bg = bg * (1 - wt) + soft * wt

    # 3. the printed digits come back only where he covered them, each from a
    #    clean copy of the same glyph (the 0 is symmetric: its own mirror)
    def stamp(spr, X):
        hh, ww = spr.shape[:2]
        sub = bg[y0:y1, X:X + ww]
        type_ = (spr.mean(2) > 90).astype(np.uint8)
        type_ = cv2.dilate(type_, np.ones((3, 3), np.uint8)) > 0
        sel = (m[y0:y1, X:X + ww] > 0) & type_
        sub[sel] = spr[sel]
        bg[y0:y1, X:X + ww] = sub

    two = img[y0:y1, 18:181]
    zero = img[y0:y1, 211:371][:, ::-1]
    stamp(two, 18)
    stamp(zero, 211)
    stamp(two, 407)

    # 4. their خيال on the floor, drawn the way the film draws it
    af = a[..., None]
    for spr, x in ((two, 18), (zero, 211), (two, 407)):
        hh, ww = spr.shape[:2]
        ra = digit_alpha(spr[::-1])
        nh = max(1, int(round(hh * REF_SQUASH)))
        ra = cv2.GaussianBlur(cv2.resize(ra, (ww, nh), interpolation=cv2.INTER_AREA), (0, 0), 3.0)
        dy = hh * REF_SQUASH * np.arange(nh) / max(1, nh - 1)
        fall = REF_A0 * np.exp(-dy / REF_TAU) * np.clip((REF_LEN - dy) / 60.0, 0.0, 1.0)
        add = ra * fall[:, None]
        X, Y = x, y1 + 2
        x2, y2_ = min(w, X + ww), min(h, Y + nh)
        sub = add[:y2_ - Y, :x2 - X][..., None] * af[Y:y2_, X:x2]
        bg[Y:y2_, X:x2] = bg[Y:y2_, X:x2] * (1 - sub) + CREAM[None, None, :] * sub

    cv2.imwrite(os.path.join(ASSETS, "bg.png"), np.clip(bg, 0, 255).astype(np.uint8)[..., ::-1])
    cv2.imwrite("/tmp/layers_matte.png",
                np.clip(img * 0.30 + a[..., None] * 150.0, 0, 255).astype(np.uint8)[..., ::-1])
    cv2.imwrite("/tmp/layers_bg.png", np.clip(bg, 0, 255).astype(np.uint8)[..., ::-1])
    print("wrote man.npz, bg.png")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true")
    args = ap.parse_args()
    if args.build:
        build()
