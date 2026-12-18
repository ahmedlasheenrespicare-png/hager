/* ============================================================
   قراءة فنجان — Coffee-cup fortune scene
   ------------------------------------------------------------
   Pure Canvas2D renderer. Draws one frame for a given time `t`
   inside a 720x1280 design space, so the exact same code powers
   the interactive page (scene/coffee.html) and the offline
   renderer (tools/render-coffee.mjs -> MP4).

   Nothing here touches the DOM: the caller supplies the plate
   image, the generated sprite tiles, the font shorthand strings
   and a `newCanvas(w, h)` factory.
   ============================================================ */

import { BEATS } from "./coffee-beats.js";

export const W = 720;
export const H = 1280;
export const FPS = 30;
export const DUR = 34;

/* --- change these to re-cut the clip ---------------------- */
export const SLOT = 1.62;       // seconds per caption slot
export const FIRST_AT = 0.35;   // first caption starts here
export const HOLD = 0.95;       // fully visible until here (in-slot)
export const OUT = 1.35;        // faded out by here (in-slot)
export const FADE = 0.6;        // fade from/to black at both ends

/* The official caption plan: one card per line, times taken from the
   source edit (mm:ss.mmm). Cards are shown until the next one starts,
   leaving the little breath the original clip has between lines.      */
export const DEFAULT_TIMES = [
  1.59, 3.3, 5.16, 6.7, 9.06, 10.25, 11.99, 13.8, 15.43,
  17.24, 19.01, 20.93, 22.38, 24.05, 26.31, 27.56, 28.95, 30.98,
];

export const DEFAULT_CAPTIONS = [
  "أنا كده كسبان.",
  "لا بعد جراح ولا",
  "بشكي زمان.",
  "دنيتي مقفولة على",
  "قدي وبس.",
  "في هدوء وسكوت من",
  "غير ولا حس.",
  "وفرت عتاب.",
  "ريحت الراس.",
  "وخرجت خلاص من",
  "بين الناس.",
  "ولغيت مشاوير",
  "كانت كدابة.",
  "وقفلت بيبان كانت",
  "متسابة.",
  "ولا عاد بيأثر",
  "أي تها بعاد.",
  "أنا كده مرتاح.",
];

export const DEFAULT_HANDLE = "hager";

/* --- small helpers ---------------------------------------- */
const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --- static, seeded decoration ---------------------------- */
const rand = mulberry32(20261209);

/** warm bokeh glints scattered over the water */
/* Bright spots measured on the photo (windows, lamps, reflections).
   Each one blooms on the beat — that is the "city lights" effect from
   the reference clip. Coordinates are normalised to the photo.        */
export const LIGHTS = [
  { u: 0.021, v: 0.442, r: 0.0654, a: 0.95, ph: 0.00 },
  { u: 0.927, v: 0.163, r: 0.0646, a: 0.93, ph: 3.88 },
  { u: 0.188, v: 0.314, r: 0.0615, a: 0.87, ph: 1.48 },
  { u: 0.365, v: 0.395, r: 0.0497, a: 0.62, ph: 5.37 },
  { u: 0.365, v: 0.331, r: 0.0482, a: 0.58, ph: 2.97 },
  { u: 0.844, v: 0.203, r: 0.0439, a: 0.49, ph: 0.57 },
  { u: 0.365, v: 0.267, r: 0.0419, a: 0.45, ph: 4.45 },
  { u: 0.917, v: 0.802, r: 0.0388, a: 0.38, ph: 2.05 },
  { u: 0.573, v: 0.302, r: 0.0341, a: 0.28, ph: 5.93 },
  { u: 0.292, v: 0.640, r: 0.0337, a: 0.28, ph: 3.53 },
  { u: 0.979, v: 0.698, r: 0.0326, a: 0.25, ph: 1.13 },
  { u: 0.750, v: 0.291, r: 0.0310, a: 0.22, ph: 5.01 },
  { u: 0.292, v: 0.709, r: 0.0306, a: 0.21, ph: 2.61 },
  { u: 0.469, v: 0.523, r: 0.0290, a: 0.18, ph: 0.21 },
  { u: 0.292, v: 0.849, r: 0.0247, a: 0.08, ph: 4.10 },
];

/** soft round bloom used for the background lights */
export function makeGlow(factory, size = 128) {
  const cv = factory(size, size);
  const g = cv.getContext("2d");
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, "rgba(255,255,255,0.95)");
  grd.addColorStop(0.22, "rgba(255,246,226,0.55)");
  grd.addColorStop(0.55, "rgba(255,214,158,0.16)");
  grd.addColorStop(1, "rgba(255,200,140,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return cv;
}

