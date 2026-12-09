#!/usr/bin/env node
/* ============================================================
   Offline renderer for scene/coffee.html
   ------------------------------------------------------------
   Renders the exact same Canvas2D scene the browser draws, frame
   by frame, and pipes raw pixels straight into ffmpeg together
   with a soundtrack: the source clip's own audio
   (scene/assets/coffee-audio.m4a) when present, otherwise a
   synthesised seaside ambience.

   Usage:
     npm run render:coffee                  # full 35s MP4
     node tools/render-coffee.mjs --stills 2,9.4,20   # QA stills

   Needs ffmpeg on PATH (or FFMPEG=/path/to/ffmpeg).
   ============================================================ */

import { spawn } from "node:child_process";
import { mkdir, writeFile, rename, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";

import {
  W,
  H,
  FPS,
  drawFrame,
  makeGrain,
  makeSoftSprite,
  makeGlow,
  nodeFonts,
  durationFor,
  DEFAULT_TIMES,
  DEFAULT_CAPTIONS,
} from "../scene/coffee-scene.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const OUT = path.resolve(ROOT, flag("out", "scene/assets/coffee-fortune.mp4"));
const STILLS = flag("stills", "");
const AUDIO_ONLY = argv.includes("--audio-only");
const POSTER = path.resolve(ROOT, "scene/assets/coffee-poster.jpg");

/* --- fonts (the page's own Cairo subsets) ------------------- */
function registerFonts() {
  const dir = path.join(ROOT, "scene/assets/fonts");
  GlobalFonts.registerFromPath(path.join(dir, "cairo-arabic-800-normal.woff2"), "Cairo800");
  GlobalFonts.registerFromPath(path.join(dir, "brush-arabic-400.woff2"), "Brush");
  GlobalFonts.registerFromPath(path.join(dir, "cairo-latin-400-normal.woff2"), "CairoUi");
  GlobalFonts.registerFromPath(path.join(dir, "cairo-latin-700-normal.woff2"), "CairoUiBold");
}

function run(args, { stdin } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: [stdin ? "pipe" : "ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${err.slice(-1200)}`))
    );
    if (stdin) stdin(p.stdin);
  });
}

/* the timeline length follows the caption cues */
const DURATION = durationFor(DEFAULT_CAPTIONS.length, DEFAULT_TIMES);

/* --- soundtrack: source clip audio, else synth ambience ----- */
const SOURCE_AUDIO = path.join(ROOT, "scene/assets/coffee-audio.m4a");
const AMBIENCE = path.join(ROOT, "scene/assets/coffee-ambience.m4a");

async function resolveAudio() {
  try {
    await access(SOURCE_AUDIO);
    console.log("· audio: source clip soundtrack");
    return SOURCE_AUDIO;
  } catch {
    console.log("· audio: synthesised ambience");
    await buildAmbience(AMBIENCE);
    return AMBIENCE;
  }
}

/* --- ambience: filtered swell + a very quiet minor pad ------ */
async function buildAmbience(out) {
  const d = DURATION.toFixed(2);
  const chains = [
    // long sea swell
    `anoisesrc=colour=brown:amplitude=0.5:duration=${d}:sample_rate=44100,` +
      `lowpass=f=640,highpass=f=90,tremolo=f=0.12:d=0.6,volume=0.55[sea]`,
    // faint air / distant water
    `anoisesrc=colour=pink:amplitude=0.25:duration=${d}:sample_rate=44100,` +
      `highpass=f=900,lowpass=f=4200,tremolo=f=0.11:d=0.8,volume=0.10[air]`,
    // barely-there A minor pad
    `sine=frequency=110:duration=${d}:sample_rate=44100,volume=0.05[p1]`,
    `sine=frequency=164.81:duration=${d}:sample_rate=44100,volume=0.035[p2]`,
    `sine=frequency=329.63:duration=${d}:sample_rate=44100,tremolo=f=0.2:d=0.5,volume=0.012[p3]`,
    `[p1][p2][p3]amix=inputs=3:normalize=0,lowpass=f=900,volume=0.9[pad]`,
    `[sea][air][pad]amix=inputs=3:normalize=0,` +
      `aecho=0.7:0.6:70|130:0.25|0.15,volume=8,` +
      `aformat=channel_layouts=stereo,alimiter=limit=0.9,` +
      `afade=t=in:st=0:d=2.2,afade=t=out:st=${(DURATION - 3).toFixed(2)}:d=3[lout]`,
  ];
  await run([
    "-y", "-hide_banner", "-loglevel", "error",
    "-filter_complex", chains.join(";"),
    "-map", "[lout]", "-t", d, "-c:a", "aac", "-b:a", "128k", out,
  ]);
}

