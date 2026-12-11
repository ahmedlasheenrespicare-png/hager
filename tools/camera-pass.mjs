#!/usr/bin/env node
/* ============================================================
   Camera pass — puts the red-wall camera on an already rendered clip.

   The same move the scene uses: a steady push-in, a slow sideways
   drift, a touch of roll, and a shake that lands on every beat of the
   track and settles in ~0.25 s.

     node tools/camera-pass.mjs --in clip.mp4 --out clip-cam.mp4
     node tools/camera-pass.mjs --in clip.mp4 --beats 1.69,2.41,3.12 …

   Needs ffmpeg on PATH (or FFMPEG=/path/to/ffmpeg).
   ============================================================ */

import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const argv = process.argv.slice(2);
const flag = (n, d) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const FFMPEG = process.env.FFMPEG || "ffmpeg";
const IN = path.resolve(flag("in", "scene/assets/wall2-quote.mp4"));
const OUT = path.resolve(flag("out", "scene/assets/camera-pass.mp4"));
const BEATS = (flag("beats", "") || "")
  .split(",")
  .filter((v) => v.trim() !== "")
  .map(Number)
  .filter((n) => Number.isFinite(n) && n >= 0);
const ZOOM_FROM = Number(flag("zoom-from", "1.08"));
const ZOOM_TO = Number(flag("zoom-to", "1.14"));
const PAN = Number(flag("pan", "26"));
const ROLL_DEG = Number(flag("roll", "0.35"));
const SHAKE_PX = Number(flag("shake", "9"));
const SHAKE_DEG = Number(flag("shake-deg", "0.18"));
const SHAKE_DECAY = 0.09;
const PULL = (flag("pull", "") || "").split(",").map(Number).filter(Number.isFinite);
const CRF = flag("crf", "20");
/* the "life" layer — all optional, all in source pixels/degrees */
const BREATH = Number(flag("breath", "0"));      // px of continuous handheld drift
const PUNCH = Number(flag("punch", "0"));        // zoom bump on every beat
const STEP_EVERY = Number(flag("steps", "0"));   // reframe every N beats (0 = off)
const STEP_ZOOM = Number(flag("step-zoom", "0.01"));
const STEP_PAN = Number(flag("step-pan", "8"));
const VIGNETTE = Number(flag("vignette", "0"));  // 0…1 corner darkness
const GRAIN = Number(flag("grain", "0"));        // 0…1 fine grain
/* zoom in on the lines that matter: "a-b:k" windows, k = how hard */
const FOCUS = (flag("focus", "") || "")
  .split(",")
  .map((b) => {
    const m = /^([\d.]+)-([\d.]+)(?::([\d.]+))?$/.exec(b.trim());
    return m ? { a: +m[1], b: +m[2], k: m[3] ? +m[3] : 1 } : null;
  })
  .filter(Boolean);
const FOCUS_ZOOM = Number(flag("focus-zoom", "0.045"));
/* how the lean-in starts and ends — longer ramps = the push reads as a move,
   not a jolt. DEFAULT values are the old hard-coded 0.32 / 0.50 / 0.75. */
const FOCUS_LEAD = Number(flag("focus-lead", "0.32"));   // starts this before the line
const FOCUS_UP = Number(flag("focus-up", "0.50"));       // seconds to reach full
const FOCUS_DOWN = Number(flag("focus-down", "0.75"));   // seconds to settle back
/* the entrance move from the reference: a fast slide in that lands on the beat,
   then a small overshoot and settle. Use it on the big breaks only. */
const ENTRANCE = (flag("entrance", "") || "")
  .split(",")
  .filter((v) => v.trim() !== "")
  .map(Number)
  .filter((n) => Number.isFinite(n));
const ENT_DUR = Number(flag("entrance-dur", "0.95"));
const ENT_PAN = Number(flag("entrance-pan", "78"));
const ENT_ZOOM = Number(flag("entrance-zoom", "0.03"));
/* the reference entrance/exit: one long horizontal slide, fast then settling
   (in) and slow then leaving (out). "amplitude,start,duration" in px / s. */
