"""Replace the big background '7' with a '6' on the 2027 tuxedo poster (v2)."""
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC, OUT, FONT = sys.argv[1], sys.argv[2], sys.argv[3]

img = cv2.imread(SRC)
H, W = img.shape[:2]
g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
cream = (g > 150).astype(np.uint8)

# ---------- ink box of the existing "7"
rx0, rx1, ry0, ry1 = int(W * 0.755), W, int(H * 0.14), int(H * 0.52)
sub = cream[ry0:ry1, rx0:rx1]
ys, xs = np.where(sub > 0)
bx0, bx1 = rx0 + xs.min(), rx0 + xs.max()
by0, by1 = ry0 + ys.min(), ry0 + ys.max()
tw, th = bx1 - bx0 + 1, by1 - by0 + 1
print('7 box', bx0, bx1, by0, by1, 'size', tw, th)

# ---------- reference tone: the "2" left of the "7" (glyph pixels only)
ref_x0, ref_x1 = int(W * 0.275), int(W * 0.475)
ref = cream[by0:by1 + 1, ref_x0:ref_x1]
tone = []
for i in range(12):
    a, b = i * th // 12, (i + 1) * th // 12
    band = img[by0 + a:by0 + b, ref_x0:ref_x1]
    m = ref[a:b] > 0
    tone.append(np.median(band[m], axis=0) if m.sum() > 50 else np.array([200., 228., 245.]))
tone = np.array(tone)
print('tone top/bottom', tone[0], tone[-1])

# ---------- rebuild the wall behind the "7"
mask = np.zeros((H, W), np.uint8)
mask[ry0:ry1, rx0:rx1] = cream[ry0:ry1, rx0:rx1] * 255
mask = cv2.dilate(mask, np.ones((15, 15), np.uint8), iterations=2)
clean = cv2.inpaint(img, mask, 45, cv2.INPAINT_NS)

# pull the patched pixels toward the wall tone on the left, then soften
for y in range(ry0, ry1):
    if (mask[y] > 0).sum() < 30:
        continue
    base = np.median(img[y, rx0 - 100:rx0 - 30].reshape(-1, 3), axis=0)
    row = clean[y]
    row[mask[y] > 0] = row[mask[y] > 0] * 0.55 + base * 0.45
reg = clean[ry0:ry1, rx0:rx1]
clean[ry0:ry1, rx0:rx1] = (cv2.GaussianBlur(reg, (0, 0), 3.0) * 0.35 + reg * 0.65).astype(np.uint8)

# ---------- draw the "6" into the old "7" box
f = ImageFont.truetype(FONT, 620)
canvas = Image.new('L', (1000, 1000), 0)
ImageDraw.Draw(canvas).text((80, 80), '6', font=f, fill=255)
a = np.array(canvas)
ys, xs = np.where(a > 128)
glyph = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
glyph = cv2.resize(glyph, (tw, th), interpolation=cv2.INTER_AREA)
alpha = glyph.astype(np.float32) / 255.0
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)[:, :, None]

idx = np.clip((np.arange(th) * 12) // th, 0, 11)
paint = tone[idx][:, None, :]                     # per-row cream tone
roi = clean[by0:by1 + 1, bx0:bx1 + 1].astype(np.float32)
out_roi = roi * (1 - alpha) + paint * alpha
out = clean.copy()
out[by0:by1 + 1, bx0:bx1 + 1] = np.clip(out_roi, 0, 255).astype(np.uint8)

# ---------- match film grain
noise = np.random.normal(0, 1.6, (th, tw, 3))
sub2 = out[by0:by1 + 1, bx0:bx1 + 1].astype(np.float32) + noise * alpha
out[by0:by1 + 1, bx0:bx1 + 1] = np.clip(sub2, 0, 255).astype(np.uint8)

cv2.imwrite(OUT, out)
print('wrote', OUT)