/** steam wisps rising off the cup */
export const STEAM = Array.from({ length: 4 }, (_, i) => ({
  x: 344 + (i - 1.5) * 30 + lerp(-8, 8, rand()),
  len: lerp(100, 152, rand()),
  w: lerp(11, 19, rand()),
  a: lerp(0.05, 0.1, rand()),
  ph: rand() * TAU,
  sp: lerp(0.35, 0.7, rand()),
}));

/* --- generated tiles -------------------------------------- */
/** full-frame film grain, drawn once with a per-frame offset */
export function makeGrain(factory, w = W + 160, h = H + 160, seed = 7) {
  const rnd = mulberry32(seed);
  const cv = factory(w, h);
  const g = cv.getContext("2d");
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 110 + rnd() * 90;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

/** a soft round blob, reused for steam (no ctx.filter needed) */
export function makeSoftSprite(factory, size = 128, rgb = "236,246,240") {
  const cv = factory(size, size);
  const g = cv.getContext("2d");
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.35, `rgba(${rgb},0.55)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return cv;
}

/* --- typography -------------------------------------------- */
/** draws text with manual tracking (ctx.letterSpacing isn't portable) */
export function drawTracked(ctx, text, x, y, tracking, align = "center") {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width + tracking);
  const total = widths.reduce((a, b) => a + b, 0) - tracking;
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i];
  });
  ctx.textAlign = prevAlign;
  return total;
}

/** the little calligraphic flourish under the brand line */
function drawFlourish(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.5 * s;
  // two soft wings + a slim stem: a swallow resting under the name
  ctx.beginPath();
  ctx.moveTo(x, y + 5 * s);
  ctx.bezierCurveTo(x - 4 * s, y - 2 * s, x - 12 * s, y - 4 * s, x - 17 * s, y + 2 * s);
  ctx.moveTo(x, y + 5 * s);
  ctx.bezierCurveTo(x + 4 * s, y - 2 * s, x + 12 * s, y - 4 * s, x + 17 * s, y + 2 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + 5 * s);
  ctx.quadraticCurveTo(x + 0.6 * s, y + 10 * s, x, y + 14 * s);
  ctx.stroke();
  ctx.restore();
}

/* --- beat sync ---------------------------------------------- */
/* The reference edit punches the frame on every strong beat: a short
   vertical jolt (+ ~0.1s decay) and a light flash that fades with it.
   BEATS comes from tools/detect-beats.mjs, so it always follows the
   soundtrack that is muxed into the MP4.                            */
export const BEAT_JOLT = 26;      // px of downward jolt at full strength
export const BEAT_ZOOM = 0.014;   // extra scale at full strength
export const BEAT_FLASH = 0.025;  // additive white veil at full strength
const BEAT_TAU = 0.095;           // decay constant (s)

/** 0..1 impulse envelope for time `t` (attack 20ms, exp decay) */
export function beatPulse(t, beats = BEATS) {
  let v = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const dt = t - b.t;
    if (dt < -0.02) break;          // beats are sorted → nothing left to add
    if (dt > 0.42) continue;
    if (dt < 0) continue;
    const attack = dt < 0.02 ? dt / 0.02 : 1;
    const e = attack * Math.exp(-dt / BEAT_TAU);
    const add = e * (0.45 + 0.55 * b.s);
    if (add > v) v = add;
  }
  return v;
}

/* --- beat fx drawn on the photo ----------------------------- */
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ghost trail + glitch slices + chromatic split, all driven by the
   same beat envelope as the jolt. `scratch` is an optional offscreen
   canvas the caller provides for the RGB split.                     */
function drawPlate(ctx, plate, p, pulse, t, scratch) {
  // 1. ghost trail (motion smear behind the frame)
  if (pulse > 0.05) {
    ctx.save();
    for (let k = 2; k >= 1; k--) {
      ctx.globalAlpha = 0.18 * pulse * (1 - (k - 1) * 0.4);
      ctx.drawImage(plate, p.x, p.y - BEAT_JOLT * 0.14 * k * pulse, p.w, p.h);
    }
    ctx.restore();
  }

  ctx.drawImage(plate, p.x, p.y, p.w, p.h);

  // 2. glitch slices (two horizontal bands kicked sideways)
  if (pulse > 0.16) {
    const seed = Math.floor(t * 24);
    const sy = plate.height / p.h;
    for (let i = 0; i < 2; i++) {
      const bandH = 10 + rnd(seed + i * 7) * 22;
      const bandY = p.y + 40 + rnd(seed + i * 13 + 3) * (p.h - bandH - 120);
      const dx = (rnd(seed + i * 5 + 9) - 0.5) * 84 * pulse;
      const srcY = (bandY - p.y) * sy;
      const srcH = bandH * sy;
      if (srcY < 0 || srcY + srcH > plate.height) continue;
      ctx.save();
      ctx.globalAlpha = 0.75 + 0.25 * pulse;
      ctx.drawImage(plate, 0, srcY, plate.width, srcH, p.x + dx, bandY, p.w, bandH);
      ctx.restore();
    }
  }

  // 3. chromatic split (red / cyan fringes)
  if (pulse > 0.1 && scratch) {
    const off = 3 + 9 * pulse;
    const sctx = scratch.getContext("2d");
    const put = (tint, dx) => {
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = "source-over";
      sctx.globalAlpha = 1;
      sctx.clearRect(0, 0, scratch.width, scratch.height);
      sctx.drawImage(plate, 0, 0, scratch.width, scratch.height);
      sctx.globalCompositeOperation = "multiply";
      sctx.fillStyle = tint;
      sctx.fillRect(0, 0, scratch.width, scratch.height);
      sctx.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = clamp(0.55 * pulse, 0, 0.55);
      ctx.drawImage(scratch, p.x + dx, p.y, p.w, p.h);
      ctx.restore();
    };
    put("#ff3b30", -off);
    put("#00e5ff", off);
  }
}

/* --- hand-painted caption text ------------------------------ */
/* The reference clip writes its lines like a dry brush on glass:
   big, slightly tilted, ragged edges. We draw the line into the
   scratch canvas, erode it with coarse noise and drop it back in,
   which gives the same painted, uneven look.                     */
function drawBrushCaption(ctx, text, index, px, y, alpha, scratch, grain, t, fonts) {
  const boxH = 340;
  const boxW = W;
  const sctx = scratch.getContext("2d");
  const cx = scratch.width / 2;
  const cy = scratch.height / 2;

  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.globalCompositeOperation = "source-over";
  sctx.globalAlpha = 1;
  sctx.clearRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);

  sctx.save();
  sctx.beginPath();
  sctx.rect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
  sctx.clip();
  sctx.translate(cx, cy);
  const tilt = (((index * 37) % 11) / 10 - 0.5) * 3.4; // ±1.7°
  sctx.rotate((tilt * Math.PI) / 180);
  sctx.direction = "rtl";
  sctx.textAlign = "center";
  sctx.textBaseline = "middle";
  sctx.fillStyle = "#ffffff";
  sctx.strokeStyle = "#ffffff";
  sctx.lineJoin = "round";
  sctx.lineCap = "round";
  sctx.font = fonts.brush(px);
  sctx.lineWidth = Math.max(2.5, px * 0.06);
  sctx.strokeText(text, 0, 0);
  // a couple of micro-offsets thicken the edges like a loaded brush
  sctx.fillText(text, 0, 0);
  sctx.fillText(text, 0.9, -0.7);
  sctx.fillText(text, -0.8, 0.8);

  // dry-brush erosion
  if (grain) {
    sctx.globalCompositeOperation = "destination-out";
    sctx.globalAlpha = 0.19;
    const ox = -((t * 110 + index * 137) % 700);
    const oy = -((t * 83 + index * 91) % 900);
    sctx.drawImage(grain, ox, oy, grain.width * 2.2, grain.height * 2.2);
  }
  sctx.restore();

  sctx.globalCompositeOperation = "source-over";
  sctx.globalAlpha = 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(scratch, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 0, y - boxH / 2, boxW, boxH);
  ctx.restore();
}

/* --- the photo transform ------------------------------------ */
/* Measured on scene/assets/coffee-plate.jpg (the night shot):
   the chest / phone line sits at 58.5% of the photo height and
   the body centre at 49.5% of its width. We pin that line at
   RIM_Y = 700 so the captions always land on the dark hoodie,
   while a slow push-in + handheld drift does the rest.           */
const PLATE_RIM = 0.585;
const PLATE_CX = 0.495;
const RIM_Y = 700;

function timesFor(count, times) {
  if (times && times.length >= count) return times.slice(0, count);
  return Array.from({ length: count }, (_, i) => FIRST_AT + i * SLOT);
}

/** [start, end] for every card – the card clears just before the next one */
export function captionWindows(count, times) {
  const n = Math.max(1, count | 0);
  const at = timesFor(n, times);
  return at.map((s, i) => {
    const gap = i + 1 < n ? at[i + 1] - s : 1.95;
    return [s, s + clamp(gap - 0.42, 0.8, 1.75)];
  });
}

export function captionsEnd(count, times) {
  const w = captionWindows(count, times);
  return w[w.length - 1][1];
}

export function durationFor(count, times) {
  return Math.round((captionsEnd(count, times) + 2.9) * 100) / 100;
}

export function plateTransform(t, dur = DUR, pulse = 0) {
  const p = clamp(t / dur, 0, 1);
  const zoom = 1.1 * (1 + 0.04 * smooth(0, 1, p)) * (1 + BEAT_ZOOM * pulse);
  const swayX = 2.6 * Math.sin(t * 0.55) + 1.1 * Math.sin(t * 1.7 + 1.3);
  const swayY =
    2.0 * Math.sin(t * 0.42 + 0.7) + 0.9 * Math.sin(t * 1.3 + 2.1) + BEAT_JOLT * pulse;
  const w = 768 * zoom;
  const h = 1376 * zoom;
  const x = W * 0.5 - PLATE_CX * w + swayX;
  const y = RIM_Y - PLATE_RIM * h + swayY;
  return { x, y, w, h, rimY: y + PLATE_RIM * h };
}

/* --- caption state ------------------------------------------ */
export function captionAt(t, captions, times) {
  const list = captions && captions.length ? captions : DEFAULT_CAPTIONS;
  const windows = captionWindows(list.length, times);
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const [s, e] = windows[i];
    if (t < s || t > e) continue;
    const inP = smooth(s, s + 0.32, t);
    const outP = smooth(e - 0.45, e, t);
    const a = inP * (1 - outP);
    if (a <= 0.002) continue;
    out.push({
      text: list[i],
      index: i,
      alpha: a,
      blur: 7.5 * (1 - inP) + 7.5 * outP,
      dy: 7 * (1 - inP) - 5 * outP,
      scale: 0.985 + 0.015 * inP,
    });
  }
  return out;
}

/* --- master draw -------------------------------------------- */
/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t seconds
 * @param {object} A assets & settings
 */
export function drawFrame(ctx, t, A) {
  const {
    plate,
    grain,
    steamSprite,
    fonts,
    captions = DEFAULT_CAPTIONS,
    showSteam = true,
    showGrain = true,
    scratch = null,
    glowSprite = null,
    lightGain = 1,
  } = A;
  if (!plate) return;

  const dur = A.dur || durationFor(captions.length, A.times);
  const beat = A.beatGain === 0 ? 0 : beatPulse(t, A.beats) * (A.beatGain ?? 1);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#080d0c";
  ctx.fillRect(0, 0, W, H);

  /* ---------- 1. photo plate ---------- */
  const p = plateTransform(t, dur, beat);
  drawPlate(ctx, plate, p, beat, t, scratch);

  /* ---------- 2. background lights bloom on the beat ---------- */
  if (glowSprite && lightGain) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const L of LIGHTS) {
      const x = p.x + L.u * p.w;
      const y = p.y + L.v * p.h;
      const breathe = 0.55 + 0.45 * Math.sin(t * 1.9 + L.ph);
      const k = (0.10 + 0.95 * beat) * L.a * lightGain * (0.62 + 0.38 * breathe);
      if (k < 0.012) continue;
      const r = L.r * p.w * (1 + 0.85 * beat);
      ctx.globalAlpha = clamp(k * 0.5, 0, 0.9);
      ctx.drawImage(glowSprite, x - r, y - r, r * 2, r * 2);
    }
    // a soft wash that lifts the whole skyline with the hit
    if (beat > 0.01) {
      const wash = ctx.createRadialGradient(W * 0.5, H * 0.22, 40, W * 0.5, H * 0.22, W * 0.8);
      wash.addColorStop(0, `rgba(255,226,186,${(0.05 * beat * lightGain).toFixed(3)})`);
      wash.addColorStop(1, "rgba(255,206,150,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  /* ---------- 4b. beat flash ---------- */
  if (beat > 0.003) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(255,236,210,${(BEAT_FLASH * beat).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------- 5. steam (over the grade) ---------- */
  if (showSteam && steamSprite) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const s of STEAM) {
      const flow = (t * s.sp + s.ph) % 1;
      for (let k = 0; k < 14; k++) {
        const u = k / 13;
        const rise = u * s.len;
        const wob = Math.sin(u * 4.2 + t * 1.5 + s.ph) * (5 + u * 17);
        const x = s.x + wob + Math.sin(t * 0.7 + s.ph) * 3;
        const y = p.rimY - 10 - rise - flow * 16;
        const fade = Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(t * 0.9 + s.ph));
        const r = s.w * (1.1 + u * 1.4);
        ctx.globalAlpha = clamp(s.a * fade * 0.55, 0, 1);
        ctx.drawImage(steamSprite, x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }

  /* ---------- 6. grain ---------- */
  if (showGrain && grain) {
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.06;
    const ox = 40 + 60 * Math.sin(t * 11.3) + 40 * Math.sin(t * 3.1);
    const oy = 40 + 60 * Math.cos(t * 9.7) + 40 * Math.sin(t * 2.3);
    ctx.drawImage(grain, -ox, -oy);
    ctx.restore();
  }

  /* ---------- 7. vignette ---------- */
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.53, H * 0.22, W * 0.5, H * 0.53, H * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(0.6, "rgba(4,10,10,0.10)");
  vig.addColorStop(1, "rgba(2,6,6,0.34)");
  ctx.save();
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  /* ---------- 8. captions (painted) ---------- */
  const active = captionAt(t, captions, A.times);
  const CAP_Y = 612;

  // soft pool of shade behind the words so they always read as white
  if (active.length) {
    const a0 = active.reduce((m, c) => Math.max(m, c.alpha), 0);
    const shade = ctx.createRadialGradient(W / 2, CAP_Y, 30, W / 2, CAP_Y, 380);
    shade.addColorStop(0, `rgba(3,9,9,${(0.46 * a0).toFixed(3)})`);
    shade.addColorStop(0.55, `rgba(3,9,9,${(0.24 * a0).toFixed(3)})`);
    shade.addColorStop(1, "rgba(3,9,9,0)");
    ctx.save();
    ctx.fillStyle = shade;
    ctx.fillRect(0, CAP_Y - 380, W, 760);
    ctx.restore();
  }

  for (const c of active) {
    // fit the line to the frame width
    let size = 96;
    ctx.font = fonts.brush(size);
    const w = ctx.measureText(c.text).width;
    if (w > 620) size = Math.max(40, (size * 620) / w);

    if (scratch) {
      drawBrushCaption(ctx, c.text, c.index, size * c.scale, CAP_Y + c.dy, c.alpha, scratch, grain, t, fonts);
    } else {
      ctx.save();
      ctx.globalAlpha = c.alpha;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,255,255,0.97)";
      ctx.font = fonts.brush(size);
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 14;
      ctx.fillText(c.text, W / 2, CAP_Y + c.dy);
      ctx.restore();
    }
  }

  /* ---------- 10. end card ---------- */
  const endAt = captionsEnd(captions.length, A.times) + 0.8;
  const endAlpha =
    smooth(endAt, endAt + 0.7, t) * (1 - smooth(dur - 0.7, dur - 0.1, t));
  if (endAlpha > 0.002) {
    ctx.save();
    ctx.globalAlpha = endAlpha;

    const scrim = ctx.createRadialGradient(
      W * 0.5, H * 0.5, H * 0.12,
      W * 0.5, H * 0.5, H * 0.62
    );
    scrim.addColorStop(0, "rgba(4,12,12,0.34)");
    scrim.addColorStop(1, "rgba(3,9,9,0.78)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // hairline above the title
    const lg = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)");
    lg.addColorStop(0.5, "rgba(255,255,255,0.45)");
    lg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(W / 2 - 140, H * 0.437, 280, 1);

    // title — a single fillText so Arabic keeps its shaping
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.font = fonts.brush(64);
    ctx.fillText("قراءة فنجان", W / 2, H * 0.474);

    ctx.shadowBlur = 0;
    drawFlourish(ctx, W / 2, H * 0.523, 1.25, 0.85);
    ctx.restore();
  }

  /* ---------- 11. fade in / out ---------- */
  const fadeIn = 1 - smooth(0, FADE, t);
  const fadeOut = smooth(dur - FADE, dur, t);
  const black = Math.max(fadeIn, fadeOut);
  if (black > 0.001) {
    ctx.save();
    ctx.globalAlpha = black;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  ctx.restore();
}

/* font shorthand helpers ------------------------------------- */
export function browserFonts() {
  return {
    caption: (px) => `800 ${px}px Cairo, "Noto Naskh Arabic", serif`,
    brush: (px) => `400 ${px}px Brush, Cairo, serif`,
    big: '700 44px Cairo, Tahoma, sans-serif',
  };
}

export function nodeFonts(families = {}) {
  const cap = families.caption || "Cairo800";
  const ui = families.ui || "CairoUi";
  const uiBold = families.uiBold || "CairoUiBold";
  return {
    caption: (px) => `${px}px ${cap}`,
    brush: (px) => `400 ${px}px ${families.brush || "Brush"}`,
    big: `44px ${uiBold}`,
  };
}