const parseSlide = (v) => {
  const p = (v || "").split(",").map(Number);
  return p.length === 3 && p.every(Number.isFinite) ? { a: p[0], t: p[1], d: p[2] } : null;
};
const SLIDE_IN = parseSlide(flag("slide-in", ""));
const SLIDE_OUT = parseSlide(flag("slide-out", ""));
/* a full camera path: "t:zoom:dx:dy;t:zoom:dx:dy;…" — every key is a state */
const PATH = (flag("path", "") || "")
  .split(";")
  .map((k) => {
    const p = k.split(":").map(Number);
    return p.length === 4 && p.every(Number.isFinite) ? { t: p[0], z: p[1], x: p[2], y: p[3] } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a.t - b.t);
const FOCUS_PAN = Number(flag("focus-pan", "9"));

/* the source geometry, read from ffmpeg's banner */
function probe(file) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ["-hide_banner", "-i", file]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", () => {
      const dur = /Duration:\s*(\d+):(\d+):(\d+\.?\d*)/.exec(err);
      const vid = /Video:.*?(\d{2,5})x(\d{2,5})/.exec(err);
      const fps = /(\d+(?:\.\d+)?)\s*fps/.exec(err);
      if (!dur || !vid) return reject(new Error("cannot read the clip"));
      resolve({
        dur: +dur[1] * 3600 + +dur[2] * 60 + +dur[3],
        w: +vid[1],
        h: +vid[2],
        fps: fps ? Math.round(+fps[1]) : 30,
      });
    });
  });
}

const smooth = (x) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

function makeCamera(dur, scalePx) {
  const px = (v) => v * scalePx;
  /* a small deterministic set of reframe targets, cycled per phrase */
  const ZT = [0, STEP_ZOOM * 0.8, -STEP_ZOOM * 0.45, STEP_ZOOM * 1.25];
  const PT = [0, STEP_PAN, -STEP_PAN * 0.7, STEP_PAN * 0.45];
  return (t) => {
    const p = Math.min(1, Math.max(0, dur > 0 ? t / dur : 0));
    let zoom = ZOOM_FROM + (ZOOM_TO - ZOOM_FROM) * smooth(p);
    if (PULL.length === 2 && t > PULL[0]) {
      const k = smooth((t - PULL[0]) / Math.max(0.2, PULL[1] - PULL[0]));
      zoom = ZOOM_TO + (1.02 - ZOOM_TO) * k;
    }
    const roll = (ROLL_DEG * Math.PI) / 180 * Math.sin(p * Math.PI * 2);
    let rollAdd = 0;
    let dx = px(PAN) * (smooth(p) - 0.5);
    let dy = 0;

    let idx = -1;
    for (let i = 0; i < BEATS.length; i++) if (BEATS[i] <= t + 1e-6) idx = i;

    /* 0 · a recorded path is the base camera: everything else rides on top */
    if (PATH.length) {
      let i = 0;
      while (i < PATH.length - 1 && PATH[i + 1].t <= t) i++;
      const a = PATH[i];
      const b = PATH[Math.min(PATH.length - 1, i + 1)];
      const span = Math.max(1e-3, b.t - a.t);
      const f = smooth((t - a.t) / span);
      zoom = a.z + (b.z - a.z) * f;
      dx = a.x + (b.x - a.x) * f;
      dy = a.y + (b.y - a.y) * f;
    }

    /* 1 · handheld breath: two slow sines, never repeats exactly */
    if (BREATH) {
      dx += px(BREATH) * (0.62 * Math.sin(2 * Math.PI * 0.23 * t + 1.1) + 0.38 * Math.sin(2 * Math.PI * 0.61 * t + 0.4));
      dy += px(BREATH) * (0.58 * Math.sin(2 * Math.PI * 0.19 * t + 2.7) + 0.42 * Math.sin(2 * Math.PI * 0.53 * t + 1.9));
      rollAdd += ((0.10 * Math.PI) / 180) * Math.sin(2 * Math.PI * 0.13 * t + 0.8) * (BREATH / 2);
    }

    /* 2 · beat shake + zoom punch */
    if (idx >= 0) {
      const d = t - BEATS[idx];
      if (d < 0.32) {
        const k = Math.exp(-d / SHAKE_DECAY);
        dx += px(SHAKE_PX) * k * Math.cos(idx * 2.4);
        dy += px(SHAKE_PX) * k * Math.sin(idx * 1.7);
        rollAdd += ((SHAKE_DEG * Math.PI) / 180) * k * Math.sin(idx * 3.1);
        zoom += 0.004 * k;
      }
      if (PUNCH) zoom += PUNCH * Math.exp(-Math.max(0, d) / 0.16);
    }

    /* 2s · the reference slide: in at the top, out at the tail */
    if (SLIDE_IN && t >= 0) {
      dx += px(SLIDE_IN.a) * Math.exp(-Math.max(0, t - SLIDE_IN.t) / (SLIDE_IN.d / 3.6));
    }
    if (SLIDE_OUT && t > SLIDE_OUT.t) {
      const q = Math.min(1, (t - SLIDE_OUT.t) / SLIDE_OUT.d);
      dx -= px(SLIDE_OUT.a) * q * q;
    }

    /* 2a · a repeated entrance: slide in, land, settle */
    if (ENTRANCE.length) {
      for (const e of ENTRANCE) {
        const d = e - t;
        if (d > ENT_DUR || d < -0.6) continue;
        const k = d >= 0 ? Math.pow(d / ENT_DUR, 1.6) : -0.10 * Math.exp(d / 0.15);
        dx += px(ENT_PAN) * k;
        zoom += ENT_ZOOM * Math.max(0, k);
      }
    }

    /* 2b · lean into the lines that matter, then settle back */
    if (FOCUS.length) {
      let env = 0;
      for (const f of FOCUS) {
        const up = smooth((t - (f.a - FOCUS_LEAD)) / FOCUS_UP);
        const down = 1 - smooth((t - (f.b - FOCUS_LEAD - 0.23)) / FOCUS_DOWN);
        const e = Math.min(up, down);
        if (e > 0) env = Math.max(env, e * f.k);
      }
      zoom += FOCUS_ZOOM * env;
      dx += px(FOCUS_PAN) * env;
      dy -= px(FOCUS_PAN * 0.35) * env;
    }

    /* 3 · reframe: every N beats the framing settles a little elsewhere */
    if (STEP_EVERY > 0 && idx >= 0) {
      const phrase = Math.floor(idx / STEP_EVERY);
      const at = phrase * STEP_EVERY;
      const k = smooth((t - BEATS[at]) / 0.55);
      const cur = ((phrase % 4) + 4) % 4;
      const prev = ((cur - 1) + 4) % 4;
      zoom += ZT[prev] + (ZT[cur] - ZT[prev]) * k;
      dx += px(PT[prev] + (PT[cur] - PT[prev]) * k);
    }

    return { zoom, roll: roll + rollAdd, dx, dy };
  };
}

