/* ============================================================
   قراءة فنجان — browser glue
   ------------------------------------------------------------
   Loads the plate / grain / fonts, drives the Canvas2D scene from
   coffee-scene.js, and wires the small control bar: scrub, sound,
   caption editing and in-browser video recording.
   ============================================================ */

import {
  W,
  H,
  FPS,
  DUR,
  drawFrame,
  browserFonts,
  makeGrain,
  makeSoftSprite,
  durationFor,
  DEFAULT_CAPTIONS,
  DEFAULT_TIMES,
  DEFAULT_HANDLE,
} from "./coffee-scene.js";

const params = new URLSearchParams(location.search);
const CAPTURE = params.has("capture");

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

/* ---------- persisted state ---------- */
const LS_CAPS = "coffee:captions:v2";
const LS_HANDLE = "coffee:handle";

function loadCaptions() {
  try {
    const raw = localStorage.getItem(LS_CAPS);
    if (!raw) return [...DEFAULT_CAPTIONS];
    const list = JSON.parse(raw);
    if (Array.isArray(list) && list.filter((s) => String(s).trim()).length) {
      return list.map((s) => String(s)).filter((s) => s.trim());
    }
  } catch {}
  return [...DEFAULT_CAPTIONS];
}
function loadHandle() {
  try {
    return (localStorage.getItem(LS_HANDLE) || DEFAULT_HANDLE).slice(0, 24);
  } catch {
    return DEFAULT_HANDLE;
  }
}

let captions = loadCaptions();
let handle = loadHandle();
let dur = durationFor(captions.length);

const factory = (w, h) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });

const A = {
  plate: null,
  grain: makeGrain(factory),
  steamSprite: makeSoftSprite(factory),
  fonts: browserFonts(),
  captions,
  times: captions.length === DEFAULT_CAPTIONS.length ? DEFAULT_TIMES : null,
  handle,
  brand: handle.toUpperCase(),
  dur,
  showSteam: false, // no cup in the night photo
  showGrain: true,
  showWatermark: true,
};

/* ---------- playback ---------- */
let t = 0;
let playing = true;
let last = performance.now();
let started = false;

function draw(tt = t) {
  drawFrame(ctx, tt, A);
}

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (playing && started) {
    t += dt;
    if (t >= dur) t -= dur;
    syncTimeline();
  }
  draw();
  requestAnimationFrame(loop);
}

const seek = $("seek");
const tcur = $("tcur");
const tdur = $("tdur");

