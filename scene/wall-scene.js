/* ============================================================
   Wall quote scene — the song's lyrics painted on the red wall
   ------------------------------------------------------------
   One photo (the man leaning on the wall), the song's own audio,
   and the lyrics from scene/assets/wall.srt written where the old
   kufi mural used to be.

   Every line is set at ONE size — the size of the mural's own
   lettering (the "Pellegrino" line) — on the mural's −16° slope,
   wrapped into as many lines as the cue needs, and the man is
   composited back on top so the type runs behind his body exactly
   like the paint it replaces.

   Pure Canvas2D, no DOM: the page and the offline renderer share
   this file, so the MP4 is exactly what the browser draws.
   ============================================================ */

export const W = 1120;
export const H = 944;
export const FPS = 24;

/* the wall's own ink + a cream that reads the same on camera */
export const INK = "#EFBA98";
export const SHADOW = "rgba(70,8,5,0.75)"; // soft shadow, light comes from lower left
export const SHADOW_BLUR = 12;
export const SHADOW_DX = 17;
export const SHADOW_DY = -12;

/* layout ---------------------------------------------------------- */
export const TILT = (-16 * Math.PI) / 180; // the mural's own slope
export const PIVOT_X = W / 2;
export const PIVOT_Y = 0.44 * H;

const ENV = typeof process !== "undefined" && process.env ? process.env : {};
const envList = (v) => (v ? v.split(",").map(Number).filter(Number.isFinite) : null);

const ENV_SIZE = ENV.WALL_SIZE;
const ENV_WRAP = typeof process !== "undefined" && process.env && process.env.WALL_WRAP;

export const SIZE = Number(ENV_SIZE) || 172;   // one size for every word — the mural's lettering
export const CAP_MAXW = Number(ENV_WRAP) || 0.55; // widest a line (× W)
export const LINE_H = 1.3;    // line advance (× SIZE)

/* long sentences (Arabic spoken word) get their own size so each cue stays
   inside two lines; the English lyric video keeps the one mural size */
export const AUTOFIT = ENV.WALL_AUTOFIT === "1";
export const FIT_W = Number(ENV.WALL_FIT_W) || 0.70;    // widest line when auto-fitting (× W)
export const FIT_MAX = Number(ENV.WALL_FIT_MAX) || 132;
export const FIT_MIN = Number(ENV.WALL_FIT_MIN) || 54;
export const FIT_LINES = Number(ENV.WALL_FIT_LINES) || 2;
export const ANCHOR_Y = Number(ENV.WALL_ANCHOR_Y) || 0.22; // auto-fit blocks sit high on the wall
export const ROW_ROOM = Number(ENV.WALL_ROW_ROOM) || 1.15;  // a single word may not blow past the column
export const SHIFT_X = Number(ENV.WALL_SHIFT_X) || 0;      // nudge the block sideways (px)
export const SHIFT_Y = Number(ENV.WALL_SHIFT_Y) || 0;
// the camera frames a little tighter than the canvas, so the type keeps clear of
// the edge by the widest zoom plus a margin
export const SAFE_X = 16 + ((Number(ENV.WALL_PUSH_TO) || 1.055) - 1) * W / 2 + 10;
export const SAFE_Y = 16 + ((Number(ENV.WALL_PUSH_TO) || 1.055) - 1) * H / 2 + 8;

/* words land one by one, like the voice; and a line lingers through a
   short silence instead of blinking out */
export const WORD_REVEAL = ENV.WALL_WORDS === "1";
export const HOLD_MAX = Number(ENV.WALL_HOLD) || 1.4;
export const HOT_INK = ENV.WALL_HOT || "#FFF6EA";  // the word being spoken
export const HOT_FADE = 0.28;                      // …then cools back to the cream ink
export const INK_SWEEP = ENV.WALL_SWEEP === "1";   // ink drawn across the wall instead of popping
export const WIPE = 0.24;                          // seconds for one word to be "brushed" in
export const LETTERS = ENV.WALL_LETTERS === "1";   // the brush writes letter by letter, at the pace of the voice
export const LETTER_FADE = Number(ENV.WALL_LETTER_FADE || 0.09); // seconds for one letter to land
export const EMPH_SCALE = 1.14;                    // key words sit a touch larger
export const PLASTER = Number(ENV.WALL_PLASTER || 0.34);  // how much the wall drinks the ink
export const WET = Number(ENV.WALL_WET || 1);              // the ink is wet, then dries
export const WET_FADE = 0.5;
export const GHOST = Number(ENV.WALL_GHOST || 0.5);        // scars of the mural that was erased
export const UNDER_W = 0.05;                      // brush underline thickness (× size)
export const UNDER_GROW = 0.16;                    // seconds the underline takes to sweep

