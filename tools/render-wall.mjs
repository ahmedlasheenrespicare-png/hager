#!/usr/bin/env node
/* ============================================================
   Offline renderer for scene/wall.html
   ------------------------------------------------------------
   The photo + the song's own audio + the lyrics from wall.srt,
   drawn frame by frame with the same code the page uses.

   Usage:
     npm run render:wall
     node tools/render-wall.mjs --stills 44.5,47.2,55
     node tools/render-wall.mjs --start 43 --end 58   (a cut)

   Needs ffmpeg on PATH (or FFMPEG=/path/to/ffmpeg).
   ============================================================ */

import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";

import { W, H, FPS, drawFrame, nodeFonts, parseSrt, buildLayouts, makePerson } from "../scene/wall-scene.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const PHOTO = path.resolve(ROOT, "scene/assets/wall-clean.jpg");
const AUDIO = path.resolve(ROOT, "scene/assets/wall-audio-mix.m4a");
const SRT = path.resolve(ROOT, "scene/assets/wall.srt");
const MASK = path.resolve(ROOT, "scene/assets/wall-person-mask.png");
const OUT = path.resolve(ROOT, flag("out", "scene/assets/wall-quote.mp4"));
const POSTER = path.resolve(ROOT, "scene/assets/wall-poster.jpg");
const STILLS = flag("stills", "");
const DEFAULT_END = 25.6;      // last beat of the lyric block — see README

function run(args, { stdin } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: [stdin ? "pipe" : "ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${err.slice(-1500)}`))
    );
    if (stdin) stdin(p.stdin);
  });
}

/** duration of an audio file, read from ffmpeg's banner */
function mediaDuration(file) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ["-hide_banner", "-i", file]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", () => {
      const m = err.match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/);
      if (!m) return reject(new Error("cannot read duration"));
      resolve(+m[1] * 3600 + +m[2] * 60 + +m[3]);
    });
  });
}

function registerFonts() {
  const dir = path.join(ROOT, "scene/assets/fonts");
  GlobalFonts.registerFromPath(path.join(dir, "wall-kufi-700.woff2"), "WallKufi");
}

async function main() {
  registerFonts();
  const photo = await loadImage(PHOTO);
  const cues = parseSrt(await readFile(SRT, "utf8"));
  const full = await mediaDuration(AUDIO);

  const from = Math.max(0, Number(flag("start", "0")) || 0);
  const to = Math.min(full, Number(flag("end", String(Math.min(full, DEFAULT_END)))) || full);
  const duration = Math.max(0.5, to - from);

  const mask = await loadImage(MASK).catch(() => null);

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.__scratch = (w, h) => createCanvas(w, h).getContext("2d");

  const assets = {
    photo,
    person: makePerson(ctx, photo, mask),
    cues,
    layouts: buildLayouts(ctx, cues),
    fonts: nodeFonts(),
    dur: duration,
    showGrain: false,
  };

  if (STILLS) {
    const times = STILLS.split(",").map(Number).filter(Number.isFinite);
    await mkdir("/tmp/wall-stills", { recursive: true });
    for (const t of times) {
      drawFrame(ctx, t, assets);
      const file = `/tmp/wall-stills/t${t.toFixed(2)}.png`;
      await writeFile(file, canvas.toBuffer("image/png"));
      console.log("still →", file);
    }
    return;
  }

  await mkdir(path.dirname(OUT), { recursive: true });
  const frames = Math.round(duration * FPS);
  console.log(`· ${cues.length} cues · ${duration.toFixed(2)}s · ${frames} frames → ${path.relative(ROOT, OUT)}`);

  const args = [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-",
    "-ss", String(from), "-i", AUDIO,
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "slow", "-crf", "22",
    "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-af", `atrim=0:${duration.toFixed(2)},afade=t=out:st=${Math.max(0, duration - 0.8).toFixed(2)}:d=0.8`,
    "-movflags", "+faststart",
    "-t", duration.toFixed(2), "-shortest",
    OUT,
  ];

  await run(args, {
    stdin: (pipe) =>
      new Promise((resolve, reject) => {
        pipe.on("error", reject);
        let i = 0;
        const writeFrame = () => {
          while (i < frames) {
            const t = from + i / FPS;
            drawFrame(ctx, t, assets);
            const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
            i += 1;
            if (i % 120 === 0) process.stdout.write(`\r  ${Math.round((i / frames) * 100)}%`);
            if (!pipe.write(buf)) {
              pipe.once("drain", writeFrame);
              return;
            }
          }
          pipe.end();
        };
        writeFrame();
        pipe.on("finish", resolve);
      }),
  });

  // poster
  drawFrame(ctx, Math.max(from, cues.length ? cues[Math.floor(cues.length / 2)].start + 0.3 : 1), assets);
  await writeFile(POSTER, canvas.toBuffer("image/jpeg", 90));

  console.log(`\n✓ ${path.relative(ROOT, OUT)}`);
  console.log(`✓ ${path.relative(ROOT, POSTER)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