function frames(file, w, h, fps) {
  const size = w * h * 4;
  const p = spawn(FFMPEG, [
    "-v", "quiet", "-i", file,
    "-vf", `scale=${w}:${h},format=rgba`,
    "-r", String(fps),
    "-f", "rawvideo", "-pix_fmt", "rgba", "-",
  ], { stdio: ["ignore", "pipe", "ignore"] });
  const waiters = [];
  const queue = [];
  let chunks = [];
  let total = 0;
  let ended = false;
  const take = () => {
    const parts = [];
    let need = size;
    while (need > 0) {
      const c = chunks[0];
      if (c.length <= need) {
        parts.push(c);
        need -= c.length;
        total -= c.length;
        chunks.shift();
      } else {
        parts.push(c.subarray(0, need));
        chunks[0] = c.subarray(need);
        total -= need;
        need = 0;
      }
    }
    return Buffer.concat(parts, size);
  };
  p.stdout.on("data", (d) => {
    chunks.push(d);
    total += d.length;
    while (total >= size) {
      const f = take();
      if (waiters.length) waiters.shift()(f);
      else queue.push(f);
    }
    // backpressure: one frame is 6 MB, do not let the pipe run away
    if (queue.length > 1) p.stdout.pause();
    else if (queue.length === 0) p.stdout.resume();
  });
  p.on("close", () => {
    ended = true;
    while (waiters.length) waiters.shift()(null);
  });
  return () => new Promise((res) => {
    if (queue.length) {
      const f = queue.shift();
      if (queue.length <= 1) p.stdout.resume();
      return res(f);
    }
    if (ended) return res(null);
    waiters.push(res);
  });
}

