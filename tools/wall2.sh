#!/usr/bin/env bash
# Arabic spoken-word cut on the red wall (no projection overlay).
# The cues come from scene/assets/wall2.srt, the voice from wall2-audio.m4a.
set -euo pipefail
cd "$(dirname "$0")/.."

BEATS="1.69,2.41,3.12,3.84,4.55,5.27,5.98,6.7,7.42,8.13,8.85,9.56,10.28,10.99,11.71,12.43,13.14,13.86,14.57,15.29,16.01,16.72,17.44,18.15,18.87,19.59,20.31,21.02,21.73,22.45,23.17,23.89,24.6,25.31,26.03,26.74,27.46,28.18,28.89,29.61,30.33,31.04,31.76,32.47,33.19,33.9,34.62,35.34,36.05,36.77,37.49,38.2,38.92,39.63,40.35,41.06,44.04"

WALL_AUTOFIT=1 WALL_FIT_W=0.38 WALL_FIT_LINES=4 WALL_FIT_MIN=60 WALL_ANCHOR_Y=0.30 \
WALL_WORDS=1 WALL_SWEEP=1 WALL_HOLD=1.4 WALL_FX=none WALL_BEATS="$BEATS" \
node tools/render-wall.mjs \
  --srt scene/assets/wall2.srt \
  --audio scene/assets/wall2-audio.m4a \
  --no-projection --end 43.4 \
  --out scene/assets/wall2-quote.mp4 \
  --poster scene/assets/wall2-poster.jpg "$@"
