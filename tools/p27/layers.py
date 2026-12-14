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
HULL = [(435, 338), (455, 331), (475, 333), (492, 342), (503, 360), (510, 385),
        (514, 415), (516, 445), (521, 472), (528, 500), (534, 540), (534, 1300),
        (524, 1390), (500, 1428), (450, 1450), (380, 1452), (322, 1430),
        (296, 1394), (284, 1340), (288, 1282), (280, 1222), (268, 1162),
        (258, 1092), (256, 1020), (258, 950), (266, 890), (282, 832), (300, 790),
        (288, 762), (270, 712), (266, 660), (270, 600), (284, 552), (312, 512),
        (345, 488), (372, 470), (388, 440), (398, 400), (410, 368), (422, 348)]


def cream_key(img, grow=2):
    """the printed type: bright, warm, unsaturated — his skin is redder/darker.
    Grown by a couple of px so the type's own soft edge never travels with him."""
    R, G, B = img[..., 0], img[..., 1], img[..., 2]
    m = ((R > 210) & (G > 185) & (B > 175)).astype(np.uint8)
    if grow:
        m = cv2.dilate(m, np.ones((2 * grow + 1, 2 * grow + 1), np.uint8))
    return m > 0


def man_mask(img):
    """his silhouette, found by GrabCut inside a generous hull and then cut
    again by the cream key so the printed type never travels with him"""
    h, w = img.shape[:2]
    hull = np.zeros((h, w), np.uint8)
    cv2.fillPoly(hull, [np.array(HULL, np.int32)], 1)
    hull = cv2.dilate(hull, np.ones((13, 13), np.uint8))
    cream = cream_key(img, grow=2)

    gc = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    gc[hull == 0] = cv2.GC_BGD
    gc[cream] = cv2.GC_BGD
    gc[(hull > 0) & (~cream)] = cv2.GC_PR_FGD
    for (yy, xx) in ((392, 452), (470, 470), (640, 400), (700, 350),
                     (980, 330), (1200, 360), (1345, 322), (860, 430)):
        cv2.circle(gc, (xx, yy), 7, cv2.GC_FGD, -1)
    # his head and hair are the one place where his colour and the wall's are
    # the same: give the segmenter the shape so the tuft is never lost
    head = np.zeros((h, w), np.uint8)
    cv2.ellipse(head, (461, 424), (50, 50), 0, 0, 360, 1, -1)
    gc[(head > 0) & (~cream)] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR),
                gc, None, bgd, fgd, 5, cv2.GC_INIT_WITH_MASK)
    m = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 1, 0).astype(np.uint8)
    m[hull == 0] = 0
    m[cream] = 0

    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # interior holes (a gap between arm and body, his face inside the hair)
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
    m = cv2.medianBlur(m, 3)                        # no single-pixel steps on hair
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3)
    a = np.clip((a - 0.40) / 0.35, 0, 1)
    # his shadow on the floor has no hard edge: let it fade instead of cutting
    fade = np.clip((1470.0 - np.arange(h, dtype=np.float32)) / 90.0, 0, 1)
    a[:, :DOOR[0]] *= fade[:, None]

    # the outermost pixels of the cut are a mix of him and whatever stood behind
    # him, so their colour must come from *inside* him — otherwise every edge
    # carries a pale rim of the wall or the type. Bleed his colour outwards.
    raw = img.copy()
    solid = a > 0.90
    _, lab = cv2.distanceTransformWithLabels((~solid).astype(np.uint8), cv2.DIST_L2, 5,
                                             labelType=cv2.DIST_LABEL_PIXEL)
    lab = lab.astype(np.int32)
    lut = np.zeros((int(lab.max()) + 1, 3), np.float32)
    lut[lab[solid]] = raw[solid]
    img = lut[lab]
    img[1380:, :DOOR[0]] = raw[1380:, :DOOR[0]]     # his shadow keeps its own grey

    ys, xs = np.where(a > 0.02)
    bx0, bx1, by0, by1 = int(xs.min()), int(xs.max() + 1), int(ys.min()), int(ys.max() + 1)
    print(f"layer bbox x {bx0}-{bx1}  y {by0}-{by1}  ({bx1-bx0}x{by1-by0})")

    np.savez_compressed(os.path.join(ASSETS, "man.npz"),
                        rgb=(img * a[..., None])[by0:by1, bx0:bx1].astype(np.float16),
                        a=a[by0:by1, bx0:bx1].astype(np.float16),
                        box=np.array((bx0, by0, bx1, by1)))

    bg = raw.copy()
    mimg = img          # the bleached layer, for the debug matte
    img = raw           # the photograph itself, for everything rebuilt in the plate
    y0, y1 = DIG_Y
    cream = cream_key(img, grow=2)
    xs_all = np.arange(w)

    band = np.arange(max(by0, y0), min(by1, y1))

    # 1a. band of the digits: the wall is rebuilt row by row from the wall that is
    #     visible, smoothed along the row so it never steps against the photo
    for y in band:
        row_t = m[y] > 0
        if not row_t.any():
            continue
        xk = np.where((~row_t) & (~cream[y]))[0]
        if len(xk) < 8:
            continue
        prof = np.stack([np.interp(xs_all, xk, img[y, xk, c]) for c in range(3)], 1).astype(np.float32)
        prof = cv2.blur(prof.reshape(1, w, 3), (41, 1)).reshape(w, 3)
        bg[y, row_t] = prof[row_t]

    # 1b. ... then each column of the band is bridged vertically too, because the
    #     gaps between the glyphs run up and down, not across; averaging the two
    #     keeps the local tone and kills the stepped edges
    for x in range(bx0, bx1):
        col = m[band, x] > 0
        if not col.any():
            continue
        yk = band[(~col) & (~cream[band, x])]
        if len(yk) < 4:
            continue
        yi = band[col]
        for c in range(3):
            bg[yi, x, c] = 0.5 * bg[yi, x, c] + 0.5 * np.interp(yi, yk, img[yk, x, c])

    # 1c. below the type the floor moves in a vertical gradient, so a vertical
    #     fill keeps the local tone and a horizontal one keeps the far tone; the
    #     two cross-fade so no column ever gets a hard edge
    vfill = bg.copy()
    for x in range(bx0, bx1):
        col = m[y1:, x] > 0
        if not col.any():
            continue
        ys_all = np.arange(y1, h)
        yk = ys_all[~col]
        if len(yk) < 2:
            continue
        yi = ys_all[col]
        for c in range(3):
            vfill[yi, x, c] = np.interp(yi, yk, img[yk, x, c])
    hfill = bg.copy()
    for y in range(max(by0, y1), by1):
        row_t = m[y] > 0
        if not row_t.any():
            continue
        xk = np.where(~row_t)[0]
        if len(xk) < 2:
            continue
        xi = np.where(row_t)[0]
        for c in range(3):
            hfill[y, xi, c] = np.interp(xi, xk, img[y, xk, c])
    wmix = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 55.0)
    wmix = np.clip(wmix * 2.4, 0.0, 1.0)[..., None]
    lo = np.zeros_like(wmix)
    lo[y1:] = 1.0
    wmix = wmix * lo
    bg = hfill * (1 - wmix) + vfill * wmix

    # 3. the printed digits: the third 2 is the first 2 (same glyph, same rows),
    #    the 0's right stroke is its own left stroke mirrored about its centre,
    #    and what he hid inside the 0's counter is wall
    two = img[y0:y1, 18:181]
    bg[y0:y1, 407:570] = two[:, :163]
    stroke = img[y0:y1, 211:251][:, ::-1]
    st = stroke.mean(2) > 90
    dst = bg[y0:y1, 331:371]
    dst[st] = stroke[st]
    sub = m[y0:y1, 251:331] > 0
    if (~sub).any():
        bg[y0:y1, 251:331][sub] = np.median(img[y0:y1, 251:331][~sub], 0)

    # 4. their خيال on the floor, drawn the way the film draws it
    af = a[..., None]
    zero = img[y0:y1, 211:371]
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
                np.clip(mimg * 0.30 + a[..., None] * 150.0, 0, 255).astype(np.uint8)[..., ::-1])
    cv2.imwrite("/tmp/layers_bg.png", np.clip(bg, 0, 255).astype(np.uint8)[..., ::-1])
    print("wrote man.npz, bg.png")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true")
    args = ap.parse_args()
    if args.build:
        build()
