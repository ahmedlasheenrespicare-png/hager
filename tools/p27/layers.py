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
CLEAN = os.path.join(ASSETS, "clean-2026.webp")   # the client's clean 2026, no man
CREAM = np.array([244.0, 227.0, 194.0])

DOOR = (528, 582)                  # the door frame / wall corner he leans on
DIG_Y = (263, 784)
REF_SQUASH, REF_A0, REF_TAU, REF_LEN = 0.42, 0.22, 140.0, 200.0

# a loose hull around him, 4-8 px outside the silhouette; the cream key does
# the precise work, the hull only stops the wall from coming along
HULL = [(435, 338), (455, 331), (475, 333), (492, 342), (503, 360), (510, 385),
        (514, 415), (516, 445), (521, 472), (528, 500), (534, 540), (534, 1300),
        (524, 1390), (500, 1428), (450, 1450), (380, 1452), (322, 1430),
        (300, 1414), (262, 1386), (243, 1348), (240, 1300), (252, 1248),
        (272, 1196), (268, 1162),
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


def clean_bg(plate):
    """the client's clean 2026, registered onto the plate's own frame: the type is
    matched on the first 2 and everything else follows from that single shift.
    Where the clean file is a hair narrower than the plate the edge is repeated."""
    if not os.path.exists(CLEAN):
        return None
    src = cv2.imread(CLEAN)
    tpl_g = cv2.cvtColor(plate.astype(np.uint8), cv2.COLOR_RGB2GRAY)[250:800, 6:205].astype(np.float32)
    best = (-9.0, None)
    g = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY).astype(np.float32)
    h, w = plate.shape[:2]
    for s in np.arange(0.70, 0.78, 0.00125):
        cc = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if cc.shape[0] < tpl_g.shape[0] or cc.shape[1] < tpl_g.shape[1]:
            continue
        score = cv2.minMaxLoc(cv2.matchTemplate(cc, tpl_g, cv2.TM_CCOEFF_NORMED))[1]
        if score > best[0]:
            best = (score, s)
    score, s = best
    if s is None:
        return None
    cr = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA).astype(np.float32)
    _, _, _, loc = cv2.minMaxLoc(cv2.matchTemplate(cr, tpl_g, cv2.TM_CCOEFF_NORMED))
    M = np.array([[1, 0, 6 - loc[0]], [0, 1, 250 - loc[1]]], np.float32)
    rgb = cv2.cvtColor(src, cv2.COLOR_BGR2RGB)
    rgb = cv2.resize(rgb, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    out = cv2.warpAffine(rgb, M, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                         borderMode=cv2.BORDER_REPLICATE)
    # the last digit belongs to the year element (it is what turns into the 7), so
    # the plate carries the same 6 the film draws, on the same wall, in the same
    # place — anything else peeks out from under the 7
    yr = np.load(os.path.join(ASSETS, "year.npz"))
    six_a = yr["six"].astype(np.float32)
    sx, sy, sw, sh = [int(v) for v in yr["slot"]]
    # the digit *and* its خيال on the floor: both are the film's to draw, so the
    # plate keeps only the wall behind the digit and plain floor under it
    ex0, ex1, ey0 = sx - 10, sx + sw + 10, sy - 6
    ey1 = min(h, sy + sh + int(REF_LEN) + 30)
    for y in range(ey0, min(ey1, sy + sh)):          # behind the digit: wall
        k = np.linspace(0, 1, ex1 - ex0 + 1).reshape(-1, 1)
        out[y, ex0:ex1 + 1] = out[y, ex0 - 1][None, :] * (1 - k) + out[y, ex1 + 1][None, :] * k
    ramp = np.minimum(np.arange(ex1 - ex0 + 1), np.arange(ex1 - ex0, -1, -1)) / 40.0
    ramp = np.clip(ramp, 0, 1) ** 0.8
    for y in range(min(ey1, sy + sh), ey1):          # its خيال: plain floor, locally toned
        tone = out[y, min(w - 2, ex1 + 2)]
        out[y, ex0:ex1 + 1] = (out[y, ex0:ex1 + 1] * (1 - ramp[:, None])
                               + tone[None, :] * ramp[:, None])
    # soften the patch into the floor around it: the floor is a smooth wash, so a
    # blurred copy of the neighbourhood is the honest answer and leaves no edge
    py0, py1 = min(ey1, sy + sh) - 26, min(h, ey1 + 40)
    px0, px1 = max(0, ex0 - 36), min(w, ex1 + 37)
    patch = out[py0:py1, px0:px1].copy()
    msk = np.zeros(patch.shape[:2], np.float32)
    msk[:, ex0 - px0:ex1 - px0 + 1] = 1.0
    msk = cv2.GaussianBlur(msk, (0, 0), 9.0)
    soft = cv2.GaussianBlur(patch, (0, 0), 13.0)
    out[py0:py1, px0:px1] = patch * (1 - msk[..., None]) + soft * msk[..., None]
    print(f"clean 2026 · scale {s:.4f} · shift {6-loc[0]:+.0f},{250-loc[1]:+.0f} · match {score:.3f}")
    return out.astype(np.float32)

def build():
    img = cv2.cvtColor(cv2.imread(PLATE), cv2.COLOR_BGR2RGB).astype(np.float32)
    h, w = img.shape[:2]

    m = man_mask(img)
    m[:, DOOR[0]:DOOR[1]] = 1                       # the door column, full height
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    m = cv2.medianBlur(m, 3)                        # no single-pixel steps on hair
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3)
    a = np.clip((a - 0.40) / 0.35, 0, 1)
    # his shadow on the floor is part of him: it travels in the layer as a soft
    # pool under his feet, and the plate behind must not keep a copy of it
    sh = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 24.0)
    sh = np.clip((sh - 0.30) * 1.6, 0, 1)
    sh[:1300] = 0.0
    a_sh = np.clip(sh * 0.75, 0, 1)
    a = np.maximum(a, a_sh)
    m_all = np.maximum(m, (a_sh > 0.06).astype(np.uint8))
    # the door's own خيال on the floor goes with the door
    m_all[DIG_Y[1]:1120, DOOR[0]:DOOR[1]] = 1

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

    bg = clean_bg(raw)
    if bg is None:               # no clean file: keep the photograph as it is
        bg = raw.copy()
    cv2.imwrite(os.path.join(ASSETS, "clean-2026-plate.png"),
                np.clip(bg, 0, 255).astype(np.uint8)[..., ::-1])
    m = m_all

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
