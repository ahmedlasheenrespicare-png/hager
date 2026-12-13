"""Erase the baked '7' from the NY2027 photo and rebuild a clean backdrop slot."""
import cv2
import numpy as np

im = cv2.imread('output/ny2027-base.png')
H, W = im.shape[:2]
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)

x0, x1 = int(W * 0.752), W
y0, y1 = int(H * 0.040), int(H * 0.398)

cream = ((g > 150).astype(np.uint8) * 255)

mask = np.zeros((H, W), np.uint8)
mask[y0:y1, x0:x1] = cream[y0:y1, x0:x1]
mask = cv2.dilate(mask, np.ones((9, 9), np.uint8), iterations=2)
mask[:y0, :] = 0
mask[y1:, :] = 0
mask[:, :x0] = 0

# per-row background colour = median of the non-cream pixels across the slot
clean = im.copy()
for y in range(y0, y1):
    row_mask = cream[y, x0:x1] == 0
    px = im[y, x0:x1][row_mask]
    if len(px) < 20:
        px = im[y, int(W * 0.60):int(W * 0.66)]
    clean[y, x0:x1] = np.median(px, axis=0)

# smooth the patch vertically so the per-row medians don't band
patch = clean[y0:y1, x0:x1].astype(np.float32)
kernel = np.ones((31, 1)) / 31.0
for c in range(3):
    patch[:, :, c] = cv2.filter2D(patch[:, :, c], -1, kernel)
alpha = mask[y0:y1, x0:x1].astype(np.float32) / 255.0
alpha = cv2.GaussianBlur(alpha, (21, 21), 0)[:, :, None]
clean[y0:y1, x0:x1] = (im[y0:y1, x0:x1] * (1 - alpha) + patch * alpha).astype(np.uint8)

cv2.imwrite('output/ny2027-clean.png', clean)
print('wrote output/ny2027-clean.png')
