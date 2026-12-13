#!/usr/bin/env python3
"""Transplant a real face onto a generated base portrait.

Detects the face box in the base image (Haar, frontal), maps the source photo's
face onto it (scale + translation from the face box, then a slight rotation so
the eye line matches), colour-matches in LAB and blends with a feathered ellipse.

Usage:
    python3 tools/face/transplant.py BASE SRC OUT [--rot DEG] [--debug DEBUG_PNG]
"""
import argparse
import os

import cv2
import numpy as np

CASC = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'


def detect_face(img, min_w=40):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    fc = cv2.CascadeClassifier(CASC)
    best = None
    for s in (1.0, 1.5, 2.0):
        gg = cv2.resize(g, None, fx=s, fy=s)
        for mn in (4, 5):
            for (x, y, w, h) in fc.detectMultiScale(gg, 1.05, mn, minSize=(int(min_w * s), int(min_w * s))):
                b = (int(x / s), int(y / s), int(w / s), int(h / s))
                if best is None or b[2] * b[3] > best[2] * best[3]:
                    best = b
    return best


def transplant(base, src, eye_src=(714.5, 814.5), src_face_w=504.0, rot=0.0, feather=9):
    face = detect_face(base)
    if face is None:
        raise SystemExit('no face found in base')
    x, y, w, h = face
    scale = w / src_face_w
    # eye midpoint ratio inside the source face box (measured from the reference photo)
    anchor = np.array([x + 0.457 * w, y + 0.398 * h])
    s_anchor = np.array(eye_src, np.float64)
    R = cv2.getRotationMatrix2D((float(s_anchor[0]), float(s_anchor[1])), rot, 1.0)
    A = np.array([[scale, 0, anchor[0] - scale * s_anchor[0]],
                  [0, scale, anchor[1] - scale * s_anchor[1]]], np.float32)
    A3 = np.vstack([A, [0, 0, 1]]).astype(np.float32)
    R3 = np.vstack([R, [0, 0, 1]]).astype(np.float32)
    A = (R3 @ A3)[:2]
    H, W = base.shape[:2]
    ws = cv2.warpAffine(src, A, (W, H), flags=cv2.INTER_LANCZOS4)
    cx, cy = int(x + 0.5 * w), int(y + 0.56 * h)
    mask = np.zeros((H, W), np.uint8)
    cv2.ellipse(mask, (cx, cy), (int(0.45 * w), int(0.44 * h)), 0, 0, 360, 255, -1)
    core = cv2.erode(mask, np.ones((9, 9), np.uint8))
    alpha = cv2.GaussianBlur(mask, (0, 0), feather).astype(np.float32) / 255.0
    basef = base.astype(np.float32)
    wsf = ws.astype(np.float32)
    m = core > 0
    la = cv2.cvtColor(np.clip(wsf, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    tb = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32)
    for ch in range(3):
        mu_s, sd_s = la[:, :, ch][m].mean(), la[:, :, ch][m].std() + 1e-3
        mu_t, sd_t = tb[:, :, ch][m].mean(), tb[:, :, ch][m].std() + 1e-3
        la[:, :, ch] = np.clip((la[:, :, ch] - mu_s) * (0.55 + 0.45 * sd_t / sd_s) + mu_t, 0, 255)
    match = cv2.cvtColor(np.clip(la, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    lf_s = cv2.GaussianBlur(match, (0, 0), 16)
    lf_t = cv2.GaussianBlur(basef, (0, 0), 16)
    match = match * np.clip(lf_t / (lf_s + 1e-3), 0.75, 1.4)
    out = match * alpha[:, :, None] + basef * (1 - alpha[:, :, None])
    blur = cv2.GaussianBlur(np.clip(out, 0, 255).astype(np.uint8), (0, 0), 1.2).astype(np.float32)
    out = np.clip((out + (out - blur) * 0.45) * alpha[:, :, None] + out * (1 - alpha[:, :, None]), 0, 255)
    rng = np.random.default_rng(5)
    out = np.clip(out + rng.normal(0, 1.2, (H, W, 1)), 0, 255).astype(np.uint8)
    return out, (x, y, w, h)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base')
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--rot', type=float, default=0.0)
    ap.add_argument('--feather', type=float, default=9.0)
    ap.add_argument('--debug', default=None)
    args = ap.parse_args()
    base = cv2.imread(args.base)
    src = cv2.imread(args.src)
    if base is None or src is None:
        raise SystemExit('could not read inputs')
    out, face = transplant(base, src, rot=args.rot, feather=args.feather)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)
    cv2.imwrite(args.out, out)
    print(f'{args.out}  face={face}')
    if args.debug:
        x, y, w, h = face
        d = out.copy()
        cv2.rectangle(d, (x, y), (x + w, y + h), (0, 255, 0), 1)
        cv2.imwrite(args.debug, d)


if __name__ == '__main__':
    main()
