/* browser glue for scene/wall.html — photo + song + SRT captions */

import { W, H, FPS, drawFrame, parseSrt, buildLayouts, makePerson, browserFonts, cueAt } from "./wall-scene.js";

const $ = (id) => document.getElementById(id);
const canvas = $("stage");
const ctx = canvas.getContext("2d");
const song = $("song");
const seek = $("seek");
const playBtn = $("play");
const cur = $("cur");

// the wall with the song's own video projected on it (baked by the renderer)
const proj = document.createElement("video");
proj.src = "./assets/wall-projection.mp4";
proj.muted = true;
proj.playsInline = true;
proj.loop = true;
proj.preload = "auto";
let cleanPhoto = null;

const A = {
  photo: null,
  cues: [],
  layouts: [],
  fonts: browserFonts(),
  dur: 62,
  showGrain: false,
};

const fmt = (s) => {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, "0")}`;
};

async function boot() {
  try {
    const img = new Image();
    img.src = "./assets/wall-clean.jpg";
    await img.decode();
    cleanPhoto = img;
    A.photo = img;
  } catch {}

  try {
    const res = await fetch("./assets/wall.srt");
    A.cues = parseSrt(await res.text());
  } catch {}

  try {
    await Promise.all([document.fonts.load("700 104px WallKufi", "Welcome")]);
    await document.fonts.ready;
  } catch {}

  // the man + floor mask: the words are kept off it
  let mask = null;
  try {
    const m = new Image();
    m.src = "./assets/wall-person-mask.png";
    await m.decode();
    mask = m;
  } catch {}

  try {
    A.layouts = buildLayouts(ctx, A.cues);
    A.person = makePerson(ctx, A.photo, mask);
  } catch (e) {
    console.warn("layout failed", e);
  }

  const setDur = () => {
    if (!Number.isFinite(song.duration) || song.duration < 1) return;
    A.dur = song.duration;
    seek.max = song.duration.toFixed(2);
    $("dur").textContent = fmt(song.duration);
  };
  if (song.readyState >= 1) setDur();
  song.addEventListener("loadedmetadata", setDur);

  let playing = false;

  const draw = () => {
    const t = song.currentTime || 0;
    if (proj.readyState >= 2) {
      A.photo = proj;
      if (Math.abs(proj.currentTime - t) > 0.2) proj.currentTime = Math.min(t, proj.duration || t);
    } else {
      A.photo = cleanPhoto;
    }
    drawFrame(ctx, t, A);
    seek.value = String(song.currentTime || 0);
    cur.textContent = fmt(song.currentTime || 0);
  };

  const loop = () => {
    if (playing) draw();
    requestAnimationFrame(loop);
  };

  playBtn.addEventListener("click", async () => {
    if (playing) {
      song.pause();
      proj.pause();
      playing = false;
      playBtn.textContent = "▶ تشغيل";
    } else {
      try {
        await song.play();
        proj.play().catch(() => {});
        playing = true;
        playBtn.textContent = "⏸ إيقاف مؤقت";
      } catch {}
    }
  });

  seek.addEventListener("input", () => {
    song.currentTime = Number(seek.value) || 0;
    draw();
  });

  song.addEventListener("timeupdate", () => {
    if (!playing) draw();
  });
  song.addEventListener("ended", () => {
    playing = false;
    playBtn.textContent = "▶ تشغيل";
  });

  // first frame + a poster frame that shows a lyric
  const firstCue = A.cues[0];
  drawFrame(ctx, firstCue ? firstCue.start + 0.25 : 0, A);
  window.__meta = { w: W, h: H, fps: FPS, cues: A.cues.length };
  requestAnimationFrame(loop);
}

boot();