/* --- stills for QA ------------------------------------------ */
async function writeStills(ctx, assets, times) {
  const dir = "/tmp/coffee-stills";
  await mkdir(dir, { recursive: true });
  for (const t of times) {
    drawFrame(ctx, t, assets);
    const file = path.join(dir, `t${t.toFixed(1)}.png`);
    await writeFile(file, ctx.canvas.toBuffer("image/png"));
    console.log("still →", file);
  }
}

/* --- main --------------------------------------------------- */
async function main() {
  registerFonts();
  const plate = await loadImage(path.join(ROOT, "scene/assets/coffee-plate.jpg"));
  const factory = (w, h) => createCanvas(w, h);
  const grain = makeGrain(factory);
  const steamSprite = makeSoftSprite(factory);
  const glowSprite = makeGlow(factory);
  const fonts = nodeFonts();

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const scratch = createCanvas(900, 1600);

  const assets = {
    plate, grain, steamSprite, glowSprite, scratch, fonts,
    captions: DEFAULT_CAPTIONS,
    times: DEFAULT_TIMES,
    dur: DURATION,
    // no cup in this photo → no steam
    showSteam: false,
  };

  if (STILLS) {
    const times = STILLS.split(",").map(Number).filter((n) => Number.isFinite(n));
    await writeStills(ctx, assets, times);
    return;
  }

  const assetsDir = path.dirname(OUT);
  await mkdir(assetsDir, { recursive: true });
  const audio = await resolveAudio();

  if (AUDIO_ONLY) {
    const tmp = OUT.replace(/\.mp4$/, ".tmp.mp4");
    await run([
      "-y", "-hide_banner", "-loglevel", "error",
      "-i", OUT, "-i", audio,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
      "-af", `atrim=0:${DURATION},afade=t=in:st=0:d=0.35,afade=t=out:st=${(DURATION - 0.7).toFixed(2)}:d=0.7`,
      "-movflags", "+faststart", "-shortest", tmp,
    ]);
    await rename(tmp, OUT);
    console.log(`✓ audio refreshed → ${path.relative(ROOT, OUT)}`);
    return;
  }

  const frames = Math.round(DURATION * FPS);
  const args = [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-",
    "-i", audio,
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "slow", "-crf", "20",
    "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-af", `atrim=0:${DURATION},afade=t=in:st=0:d=0.35,afade=t=out:st=${(DURATION - 0.7).toFixed(2)}:d=0.7`,
    "-movflags", "+faststart",
    "-t", String(DURATION), "-shortest",
    OUT,
  ];

  console.log(`· rendering ${frames} frames (${DURATION}s) → ${path.relative(ROOT, OUT)}`);
  const started = Date.now();

  await run(args, {
    stdin: (sink) => {
      (async () => {
        try {
          for (let i = 0; i < frames; i++) {
            drawFrame(ctx, i / FPS, assets);
            const data = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
            if (!sink.write(data)) await new Promise((r) => sink.once("drain", r));
            if (i % 60 === 0) {
              const pct = ((i / frames) * 100).toFixed(0);
              process.stdout.write(`  ${pct}% (${i}/${frames})\r`);
            }
          }
          sink.end();
        } catch (e) {
          console.error("\nrender failed:", e);
          sink.destroy();
          process.exitCode = 1;
        }
      })();
    },
  });

  // poster frame for the page / social preview
  drawFrame(ctx, 9.4, assets);
  await writeFile(POSTER, canvas.toBuffer("image/jpeg", 90));

  const s = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\n✓ done in ${s}s → ${path.relative(ROOT, OUT)}`);
  console.log(`✓ poster → ${path.relative(ROOT, POSTER)}`);
  console.log(`✓ audio (${path.basename(audio)}) → ${path.relative(ROOT, OUT)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