const fmt = (s) => {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, "0")}`;
};

function syncTimeline() {
  seek.value = t.toFixed(2);
  seek.style.setProperty("--p", `${(t / dur) * 100}%`);
  tcur.textContent = fmt(t);
}
function refreshDuration() {
  // the source edit's timings stay as long as the line count is unchanged
  A.times = captions.length === DEFAULT_CAPTIONS.length ? DEFAULT_TIMES : null;
  dur = durationFor(captions.length, A.times);
  A.dur = dur;
  seek.max = dur.toFixed(2);
  tdur.textContent = fmt(dur);
  if (t > dur) t = 0;
  syncTimeline();
}

/* ---------- controls ---------- */
const playBtn = $("playBtn");
function setPlaying(v) {
  playing = v;
  if (soundOn) {
    if (v) amb.play().catch(() => {});
    else amb.pause();
  }
  playBtn.setAttribute("aria-pressed", String(v));
  playBtn.textContent = v ? "⏸ إيقاف مؤقت" : "▶ تشغيل";
}
playBtn.addEventListener("click", () => {
  if (!started) startPlayback();
  setPlaying(!playing);
});

$("replayBtn").addEventListener("click", () => {
  t = 0;
  if (!started) startPlayback();
  setPlaying(true);
  if (soundOn) restartAudio();
  syncTimeline();
});

seek.addEventListener("input", () => {
  t = Number(seek.value) || 0;
  if (!started) startPlayback();
  syncTimeline();
  if (soundOn) restartAudio();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    e.preventDefault();
    if (!started) startPlayback();
    setPlaying(!playing);
  }
});

/* ---------- audio ---------- */
const amb = $("amb");
const soundBtn = $("soundBtn");
let soundOn = false;
let actx = null;
let audioStream = null;

async function ensureAudio() {
  if (actx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    actx = new Ctx();
    await actx.resume();
    const node = actx.createMediaElementSource(amb);
    const dest = actx.createMediaStreamDestination();
    node.connect(actx.destination);
    node.connect(dest);
    audioStream = dest.stream;
    return true;
  } catch {
    actx = null;
    audioStream = null;
    return false;
  }
}

// keep the soundtrack locked to the timeline position
function restartAudio() {
  try {
    amb.volume = 0.9;
    const end = Number.isFinite(amb.duration) && amb.duration > 0.2 ? amb.duration - 0.05 : 0;
    amb.currentTime = end ? Math.min(t, end) : 0;
    amb.play().catch(() => {});
  } catch {}
}

soundBtn.addEventListener("click", async () => {
  await ensureAudio();
  if (soundOn) {
    amb.pause();
    soundOn = false;
  } else {
    restartAudio();
    soundOn = true;
  }
  soundBtn.setAttribute("aria-pressed", String(soundOn));
  if (!soundOn) amb.pause();
});

/* ---------- caption editing ---------- */
const panel = $("panel");
const editBtn = $("editBtn");
const capsInput = $("captionsInput");
const handleInput = $("handleInput");

editBtn.addEventListener("click", () => {
  const open = panel.hasAttribute("hidden");
  panel.toggleAttribute("hidden", !open);
  editBtn.setAttribute("aria-pressed", String(open));
  if (open) {
    capsInput.value = captions.join("\n");
    handleInput.value = handle;
    capsInput.focus();
  }
});

let saveTimer = 0;
capsInput.addEventListener("input", () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const lines = capsInput.value
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 60);
    if (!lines.length) return;
    captions = lines;
    A.captions = captions;
    refreshDuration();
    try {
      localStorage.setItem(LS_CAPS, JSON.stringify(captions));
    } catch {}
  }, 220);
});

handleInput.addEventListener("input", () => {
  handle = handleInput.value.trim().replace(/^@+/, "").slice(0, 24) || DEFAULT_HANDLE;
  A.handle = handle;
  A.brand = handle.toUpperCase();
  try {
    localStorage.setItem(LS_HANDLE, handle);
  } catch {}
});

$("resetBtn").addEventListener("click", () => {
  captions = [...DEFAULT_CAPTIONS];
  A.captions = captions;
  capsInput.value = captions.join("\n");
  refreshDuration();
  try {
    localStorage.setItem(LS_CAPS, JSON.stringify(captions));
  } catch {}
  toast("استعدنا الجُمل الأصلية");
});

/* ---------- toast ---------- */
let toastTimer = 0;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
}

/* ---------- recording ---------- */
const recBtn = $("recBtn");
let recorder = null;
let chunks = [];
let stopTimer = 0;
let restorePlaying = true;

function pickMime() {
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return candidates.find(
    (m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)
  ) || "";
}

async function startRecording() {
  if (!window.MediaRecorder || !canvas.captureStream) {
    toast("المتصفح لا يدعم التسجيل — استخدم ملف MP4");
    return;
  }
  t = 0;
  if (!started) startPlayback();
  restorePlaying = playing;
  setPlaying(true);
  await ensureAudio();
  if (!soundOn) {
    // a click is a user gesture, so it is safe to start the ambience here
    restartAudio();
    soundOn = true;
    soundBtn.setAttribute("aria-pressed", "true");
  } else {
    restartAudio();
  }

  const stream = canvas.captureStream(FPS);
  if (audioStream && soundOn) {
    for (const tr of audioStream.getAudioTracks()) stream.addTrack(tr);
  }

  const mimeType = pickMime();
  try {
    recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 6_000_000,
    });
  } catch (e) {
    toast("تعذّر بدء التسجيل");
    return;
  }

  chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  recorder.onstop = () => {
    const type = recorder.mimeType || "video/webm";
    const blob = new Blob(chunks, { type });
    const ext = type.includes("mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coffee-fortune.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    recBtn.dataset.state = "";
    recBtn.innerHTML = '<span class="dot"></span> تسجيل';
    toast(`تم حفظ الفيديو (${ext})`);
    recorder = null;
  };

  recorder.start(200);
  recBtn.dataset.state = "on";
  recBtn.innerHTML = '<span class="dot"></span> جارٍ التسجيل…';
  toast("نسجّل من بداية المشهد");
  clearTimeout(stopTimer);
  stopTimer = setTimeout(stopRecording, (dur + 0.35) * 1000);
}

function stopRecording() {
  clearTimeout(stopTimer);
  if (recorder && recorder.state !== "inactive") recorder.stop();
  setPlaying(restorePlaying);
}

recBtn.addEventListener("click", () => {
  if (recorder) stopRecording();
  else startRecording();
});

/* ---------- boot ---------- */
function startPlayback() {
  started = true;
  last = performance.now();
  document.getElementById("hint")?.classList.add("gone");
}

function ready() {
  refreshDuration();
  setPlaying(true);
  startPlayback();
  requestAnimationFrame(loop);
  $("loader").classList.add("gone");
  setTimeout(() => document.getElementById("hint")?.classList.add("gone"), 7000);
}

async function boot() {
  if (CAPTURE) {
    document.body.classList.add("capture");
    playing = false;
    started = false;
  }

  const plate = new Image();
  plate.decoding = "sync";
  plate.src = "./assets/coffee-plate.jpg";
  try {
    await plate.decode();
  } catch {
    // decode() is unsupported on some engines – fall back to onload
    await new Promise((res) => {
      if (plate.complete) return res();
      plate.onload = res;
      plate.onerror = res;
    });
  }
  A.plate = plate;

  // make sure the Arabic display face is rasterised before frame 0
  try {
    await Promise.all([
      document.fonts.load('800 52px Cairo', "على قدك وبس"),
      document.fonts.load("400 14px Cairo", "HAGER"),
      document.fonts.load("700 21px Cairo", "TikTok"),
    ]);
    await document.fonts.ready;
  } catch {}

  if (CAPTURE) {
    draw(0);
    window.renderFrame = (tt = 0) => draw(tt);
    window.__meta = { fps: FPS, dur, w: W, h: H };
    window.__ready = true;
    $("loader").classList.add("gone");
    return;
  }

  ready();
}

boot();
