# Reel renderer

Builds the vertical (1080×1920, 25 fps) cinematic photo reel from the two
portrait stills, in the style of the reference TikTok edit: slow push-in,
flash crossfade, warm filmic grade, grain, beat-synced Arabic captions and a
synthesised 84 BPM bed.

```bash
pip install -r requirements-render.txt

python3 -m tools.make_audio          # -> build/bed.wav
python3 -m tools.render all         # -> build/frames/f_00000.png ...
python3 -m tools.render preview 1.5,9.4,14.0   # quick stills to build/
```

Encode:

```bash
FF=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
$FF -framerate 25 -i build/frames/f_%05d.png -i build/bed.wav \
    -c:v libx264 -preset slow -crf 26 -tune grain -pix_fmt yuv420p \
    -profile:v high -c:a aac -b:a 192k -shortest -movflags +faststart \
    output/reel-tuxedo-vertical.mp4
```

## Notes

- `tools/text.py` shapes Arabic with HarfBuzz (`uharfbuzz`) and rasterises the
  glyph outlines directly — the system has no RAQM, so PIL cannot join Arabic
  letters on its own.
- Captions, chord hits and the drum drop-out all sit on the same 84 BPM grid,
  so `CAPTIONS` in `render.py` and `BPM` in `make_audio.py` must stay in sync.
- The music is fully synthesised here (no third-party samples), so the export is
  safe to post anywhere.
