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
  return (t) => {
    const p = Math.min(1, Math.max(0, dur > 0 ? t / dur : 0));
    let zoom = ZOOM_FROM + (ZOOM_TO - ZOOM_FROM) * smooth(p);
    if (PULL.length === 2 && t > PULL[0]) {
      const k = smooth((t - PULL[0]) / Math.max(0.2, PULL[1] - PULL[0]));
      zoom = ZOOM_TO + (1.02 - ZOOM_TO) * k;
    }
    let roll = (ROLL_DEG * Math.PI) / 180 * Math.sin(p * Math.PI * 2);
    let dx = px(PAN) * (smooth(p) - 0.5);
    let dy = 0;
    let idx = -1;
    for (let i = 0; i < BEATS.length; i++) if (BEATS[i] <= t + 1e-6) idx = i;
    if (idx >= 0) {
      const d = t - BEATS[idx];
      if (d < 0.32) {
        const k = Math.exp(-d / SHAKE_DECAY);
        dx += px(SHAKE_PX) * k * Math.cos(idx * 2.4);
        dy += px(SHAKE_PX) * k * Math.sin(idx * 1.7);
        roll += ((SHAKE_DEG * Math.PI) / 180) * k * Math.sin(idx * 3.1);
        zoom += 0.004 * k;
      }
    }
    return { zoom, roll, dx, dy };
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
  await mkdir(path.dirname(OUT), { recursive: true });

  const next = frames(IN, w, h, fps);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const src = createCanvas(w, h);
  const sctx = src.getContext("2d");
  const img = ctx.createImageData(w, h);
  const cam = makeCamera(dur, w / 1120);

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
