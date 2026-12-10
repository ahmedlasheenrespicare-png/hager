#!/usr/bin/env bash
# ============================================================
# The Arabic cut, take two — same words / same recording, but on the
# standing shot (scene/assets/wall3-clean.jpg) with the older mural
# painted out. The man comes back over the type through wall3-person.png.
#
#   npm run render:wall3
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

BEATS="3.19,3.91,4.62,5.34,6.05,6.77,7.48,8.20,8.92,9.63,10.35,11.06,11.78,12.49,13.21,13.93,14.64,15.36,16.07,16.79,17.51,18.22,18.94,19.65,20.37,21.09,21.81,22.52,23.23,23.95,24.67,25.39,26.10,26.81,27.53,28.24,28.96,29.68,30.39,31.11,31.83,32.54,33.26,33.97,34.69,35.40,36.12,36.84,37.55,38.27,38.99,39.70,40.42,41.13,41.85,42.56,45.54"

WALL_AUTOFIT=1 WALL_FIT_W=0.30 WALL_FIT_LINES=4 WALL_FIT_MIN=46 WALL_ANCHOR_Y=0.26 \
WALL_FX=none WALL_WORDS=1 WALL_SWEEP=1 WALL_HOLD=1.4 WALL_END=loop \
WALL_BASE_ZOOM=1.08 WALL_PUSH_TO=1.14 WALL_PULL="41.0,42.9" WALL_PAN=22 \
WALL_PLASTER=0.34 WALL_GHOST=0.44 WALL_WET=1 \
WALL_BEATS="$BEATS" \
node tools/render-wall.mjs \
  --photo  scene/assets/wall3-clean.jpg \
  --mask   scene/assets/wall3-person.png \
  --srt    scene/assets/wall2.srt \
  --audio  scene/assets/wall2-audio-final.m4a \
  --words  scene/assets/wall2-words.json --shift 1.5 \
  --no-projection --start 0 --end 43.24 --fadeout 0.12 \
  --poster-at 20.62 \
  --out    scene/assets/wall3-quote.mp4 \
  --poster scene/assets/wall3-poster.jpg
