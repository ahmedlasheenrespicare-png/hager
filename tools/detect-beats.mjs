#!/usr/bin/env node
/* ============================================================
   Beat detector for the coffee scene
   ------------------------------------------------------------
   Decodes the soundtrack with ffmpeg, runs a spectral-flux onset
   detector and writes scene/coffee-beats.js — the impulse list the
   scene uses for its beat-synced shake / flash.

   Usage:
     node tools/detect-beats.mjs                     # coffee-audio.m4a
     node tools/detect-beats.mjs --in other.m4a --out scene/beats.js
     node tools/detect-beats.mjs --gain 1.6          # more hits

   Needs ffmpeg on PATH (or FFMPEG=/path/to/ffmpeg).
   ============================================================ */

import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const SRC = path.resolve(ROOT, flag("in", "scene/assets/coffee-audio.m4a"));
const OUT = path.resolve(ROOT, flag("out", "scene/coffee-beats.js"));
const GAIN = Number(flag("gain", "1"));
const SR = 22050;
const WIN = 1024;
const HOP = 512;

/* --- decode to mono f32 ------------------------------------- */
function decode(file) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, [
      "-hide_banner", "-loglevel", "error",
      "-i", file, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-",
    ]);
    const chunks = [];
    let err = "";
    p.stdout.on("data", (d) => chunks.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg exited ${code}\n${err.slice(-800)}`));
      const buf = Buffer.concat(chunks);
      const out = new Float32Array(buf.length / 4);
      for (let i = 0; i < out.length; i++) out[i] = buf.readFloatLE(i * 4);
      resolve(out);
    });
  });
}

/* --- tiny in-place radix-2 FFT ------------------------------ */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k];
        const ai = im[i + k];
        const br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ar + br;
        im[i + k] = ai + bi;
        re[i + k + len / 2] = ar - br;
        im[i + k + len / 2] = ai - bi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

const hann = Float32Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)));

/* --- onset strength ---------------------------------------- */
function onsetEnvelope(x) {
  const frames = Math.max(0, Math.floor((x.length - WIN) / HOP));
  const bins = WIN / 2 + 1;
  let prev = new Float32Array(bins);
  const env = new Float32Array(frames);
  const re = new Float32Array(WIN);
  const im = new Float32Array(WIN);
  for (let f = 0; f < frames; f++) {
    const off = f * HOP;
    for (let i = 0; i < WIN; i++) {
      re[i] = x[off + i] * hann[i];
      im[i] = 0;
    }
    fft(re, im);
    let flux = 0;
    let low = 0;
    for (let k = 1; k < bins; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const d = mag - prev[k];
      if (d > 0) {
        flux += d;
        if (k < 12) low += d; // kick / bass weight
      }
      prev[k] = mag;
    }
    env[f] = flux + low * 1.6;
  }
  return { env, fps: SR / HOP };
}

function normalize(a) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of a) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  return a.map((v) => (v - min) / span);
}

function pickBeats(env, fps) {
  const n = env.length;
  const mean = env.reduce((s, v) => s + v, 0) / n;
  let varSum = 0;
  for (const v of env) varSum += (v - mean) ** 2;
  const std = Math.sqrt(varSum / n);
  const winHalf = Math.round(0.35 * fps);
  const hits = [];
  for (let i = 1; i < n - 1; i++) {
    if (env[i] < env[i - 1] || env[i] < env[i + 1]) continue;
    let local = 0;
    for (let k = Math.max(0, i - winHalf); k <= Math.min(n - 1, i + winHalf); k++) {
      if (env[k] > local) local = env[k];
    }
    const floor = mean + (0.55 / GAIN) * std;
    if (env[i] < floor) continue;
    if (env[i] < local * 0.86) continue;
    const t = i / fps;
    if (hits.length && t - hits[hits.length - 1] < 0.19) {
      if (env[i] > hits[hits.length - 1].v) hits[hits.length - 1] = { t, v: env[i] };
      continue;
    }
    hits.push({ t, v: env[i] });
  }
  const peak = hits.reduce((m, h) => Math.max(m, h.v), 1e-9);
  return hits.map((h) => ({ t: Math.round(h.t * 1000) / 1000, s: Math.round((h.v / peak) * 100) / 100 }));
}

/* --- main --------------------------------------------------- */
const audio = await decode(SRC);
const { env, fps } = onsetEnvelope(audio);
const norm = normalize(Array.from(env));
const hits = pickBeats(norm, fps);

const gaps = hits.slice(1).map((h, i) => h.t - hits[i].t).sort((a, b) => a - b);
const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
const bpm = median ? Math.round((60 / median) * 10) / 10 : 0;

const body = `/* generated by tools/detect-beats.mjs — do not edit by hand
   source: ${path.relative(ROOT, SRC)}
   ${hits.length} hits · ~${bpm} bpm · length ${(audio.length / SR).toFixed(2)}s */

export const BEAT_SOURCE = ${JSON.stringify(path.basename(SRC))};
export const BEAT_BPM = ${bpm};

/** [{ t: seconds, s: 0..1 strength }] */
export const BEATS = [
${hits.map((h) => `  { t: ${h.t.toFixed(3)}, s: ${h.s.toFixed(2)} },`).join("\n")}
];
`;
await writeFile(OUT, body);

console.log(`· ${hits.length} beats · ~${bpm} bpm · ${(audio.length / SR).toFixed(2)}s of audio`);
console.log(`✓ ${path.relative(ROOT, OUT)}`);
console.log("  first 12:", hits.slice(0, 12).map((h) => h.t.toFixed(2)).join(" "));
