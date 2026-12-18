"""Put a colourised frame on the grade of a reference photo.

    python3 tools/colour/grade_photo.py --src bw.png --colour raw.png \
        --ref reference.png --out out.png

Two steps, both done in CIE-Lab:

1. transfer - the generated layer only supplies the *chroma*; the luminance (and
   therefore the grain, the crop and the resolution) stays the black-and-white
   source's own.
2. match - skin and background chroma are moved onto the reference's statistics,
   and the face brightness is pulled 40% of the way to the reference's face, so a
   whole set of frames reads as one shoot.
"""
import argparse
import os
import sys

import cv2
import numpy as np

REF_SKIN_L = 0.40      # how much of the face brightness is taken from the reference
SKIN_GAIN = 1.06       # a nudge of extra chroma on the skin
STD_CLAMP = (0.7, 1.4)


def skin_mask(bgr):
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    cr, cb = ycc[:, :, 1].astype(np.int16), ycc[:, :, 2].astype(np.int16)
    lum = ycc[:, :, 0]
    m = ((cr > 132) & (cr < 178) & (cb > 74) & (cb < 130)).astype(np.float32)
    m *= np.clip((lum - 25) / 45.0, 0, 1)          # drop the deep blacks (glasses, hair)
    m *= np.clip((lum - 55) / 45.0, 0, 1)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    m = cv2.erode(m, np.ones((11, 11), np.uint8))
    m = cv2.GaussianBlur(m, (0, 0), 6)
    return np.clip(m, 0, 1)


def stats(lab, m, ch):
    v = lab[:, :, ch][m > 0.5]
    if v.size == 0:
        return 128.0, 1.0
    return float(v.mean()), float(max(v.std(), 1e-3))


def transfer(bw, colour):
    h, w = bw.shape[:2]
    c = cv2.resize(colour, (w, h), interpolation=cv2.INTER_LANCZOS4)
    lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = cv2.cvtColor(bw, cv2.COLOR_BGR2LAB).astype(np.float32)[:, :, 0]
    a = cv2.GaussianBlur(lab[:, :, 1], (0, 0), 1.0)
    b = cv2.GaussianBlur(lab[:, :, 2], (0, 0), 1.0)
    return cv2.cvtColor(np.dstack([L, a, b]).astype(np.uint8), cv2.COLOR_LAB2BGR)


def match(bgr, ref):
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab_r = cv2.cvtColor(ref, cv2.COLOR_BGR2LAB).astype(np.float32)
    m = skin_mask(bgr)
    mr = skin_mask(ref)

    lr, _ = stats(lab_r, mr, 0)
    lt, _ = stats(lab, m, 0)
    lab[:, :, 0] = np.clip(lab[:, :, 0] * (1 - REF_SKIN_L * m) +
                           REF_SKIN_L * m * (lab[:, :, 0] - lt + lr), 0, 255)

    bg_t, bg_r = m < 0.2, mr < 0.2
    for ch in (1, 2):
        rm, rs = stats(lab_r, mr, ch)
        tm, ts = stats(lab, m, ch)
        bm, bs = stats(lab, bg_t.astype(np.float32), ch)
        gm, gs = stats(lab_r, bg_r.astype(np.float32), ch)
        skin = (lab[:, :, ch] - tm) * np.clip(rs / ts, *STD_CLAMP) * SKIN_GAIN + rm
        back = (lab[:, :, ch] - bm) * np.clip(gs / bs, *STD_CLAMP) + gm
        lab[:, :, ch] = skin * m + back * (1 - m)
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='the black-and-white frame')
    ap.add_argument('--colour', required=True, help='the colourised layer')
    ap.add_argument('--ref', required=True, help='reference grade')
    ap.add_argument('--out', required=True)
    ap.add_argument('--no-match', action='store_true')
    a = ap.parse_args()
    bw = cv2.imread(a.src)
    colour = cv2.imread(a.colour)
    if bw is None or colour is None:
        sys.exit('cannot read one of the inputs')
    out = transfer(bw, colour)
    if not a.no_match:
        out = match(out, cv2.imread(a.ref))
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    cv2.imwrite(a.out, out)
    print('wrote', a.out, out.shape[1], 'x', out.shape[0])


if __name__ == '__main__':
    main()