function encoder(out, w, h, fps, audioFrom, dur) {
  let resolveDone, rejectDone;
  const done = new Promise((res, rej) => { resolveDone = res; rejectDone = rej; });
  let stdin = null;
  {
    const p = spawn(FFMPEG, [
      "-y", "-hide_banner", "-loglevel", "error",
      "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-r", String(fps), "-i", "-",
      "-i", audioFrom,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "libx264", "-preset", "slow", "-crf", CRF,
      "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
      "-t", dur.toFixed(2), "-shortest",
      out,
    ], { stdio: ["pipe", "inherit", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", rejectDone);
    p.on("close", (c) => (c === 0 ? resolveDone() : rejectDone(new Error(err.slice(-1200)))));
    p.stdin.on("error", () => {});
    stdin = p.stdin;
  }
  return { stdin, done };
}

async function main() {
  const info = await probe(IN);
  const { w, h, fps, dur } = info;
  console.log(`· ${path.basename(IN)} — ${w}×${h} @ ${fps} · ${dur.toFixed(2)}s · ${BEATS.length} beats`);
  if (FOCUS.length) console.log(`· ${FOCUS.length} focus windows · +${FOCUS_ZOOM} zoom per unit`);
  if (SLIDE_IN || SLIDE_OUT) console.log(`· slide in ${SLIDE_IN ? SLIDE_IN.a + "px" : "—"} · out ${SLIDE_OUT ? SLIDE_OUT.a + "px" : "—"}`);
  if (ENTRANCE.length) console.log(`· ${ENTRANCE.length} entrances · ${ENT_PAN}px over ${ENT_DUR}s`);
  if (PATH.length) console.log(`· ${PATH.length} path keys · zoom ${Math.min(...PATH.map(p=>p.z)).toFixed(3)}–${Math.max(...PATH.map(p=>p.z)).toFixed(3)}`);
  await mkdir(path.dirname(OUT), { recursive: true });

  const next = frames(IN, w, h, fps);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const src = createCanvas(w, h);
  const sctx = src.getContext("2d");
  const img = ctx.createImageData(w, h);
  const cam = makeCamera(dur, w / 1120);

  /* soft corner falloff that breathes, and a cheap grain tile */
  const vig = createCanvas(w, h);
  const vctx = vig.getContext("2d");
  let noiseTiles = null;
  if (GRAIN) {
    noiseTiles = [];
    for (let n = 0; n < 3; n++) {
      const t = createCanvas(256, 256);
      const tc = t.getContext("2d");
      const id = tc.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) {
        const v = 128 + (Math.random() - 0.5) * 120;
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
        id.data[i + 3] = 255;
      }
      tc.putImageData(id, 0, 0);
      noiseTiles.push(t);
    }
  }

  const enc = encoder(OUT, w, h, fps, IN, dur);
  const pipe = enc.stdin;

  const framesN = Math.round(dur * fps);
  for (let i = 0; i < framesN; i++) {
    const raw = await next();
    if (!raw) break;
    img.data.set(new Uint8Array(raw.buffer, raw.byteOffset, raw.length));
    sctx.putImageData(img, 0, 0);

    const t = i / fps;
    const c = cam(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(c.roll);
    ctx.scale(c.zoom, c.zoom);
    ctx.translate(-w / 2 + c.dx, -h / 2 + c.dy);
    ctx.drawImage(src, 0, 0, w, h);
    ctx.restore();

    if (VIGNETTE) {
      const breathe = 0.88 + 0.12 * Math.sin(2 * Math.PI * 0.085 * t + 0.5);
      vctx.clearRect(0, 0, w, h);
      const g = vctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.30, w / 2, h / 2, Math.max(w, h) * 0.78);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${(VIGNETTE * breathe).toFixed(3)})`);
      vctx.fillStyle = g;
      vctx.fillRect(0, 0, w, h);
      ctx.drawImage(vig, 0, 0);
    }
    if (noiseTiles) {
      ctx.save();
      ctx.globalAlpha = GRAIN * 0.5;
      ctx.globalCompositeOperation = "overlay";
      const tile = noiseTiles[i % noiseTiles.length];
      const ox = (i * 37) % 256;
      const oy = (i * 53) % 256;
      for (let y = -oy; y < h; y += 256) for (let x = -ox; x < w; x += 256) ctx.drawImage(tile, x, y);
      ctx.restore();
    }

    const buf = Buffer.from(ctx.getImageData(0, 0, w, h).data.buffer);
    if (i % 150 === 0) process.stdout.write(`\r  ${Math.round((i / framesN) * 100)}%`);
    if (!pipe.write(buf)) await new Promise((r) => pipe.once("drain", r));
  }
  pipe.end();
  await enc.done;
  console.log(`\n✓ ${path.relative(process.cwd(), OUT)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
