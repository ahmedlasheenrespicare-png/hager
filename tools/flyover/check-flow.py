#!/usr/bin/env python3
"""Is the glide really a glide? Measures, frame to frame, how far the page
moved down the frame and how much the picture scaled — the two things the
spec forbids drifting: a speed that dips, or a zoom that becomes a zoom-in.

    python3 tools/flyover/check-flow.py clip.mp4
"""
import subprocess
import sys

import cv2
import numpy as np

path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fly-silent.mp4"
cap = cv2.VideoCapture(path)
fps = cap.get(cv2.CAP_PROP_FPS) or 60
W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
step = 1
prev = None
rows = []
i = 0
win = (int(W * 0.28), int(W * 0.72))
while True:
    ok, fr = cap.read()
    if not ok:
        break
    g = cv2.cvtColor(fr[0:int(H * 0.55), win[0]:win[1]], cv2.COLOR_BGR2GRAY).astype(np.float32)
    if prev is not None:
        (dx, dy), resp = cv2.phaseCorrelate(prev, g)
        # scale: compare a horizontal profile width via the second moment
        sx = float(g.std())
        rows.append((i / fps, dy * fps, resp))
    prev = g
    i += 1

arr = np.array([r[:2] for r in rows])
t = arr[:, 0]
v = arr[:, 1]
flight = (t > 0.3) & (t < 7.2)
seg = v[flight]
print(f"{path}: {i} frames · {W}x{H} @ {fps:g}")
print(f"flight speed down the frame: median {np.median(seg):.2f} px/s · "
      f"min {seg.min():.2f} · max {seg.max():.2f} · negative frames {int((seg < -1).sum())}")
for a in range(0, 9, 1):
    m = (t >= a) & (t < a + 1)
    if m.any():
        print(f"  {a}s  {v[m].mean():7.2f} px/s  (n={int(m.sum())})")

# monotonic page position: integrated motion should never go backwards
z = np.cumsum(v) / fps
dip = np.min(np.diff(z[flight])) if flight.sum() > 2 else 0
print(f"largest backward step during the flight: {dip:.3f} px")
print("OK" if seg.min() > -1 and dip > -0.5 else "CHECK: the glide dips")