/* the words that carry the line — they get weight */
const EMPH_RE = /^[\u0621-\u064A]*?(كفر|مقتولة|بعيدة|بلاد|غصب|رغم|قصيدة|سامعك)/;
export function isEmph(word) {
  return EMPH_RE.test(word.replace(/[.،؟!…"]/g, ""));
}

/* camera ----------------------------------------------------------- */
/* slow push-in, a slow tilt left→right, and a shake on every bass hit */
export const BEATS = envList(ENV.WALL_BEATS) || [0.02, 1.52, 1.81, 2.19, 2.92, 3.97, 4.31, 5.37, 5.71, 6.77, 7.11, 7.82, 8.22, 8.51, 9.56, 9.91, 10.37, 12.03, 12.7, 14.1, 15.16, 15.5, 16.25, 16.9, 17.64, 17.95, 18.3, 19.7, 20.46, 20.75, 21.1, 22.5, 23.84, 25.29];
export const ZOOM_FROM = Number(ENV.WALL_BASE_ZOOM) || 1.0; // starts a touch tight…
export const ZOOM_TO = Number(ENV.WALL_PUSH_TO) || 1.055;   // …and pushes in a few %
export const PULL = (envList(ENV.WALL_PULL) || []).map(Number); // [start,end] pull back to 1.0
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const ROLL_DEG = 0.5;    // how far the camera tilts either way
export const PAN_X = Number(ENV.WALL_PAN) || 0;   // sideways drift across the clip (px)
export const SHAKE_PX = 8;      // beat shake, in pixels
export const SHAKE_DEG = 0.16;  // beat shake, in degrees
export const SHAKE_DECAY = 0.09;

function camera(t, dur) {
  const p = Math.min(1, Math.max(0, dur > 0 ? t / dur : 0));
  let zoom = ZOOM_FROM + (ZOOM_TO - ZOOM_FROM) * smooth(p);
  // the last line: the camera steps back and the whole wall comes into frame
  if (PULL.length === 2 && t > PULL[0]) {
    const k = smooth((t - PULL[0]) / Math.max(0.2, PULL[1] - PULL[0]));
    zoom = ZOOM_TO + (1.0 - ZOOM_TO) * k;
  }
  let roll = (ROLL_DEG * Math.PI / 180) * Math.sin(p * Math.PI * 2);
  let dx = PAN_X * (smooth(p) - 0.5), dy = 0, spin = 0;

  // the last bass/snare hit kicks the frame and settles in ~0.25s
  let idx = -1;
  for (let i = 0; i < BEATS.length; i++) if (BEATS[i] <= t + 1e-6) idx = i;
  if (idx >= 0) {
    const d = t - BEATS[idx];
    if (d < 0.3) {
      const k = Math.exp(-d / SHAKE_DECAY);
      dx = SHAKE_PX * k * Math.cos(idx * 2.4);
      dy = SHAKE_PX * k * Math.sin(idx * 1.7);
      spin = (SHAKE_DEG * Math.PI / 180) * k * Math.sin(idx * 3.1);
      zoom += 0.004 * k;
    }
  }
  return { zoom, roll: roll + spin, dx, dy };
}

/* timing ---------------------------------------------------------- */
export const END_MODE = ENV.WALL_END || "punch";   // "loop" = cut straight out, no black

export const FADE_OUT = 0.14;
export const POP = 0.1;       // one line pops in over 100 ms
export const STAGGER = 0.05;  // lines follow each other by 50 ms
export const SLIDE = 24;      // how far a line slides out from behind him

/* --- SRT ---------------------------------------------------- */
const toSeconds = (stamp) => {
  const m = stamp.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return NaN;
  return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
};

/** "1\n00:00:00,180 --> 00:00:01,300\nWelcome to the" → [{start,end,text}] */
export function parseSrt(src) {
  const cues = [];
  for (const block of String(src).replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (!lines.length) continue;
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti < 0) continue;
    const [a, b] = lines[ti].split("-->");
    const start = toSeconds(a);
    const end = toSeconds(b);
    if (!Number.isFinite(start)) continue;
    const text = lines.slice(ti + 1).join(" ").trim();
    if (!text) continue;
    cues.push({ start, end: Number.isFinite(end) ? end : start + 1, text });
  }
  return cues.sort((x, y) => x.start - y.start);
}

/** the cue visible at `t` (null when none) */
export function cueAt(t, cues) {
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (t < c.start || t >= c.end) continue;
    return { ...c, i };
  }
  return null;
}

/* --- the man ------------------------------------------------- */
const scratch = (ctx, w, h) => {
  if (ctx.__scratch) return ctx.__scratch(w, h);
  const doc = ctx.canvas.ownerDocument || document;
  const c = doc.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
};

/** the photo's pixels where the man is — drawn back on top of the type */
export function makePerson(ctx, photo, mask) {
  if (!photo || !mask) return null;
  const c = scratch(ctx, W, H);
  c.clearRect(0, 0, W, H);
  c.drawImage(photo, 0, 0, W, H);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(mask, 0, 0, W, H);
  c.globalCompositeOperation = "source-over";
  return c.canvas;
}

/* --- layouts ------------------------------------------------ */
/** greedy word wrap at the one type size */
function wrapWords(ctx, text, maxW) {
  const out = [];
  let cur = "";
  for (const word of text.split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || ctx.measureText(next).width <= maxW) cur = next;
    else { out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Pre-compute the painted block of every cue (once).
 * @param {CanvasRenderingContext2D} ctx  any 2D context, W×H
 * @param {Array} cues  from parseSrt()
 */
const RTL_RE = /[\u0600-\u06FF]/;

export function buildLayouts(ctx, cues, wordTimes = null) {
  const maxW = W * CAP_MAXW;
  const LEFT = -W * 0.44;
  const c = Math.cos(TILT), sn = Math.sin(TILT);
  return cues.map((cue, i) => {
    let size = SIZE;
    let wrapW = maxW;
    let lines = [];
    if (AUTOFIT) {
      const limit = W * FIT_W;
      ctx.font = `700 100px WallKufi`;
      const base = ctx.measureText(cue.text).width; // px at 100
      let s = Math.round((FIT_LINES * limit * 100) / Math.max(1, base));
      s = Math.max(FIT_MIN, Math.min(FIT_MAX, s));
      const hard = W - 2 * SAFE_X - 20; // a single word may never break
      // shrink until the text really fits in FIT_LINES lines
      for (; s > FIT_MIN; s -= 2) {
        ctx.font = `700 ${s}px WallKufi`;
        const ls = wrapWords(ctx, cue.text, limit);
        const widestLine = Math.max(...ls.map((l) => ctx.measureText(l).width));
        // …and that the block still sits on the wall, above the carpet
        const blockH = ((ls.length - 1) * LINE_H + 0.92) * s;
        // a tall block has to stay in the empty half of the wall, clear of him
        const room = Math.min(hard, limit * ROW_ROOM);
        if (ls.length <= FIT_LINES && widestLine <= Math.min(hard, room) && blockH <= H * 0.60) break;
      }
      size = s;
      wrapW = limit;
    }
    ctx.font = `700 ${size}px WallKufi`;
    const rtl = RTL_RE.test(cue.text);
    if (!lines.length) lines = wrapWords(ctx, cue.text, wrapW);
    const lh = size * LINE_H;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    let placed = lines.map((text, i) => {
      const w = ctx.measureText(text).width;
      return {
        text,
        // Arabic lines share one right edge; English shares the left one
        u: rtl ? LEFT + widest - w : LEFT,
        v: (i - (lines.length - 1) / 2) * lh,
        w,
      };
    });

    // keep the whole block inside the frame (accounting for the tilt)
    const corners = [];
    for (const p of placed) {
      const m = ctx.measureText(p.text);
      const asc = m.actualBoundingBoxAscent || size * 0.62;
      const desc = m.actualBoundingBoxDescent || size * 0.62;
      for (const [x, y] of [[p.u, p.v - asc], [p.u + p.w, p.v - asc], [p.u, p.v + desc], [p.u + p.w, p.v + desc]]) {
        corners.push([PIVOT_X + x * c - y * sn, PIVOT_Y + x * sn + y * c]);
      }
    }
    const minX = Math.min(...corners.map((k) => k[0]));
    const maxX = Math.max(...corners.map((k) => k[0]));
    const minY = Math.min(...corners.map((k) => k[1]));
    const maxY = Math.max(...corners.map((k) => k[1]));
    // shift in world space, then convert back into the tilted frame
    const fit = (v, lo, hi) => (lo > hi ? lo : Math.min(Math.max(v, lo), hi));
    // the camera sits a few percent tighter than the canvas, so the safe area
    // has to be inset by the widest zoom or the top line gets cropped
    const mx = SAFE_X;
    const my = SAFE_Y;
    let sx = SHIFT_X, sy = (AUTOFIT ? H * ANCHOR_Y - (minY + maxY) / 2 : 0) + SHIFT_Y;
    sx = fit(sx, mx - minX, W - mx - maxX);
    sy = fit(sy, my - minY, H * 0.80 - my - maxY);
    const du = sx * c + sy * sn;
    const dv = -sx * sn + sy * c;
    placed = placed.map((p) => ({ ...p, u: p.u + du, v: p.v + dv }));

    // split every line into words with an estimated time for each
    const spaceW = ctx.measureText(" ").width;
    const flat = [];
    for (const p of placed) {
      const parts = p.text.split(/\s+/).filter(Boolean);
      const widths = parts.map((w) => ctx.measureText(w).width);
      const lineW = widths.reduce((a, b) => a + b, 0) + spaceW * (parts.length - 1);
      let cursor = 0;
      parts.forEach((word, wi) => {
        const left = lineW - (cursor + widths[wi]);
        flat.push({ text: word, u: p.u + left, v: p.v, width: widths[wi], weight: word.length + 1.2 });
        cursor += widths[wi] + spaceW;
      });
    }
    for (const w of flat) w.emph = isEmph(w.text);
    const real = wordTimes && wordTimes[i];
    if (real && real.length === flat.length) {
      // timed from the recording itself, kept inside the cue it belongs to
      flat.forEach((w, k) => {
        w.t0 = Math.max(cue.start, Math.min(real[k][0], cue.end - 0.12));
        w.t1 = Math.min(cue.end - 0.02, Math.max(real[k][1], w.t0 + 0.08));
      });
    } else {
      const total = flat.reduce((a, w) => a + w.weight, 0) || 1;
      let acc = 0;
      for (const w of flat) {
        w.t0 = cue.start + ((cue.end - cue.start) * acc) / total;
        acc += w.weight;
        w.t1 = cue.start + ((cue.end - cue.start) * acc) / total;
      }
    }

    return { size, lines, placed, rtl, words: flat };
  });
}


/* --- light, grain, glitch ------------------------------------ */
/* warm flashes on the heavy words (homicide / scream / with chips …) */
const ENV_FX = ENV.WALL_FX === "none" ? [] : envList(ENV.WALL_FX);
export const FLASHES = ENV_FX
  ? ENV_FX.map((t) => ({ t, amp: 0.5 }))
  : [
      { t: 7.45, amp: 0.5 },    // homicide scene.
      { t: 10.86, amp: 0.42 },  // scream welcome
      { t: 15.16, amp: 0.3 },   // 'cause I gots
      { t: 23.54, amp: 0.55 },  // with chips
    ];
export const FLASH_LEN = 0.42;

/* a few frames of rgb-split / slice tearing on the same hits */
export const GLITCHES = ENV_FX
  ? ENV_FX.map((t) => ({ t, len: 0.12, amp: 1 }))
  : [
      { t: 7.45, len: 0.13, amp: 1 },
      { t: 10.86, len: 0.11, amp: 0.8 },
      { t: 23.54, len: 0.12, amp: 1 },
    ];

export const GRAIN_ALPHA = 0.11;
export const PARALLAX = 0.015;   // the paint drifts 1.5% faster than the plaster
export const VIGNETTE = 0.38;
export const WARMTH = 0.1;

/** 0 → 1 → 0 light pulse for the heavy words */
function flashAt(t) {
  let v = 0;
  for (const f of FLASHES) {
    const d = t - f.t;
    if (d < 0 || d > FLASH_LEN) continue;
    const p = d / FLASH_LEN;
    v = Math.max(v, f.amp * Math.exp(-p * 3.2) * (1 - p));
  }
  return v;
}

/** 0 → 1 glitch strength for the same hits */
function glitchAt(t) {
  let v = 0;
  for (const g of GLITCHES) {
    const d = t - g.t;
    if (d < 0 || d > g.len) continue;
    const p = d / g.len;
    v = Math.max(v, g.amp * (1 - p) * (1 - p));
  }
  return v;
}

const grainCache = new WeakMap();
function grainTiles(ctx) {
  let tiles = grainCache.get(ctx);
  if (tiles) return tiles;
  tiles = [];
  const gw = Math.round(W / 2), gh = Math.round(H / 2);
  for (let k = 0; k < 4; k++) {
    const g = scratch(ctx, gw, gh);
    const img = g.createImageData(gw, gh);
    let seed = 1234 + k * 977;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const n = 128 + ((seed % 128) - 64);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    tiles.push(g.canvas);
  }
  grainCache.set(ctx, tiles);
  return tiles;
}

/* one scratch canvas per context, reused by the glitch pass */
const glitchCache = new WeakMap();
function glitchBuf(ctx) {
  let c = glitchCache.get(ctx);
  if (!c) {
    c = scratch(ctx, W, H).canvas;
    glitchCache.set(ctx, c);
  }
  return c;
}

const rand = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;


/* --- atmosphere: light pulse, gobo shadow, dust ----------------- */
export const SPOT_CX = 0.53, SPOT_CY = 0.47;   // × W / H — behind the man
export const SPOT_R = 0.5;                     // × W
export const SPOT_BASE = 0.07;                 // resting glow
export const SPOT_PULSE = 0.18;                // extra light on each beat
export const SPOT_DECAY = 0.19;
export const GOBO_ALPHA = 0.13;                // window / leaf shadow on the wall
export const DUST_COUNT = 70;
export const DUST_ALPHA = 0.3;

/** beat envelope: 1 on the hit, easing out over ~0.4s */
function beatPulse(t) {
  let idx = -1;
  for (let i = 0; i < BEATS.length; i++) if (BEATS[i] <= t + 1e-6) idx = i;
  if (idx < 0) return 0;
  const d = t - BEATS[idx];
  return d < 0.4 ? Math.exp(-d / SPOT_DECAY) : 0;
}

/* a soft window + foliage shadow, built once at low res so it stays blurry */
const goboCache = new WeakMap();
function goboTexture(ctx) {
  let c = goboCache.get(ctx);
  if (c) return c;
  const gw = 320, gh = 270;
  const g = scratch(ctx, gw, gh);
  g.clearRect(0, 0, gw, gh);
  g.fillStyle = "#000";
  // window: two thin bars crossing the upper-left of the wall
  g.fillRect(-20, 44, 96, 3);
  g.fillRect(26, -20, 3, 118);
  // foliage: soft blobs, kept small so they read as leaves not stains
  let seed = 733;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 22; i++) {
    const x = 118 + rnd() * 190, y = rnd() * 96, r = 5 + rnd() * 12;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.4 + rnd() * 0.4), rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  c = g.canvas;
  goboCache.set(ctx, c);
  return c;
}

/** dust motes: deterministic, drifting up with a little parallax */
function drawDust(ctx, t) {
  let seed = 4241;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < DUST_COUNT; i++) {
    const depth = rnd();                       // 0 far … 1 near
    const x0 = rnd() * W;
    const y0 = rnd() * H;
    const speed = 6 + depth * 26;
    const drift = 4 + depth * 16;
    const x = ((x0 + Math.sin(t * (0.18 + depth * 0.2) + i) * drift) % W + W) % W;
    const y = ((y0 - t * speed) % H + H) % H;
    const r = 0.6 + depth * 2.4;
    ctx.globalAlpha = DUST_ALPHA * (0.25 + depth * 0.75) * (0.6 + 0.4 * Math.sin(t * 1.3 + i));
    ctx.fillStyle = "rgba(255,222,186,1)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (depth > 0.75) {   // the nearest motes glow a touch
      ctx.globalAlpha *= 0.35;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* --- holds --------------------------------------------------- */
const holdCache = new WeakMap();
/** keep a line on the wall through a short silence (max `maxHold` s) */
function withHolds(cues, maxHold) {
  const hit = holdCache.get(cues);
  if (hit && hit.maxHold === maxHold) return hit.cues;
  const out = cues.map((c, i) => {
    const next = cues[i + 1];
    const end = next ? Math.min(next.start - 0.05, c.end + maxHold) : c.end;
    return end > c.end + 0.01 ? { ...c, end } : c;
  });
  holdCache.set(cues, { maxHold, cues: out });
  return out;
}

/* --- painted ink -------------------------------------------- */
/* the wall's own plaster noise, turned into a fill so the letters
   are never flat cream — they look brushed onto the wall */
const inkCache = new WeakMap();
function inkPattern(ctx) {
  const hit = inkCache.get(ctx);
  if (hit) return hit;
  const tw = 256, th = 216;
  const g = scratch(ctx, tw, th);
  const img = g.createImageData(tw, th);
  const d = img.data;
  // coarse mottling (brush pressure) + fine tooth
  const gx = 16, gy = 14;
  let seed = 91;
  const grid = [];
  for (let i = 0; i < (gx + 1) * (gy + 1); i++) {
    seed = (seed * 16807) % 2147483647;
    grid.push(seed / 2147483647);
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < th; y++) {
    const fy = (y / th) * gy, y0 = Math.floor(fy), ty = smooth(fy - y0);
    for (let x = 0; x < tw; x++) {
      const fx = (x / tw) * gx, x0 = Math.floor(fx), tx = smooth(fx - x0);
      const a = grid[y0 * (gx + 1) + x0];
      const b = grid[y0 * (gx + 1) + x0 + 1];
      const c2 = grid[(y0 + 1) * (gx + 1) + x0];
      const d2 = grid[(y0 + 1) * (gx + 1) + x0 + 1];
      const v = (a * (1 - tx) + b * tx) * (1 - ty) + (c2 * (1 - tx) + d2 * tx) * ty;
      seed = (seed * 16807) % 2147483647;
      const fine = seed / 2147483647;
      let lum = 226 + (v - 0.5) * 44 + (fine - 0.5) * 14;
      lum = Math.max(196, Math.min(252, lum));
      const i = (y * tw + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = lum;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const pat = ctx.createPattern(g.canvas, "repeat");
  inkCache.set(ctx, pat);
  return pat;
}

/* a coarser plaster relief: the wall drinks the ink unevenly */
const plasterCache = new WeakMap();
function plasterPattern(ctx) {
  const hit = plasterCache.get(ctx);
  if (hit) return hit;
  const tw = 512, th = 432;
  const g = scratch(ctx, tw, th);
  const img = g.createImageData(tw, th);
  const d = img.data;
  const gx = 5, gy = 4;
  let seed = 37;
  const grid = [];
  for (let i = 0; i < (gx + 1) * (gy + 1) * 3; i++) {
    seed = (seed * 16807) % 2147483647;
    grid.push(seed / 2147483647);
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < th; y++) {
    const fy = (y / th) * gy, y0 = Math.floor(fy), ty = smooth(fy - y0);
    for (let x = 0; x < tw; x++) {
      const fx = (x / tw) * gx, x0 = Math.floor(fx), tx = smooth(fx - x0);
      const at = (gx + 1) * (y0 * (gy + 1) * 0 + 1);
      const A = grid[y0 * (gx + 1) + x0];
      const B = grid[y0 * (gx + 1) + x0 + 1];
      const C = grid[(y0 + 1) * (gx + 1) + x0];
      const D = grid[(y0 + 1) * (gx + 1) + x0 + 1];
      const v = (A * (1 - tx) + B * tx) * (1 - ty) + (C * (1 - tx) + D * tx) * ty;
      seed = (seed * 16807) % 2147483647;
      const fine = seed / 2147483647;
      let lum = 246 + (v - 0.5) * 52 + (fine - 0.5) * 10;
      lum = Math.max(214, Math.min(255, lum));
      const i = (y * tw + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = lum;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // a few hairline cracks in the plaster
  g.globalCompositeOperation = "multiply";
  g.strokeStyle = "rgba(120,120,120,0.5)";
  for (let k = 0; k < 5; k++) {
    seed = (seed * 16807) % 2147483647;
    const x0 = (seed / 2147483647) * tw;
    seed = (seed * 16807) % 2147483647;
    const y0 = (seed / 2147483647) * th;
    g.lineWidth = 1 + (k % 2);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x0 + 40 + (k % 3) * 25, y0 + 55);
    g.stroke();
  }
  const pat = ctx.createPattern(g.canvas, "repeat");
  plasterCache.set(ctx, pat);
  return pat;
}

/* the mural that was painted over: faded scars, chalk ghosts, scratches */
const ghostCache = new WeakMap();
function ghostLayer(ctx) {
  const hit = ghostCache.get(ctx);
  if (hit) return hit;
  const g = scratch(ctx, W, H);
  let seed = 1234;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  // soft stains where the old lettering was scrubbed off
  for (let k = 0; k < 9; k++) {
    const cx = W * (0.10 + rnd() * 0.34);
    const cy = H * (0.13 + rnd() * 0.62);
    const rx = 50 + rnd() * 120, ry = 18 + rnd() * 46;
    const grd = g.createRadialGradient(cx, cy, 1, cx, cy, Math.max(rx, ry));
    grd.addColorStop(0, `rgba(74,20,14,${0.10 + rnd() * 0.10})`);
    grd.addColorStop(1, "rgba(74,20,14,0)");
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.28 + rnd() * 0.2);
    g.scale(1, ry / rx);
    g.translate(-cx, -cy);
    g.fillStyle = grd;
    g.beginPath();
    g.arc(cx, cy, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // chalk ghosts: strokes of the letters that used to be here
  g.strokeStyle = "rgba(255,240,225,0.16)";
  g.lineCap = "round";
  for (let k = 0; k < 14; k++) {
    const x0 = W * (0.06 + rnd() * 0.32);
    const y0 = H * (0.10 + rnd() * 0.66);
    g.lineWidth = 2 + rnd() * 4;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(x0 + 30 + rnd() * 60, y0 - 26 + rnd() * 52, x0 + 70 + rnd() * 90, y0 - 10 + rnd() * 30);
    g.stroke();
  }
  // scratches and flakes
  g.strokeStyle = "rgba(60,14,10,0.35)";
  for (let k = 0; k < 26; k++) {
    const x0 = W * rnd(), y0 = H * rnd();
    g.lineWidth = 0.6 + rnd() * 1.1;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x0 + (rnd() - 0.5) * 90, y0 + (rnd() - 0.5) * 26);
    g.stroke();
  }
  ghostCache.set(ctx, g.canvas);
  return g.canvas;
}

/* --- drawing ------------------------------------------------ */
const hex2rgb = (h) => {
  const v = h.replace("#", "");
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const rgb = (a, b, k) => {
  const A = hex2rgb(a), B = hex2rgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`;
};

/** one word of the phrase — the word being spoken lights up, then cools */
/* how much of a word the hand has written by now, 0…1 — one letter at a time,
   spread across the time the word is actually spoken. The clip grows from the
   right, so the joined Arabic shapes stay joined. */
const CW = new WeakMap();
function lettersIn(ctx, w, t) {
  let cw = CW.get(w);
  const chars = [...w.text];
  const n = chars.length;
  if (!cw || cw.length !== n) {
    cw = [];
    let acc = "";
    for (const ch of chars) {
      acc += ch;
      cw.push(ctx.measureText(acc).width);
    }
    CW.set(w, cw);
  }
  const full = Math.max(1, cw[n - 1]);
  const speak = Math.max(0.30, (w.t1 || w.t0 + 0.4) - w.t0);
  const step = speak / n;
  let k = 0;
  for (let i = 0; i < n; i++) {
    const e = (t - (w.t0 + i * step)) / LETTER_FADE;
    if (e <= 0) break;
    k = i + Math.min(1, e);
  }
  if (k <= 0) return 0;
  const i0 = Math.floor(k);
  const frac = k - i0;
  const base = i0 > 0 ? cw[i0 - 1] : 0;
  const next = cw[Math.min(n - 1, i0)];
  return Math.min(1, (base + (next - base) * frac) / full);
}

function inkWord(ctx, text, alpha, pat, hot, plaster) {
  const glow = Math.max(0, Math.min(1, hot));
  ctx.fillStyle = glow > 0.01 ? rgb(INK, HOT_INK, glow) : INK;
  ctx.globalAlpha = alpha;
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = SHADOW_BLUR;
  ctx.shadowOffsetX = SHADOW_DX;
  ctx.shadowOffsetY = SHADOW_DY;
  ctx.fillText(text, 0, 0);
  if (glow > 0.02) {
    // a soft breath of light around the spoken word
    ctx.shadowColor = `rgba(255,214,170,${0.55 * glow})`;
    ctx.shadowBlur = SHADOW_BLUR * 2.2;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillText(text, 0, 0);
  }
  ctx.shadowColor = "transparent";
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillText(text, 1.3, -1.0);
  if (pat) {
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = pat;
    ctx.fillText(text, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  if (plaster && PLASTER > 0.01) {
    // …and the plaster drinks it unevenly
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha * PLASTER;
    ctx.fillStyle = plaster;
    ctx.fillText(text, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = INK;
}

function inkLine(ctx, text, x, y, alpha, pat) {
  ctx.globalAlpha = alpha;
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = SHADOW_BLUR;
  ctx.shadowOffsetX = SHADOW_DX;
  ctx.shadowOffsetY = SHADOW_DY;
  ctx.fillText(text, x, y);
  // hand-painted uneven edge (no shadow on these, they sit in the ink)
  ctx.shadowColor = "transparent";
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillText(text, x + 1.4, y - 1.1);
  ctx.globalAlpha = alpha * 0.4;
  ctx.fillText(text, x - 1.2, y + 1.3);

  // plaster grain multiplied into the glyphs — brush, not print
  if (pat) {
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha * 0.6;
    ctx.fillStyle = pat;
    ctx.fillText(text, x, y);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = INK;
  }
  ctx.globalAlpha = 1;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t  seconds
 * @param {{photo:any, person:any, cues:Array, layouts:Array, dur:number}} A
 */
export function drawFrame(ctx, t, A) {
  const { photo, person, layouts = [], dur = 26 } = A;
  const cues = withHolds(A.cues || [], HOLD_MAX);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // camera: slow push-in + tilt, shaken on the beat
  const cam = camera(t, dur);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(cam.roll);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-W / 2 + cam.dx, -H / 2 + cam.dy);

  if (photo) ctx.drawImage(photo, 0, 0, W, H);
  else {
    ctx.fillStyle = "#b8352c";
    ctx.fillRect(0, 0, W, H);
  }

  const cue = cueAt(t, cues);
  const lay = cue && layouts[cue.i];

  if (lay) {
    const nextStart = cues[cue.i + 1] ? cues[cue.i + 1].start : Infinity;
    const fading = nextStart > cue.end + 0.25;           // a gap → let it fade
    const outA = fading ? Math.min(1, Math.max(0, (cue.end - t) / FADE_OUT)) : 1;
    // parallax: the paint sits slightly "in front" of the plaster, so it
    // drifts a touch faster than the photo as the camera pushes in
    const prog = Math.min(1, Math.max(0, dur > 0 ? t / dur : 0));
    const pScale = 1 + PARALLAX * prog;
    const pat = inkPattern(ctx);
    const pl = PLASTER > 0.01 ? plasterPattern(ctx) : null;
    ctx.save();
    ctx.translate(PIVOT_X, PIVOT_Y);
    ctx.scale(pScale, pScale);
    ctx.rotate(TILT);
    if (GHOST > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = Math.min(1, GHOST);
      ctx.drawImage(ghostLayer(ctx), -PIVOT_X, -PIVOT_Y, W, H);
      ctx.restore();
    }
    ctx.font = `700 ${lay.size}px WallKufi`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.direction = lay.rtl ? "rtl" : "ltr";
    ctx.fillStyle = INK;
    if (WORD_REVEAL && lay.words) {
      // each word lands with the voice, and glows while it is spoken
      for (const w of lay.words) {
        if (t < w.t0) break;
        const hot = t < w.t1 ? 1 : Math.max(0, 1 - (t - w.t1) / HOT_FADE);
        const em = w.emph ? EMPH_SCALE : 1;
        const wordCtx = () => {
          ctx.translate(w.u, w.v);
          if (em !== 1) {
            ctx.translate(w.width / 2, 0);
            ctx.scale(em, em);
            ctx.translate(-w.width / 2, 0);
          }
        };
        if (INK_SWEEP) {
          // the brush travels right → left, like the writing does
          const e = Math.min(1, (t - w.t0) / WIPE);
          const soft = LETTERS ? lettersIn(ctx, w, t) : e * e * (3 - 2 * e);
          ctx.save();
          wordCtx();
          ctx.beginPath();
          const from = w.width * (1 - soft);
          ctx.rect(from, -lay.size * 0.85, w.width - from + 3, lay.size * 1.7);
          ctx.clip();
          inkWord(ctx, w.text, outA, pat, hot, pl);
          if (WET) {
            // wet paint is darker than dry paint: the word dries over half a second
            const dry = Math.min(1, Math.max(0, (t - (w.t0 + WIPE)) / WET_FADE));
            if (dry < 0.999) {
              ctx.save();
              ctx.globalCompositeOperation = "multiply";
              ctx.globalAlpha = outA * 0.34 * (1 - dry);
              ctx.fillStyle = "rgb(206,178,160)";
              ctx.fillText(w.text, 0, 0);
              ctx.restore();
            }
          }
          ctx.restore();
          if (soft < 0.995) {
            // wet edge where the brush is right now — soft, never a hard line
            ctx.save();
            ctx.translate(w.u + from * em, w.v);
            ctx.globalCompositeOperation = "lighter";
            const g = ctx.createLinearGradient(-14, 0, 4, 0);
            g.addColorStop(0, "rgba(255,228,200,0)");
            g.addColorStop(0.75, `rgba(255,226,196,${0.34 * outA * (1 - soft)})`);
            g.addColorStop(1, "rgba(255,226,196,0)");
            ctx.fillStyle = g;
            ctx.fillRect(-14, -lay.size * 0.5, 18, lay.size);
            ctx.restore();
          }
        } else {
          const e = Math.min(1, (t - w.t0) / POP);
          const alpha = e * outA;
          const scale = 1 + 0.16 * (1 - e) * (1 - e);
          ctx.save();
          wordCtx();
          ctx.scale(scale, scale);
          inkWord(ctx, w.text, alpha, pat, hot, pl);
          ctx.restore();
        }

      }
    } else {
      lay.placed.forEach((p, k) => {
        const d = t - cue.start - k * STAGGER;
        if (d < 0) return;
        const e = Math.min(1, d / POP);
        const alpha = e * outA;
        // pop: a touch oversized, snapping back; slides out from behind him
        const scale = 1 + 0.14 * (1 - e) * (1 - e);
        const dir = p.u + ctx.measureText(p.text).width / 2 < 0 ? 1 : -1;
        ctx.save();
        ctx.translate(p.u + dir * SLIDE * (1 - e), p.v);
        ctx.scale(scale, scale);
        inkLine(ctx, p.text, 0, 0, alpha, pat);
        ctx.restore();
      });
    }
    ctx.restore();

    // bass pulse: a warm light breathing behind him
    const pulse = beatPulse(t);
    const lamp = SPOT_BASE + SPOT_PULSE * pulse;
    if (lamp > 0.004) {
      const r = W * SPOT_R * (1 + 0.06 * pulse);
      const grad = ctx.createRadialGradient(W * SPOT_CX, H * SPOT_CY, r * 0.05, W * SPOT_CX, H * SPOT_CY, r);
      grad.addColorStop(0, `rgba(255,206,164,${lamp})`);
      grad.addColorStop(0.45, `rgba(255,178,132,${lamp * 0.5})`);
      grad.addColorStop(1, "rgba(255,150,110,0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // window / foliage shadow drifts over the wall and the paint
    const gobo = goboTexture(ctx);
    const gx = Math.sin(t * 0.11) * 26 - 12;
    const gy = Math.sin(t * 0.07 + 1.1) * 16 - 8;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = GOBO_ALPHA * (0.75 + 0.25 * Math.sin(t * 0.23));
    ctx.translate(W * 0.18 + gx, H * 0.12 + gy);
    ctx.rotate(0.012 * Math.sin(t * 0.05));
    ctx.drawImage(gobo, 0, 0, W * 1.05, H * 1.05);
    ctx.restore();

    // the man stands in front of the paint
    if (person) ctx.drawImage(person, 0, 0, W, H);
  }

  ctx.restore(); // camera

  // warm light pulse on the heavy words
  const flash = flashAt(t);
  if (flash > 0.001) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const grad = ctx.createRadialGradient(W * 0.38, H * 0.22, 0, W * 0.38, H * 0.22, W * 0.95);
    grad.addColorStop(0, `rgba(255,206,165,${0.42 * flash})`);
    grad.addColorStop(0.55, `rgba(255,148,105,${0.14 * flash})`);
    grad.addColorStop(1, "rgba(255,120,80,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // slice tear + rgb fringe for a few frames
  const glitch = glitchAt(t);
  if (glitch > 0.01) {
    const buf = glitchBuf(ctx);
    const b = buf.getContext("2d");
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, W, H);
    b.drawImage(ctx.canvas, 0, 0);
    const bands = 7;
    const frame = Math.round(t * FPS);
    for (let i = 0; i < bands; i++) {
      const y0 = Math.floor((H / bands) * i);
      const h = Math.ceil(H / bands);
      const dx = (rand(frame * 7 + i) - 0.5) * 22 * glitch;
      const dy = (rand(frame * 3 + i * 5) - 0.5) * 4 * glitch;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y0, W, h);
      ctx.clip();
      ctx.drawImage(buf, dx, dy);
      if (i % 3 === 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.28 * glitch;
        ctx.drawImage(buf, dx + 7 * glitch, dy);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  // grade: a warm lift and a soft vignette, like the still was shot on film
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = `rgba(255,178,128,${WARMTH})`;
  ctx.fillRect(0, 0, W, H);
  const vig = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.34, W / 2, H * 0.46, Math.max(W, H) * 0.78);
  vig.addColorStop(0, "rgba(18,4,2,0)");
  vig.addColorStop(1, `rgba(18,4,2,${VIGNETTE})`);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // dust drifting in front of the wall (screen space: it sits between
  // the camera and the wall, so it is not glued to the photo)
  drawDust(ctx, t);

  // film grain — glues the type to the photo
  const tiles = grainTiles(ctx);
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = GRAIN_ALPHA;
  ctx.drawImage(tiles[Math.abs(Math.round(t * FPS)) % tiles.length], 0, 0, W, H);
  ctx.restore();

  // end punch: hard cut on the last beat, one cream frame, then black
  const cutAt = END_MODE === "loop" ? Infinity : dur - 0.26;
  if (t >= cutAt) {
    ctx.save();
    ctx.fillStyle = t < cutAt + 0.055 ? "#F7E3CF" : "#0a0403";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else if (t < 0.35 && END_MODE !== "loop") {
    // gentle fade in at the head only
    ctx.save();
    ctx.globalAlpha = 1 - t / 0.35;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  ctx.restore();
}

/* --- fonts -------------------------------------------------- */
export function browserFonts() {
  return { caption: (px) => `700 ${px}px WallKufi, "Noto Kufi Arabic", sans-serif` };
}
export function nodeFonts(families = {}) {
  const f = families.caption || "WallKufi";
  return { caption: (px) => `700 ${px}px ${f}` };
}
