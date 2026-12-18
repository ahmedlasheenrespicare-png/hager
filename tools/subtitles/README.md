# Arabic-subtitle burner (kashida / mural lettering)

Burns an `.srt` onto a video by rendering **its own** PNG per cue, so Arabic is shaped,
ordered and styled exactly as intended (no reliance on the media player's renderer).

```bash
python3 srtburn.py input.mp4 subtitles.srt output.mp4
```

Requirements: `pillow numpy opencv-python-headless scipy arabic-reshaper python-bidi imageio-ffmpeg`

* `letters.py` — Arabic → thick-kashida stencil mask (tatweel stretching, square Kufi dots,
  heavy horizontal bands with slim vertical stems).
* `srtburn.py` — SRT parsing, word-level RTL layout + wrapping, paint/brush texture,
  soft shadow, and an ffmpeg overlay graph with `enable='between(t,a,b)'` per cue.
  Audio is copied untouched (`-map 0:a? -c:a copy`).
* `fonts/NotoKufi-700.ttf` — Noto Kufi Arabic, weight 700 (SIL Open Font License 1.1).

Tuning knobs in `srtburn.py`: `size_ratio` (text size vs frame height), and in
`word_mask()`: `band` (thickness of the kashida bands), `hz` (how long a horizontal run
must be before it is treated as a kashida), `fat` (overall stroke weight), `stretch`
(number of tatweel characters per join).
