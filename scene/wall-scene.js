/* ============================================================
   Wall quote scene — the song's lyrics painted on the red wall
   ------------------------------------------------------------
   One photo (the man leaning on the wall), the song's own audio,
   and the lyrics from scene/assets/wall.srt written where the old
   kufi mural used to be: same cream ink, same −16° slope as the
   mural, and the words moving around the man instead of being
   cut by him.

   Three treatments keep the rhythm alive:
     FLOW    – words run along the mural's slope, stepping over him
     BIG     – a punch line blown up behind his body
     CLUSTER – a fast line of small words bunched around him

   Pure Canvas2D, no DOM: the page and the offline renderer share
   this file, so the MP4 is exactly what the browser draws.
   ============================================================ */

export const W = 1120;
export const H = 944;
export const FPS = 30;

/* the wall's own ink + a cream that reads the same on camera */
export const INK = "#EFBA98";
export const SHADOW = "rgba(70,8,5,0.75)"; // soft shadow, light comes from lower left
export const SHADOW_BLUR = 12;
export const SHADOW_DX = 17;
export const SHADOW_DY = -12;

/* layout of the painted lettering --------------------------------- */
export const TILT = (-16 * Math.PI) / 180; // the mural's own slope
export const PIVOT_X = W / 2;
export const PIVOT_Y = 0.4 * H;

const GAP = 14;        // breathing room around a flowed word
const GAP_CLUSTER = 7;
const CELL = 12;       // occupancy cell in the tilted frame
const U0 = 620, U1 = 620, V0 = 520, V1 = 520;

/* the wall/floor line in the photo — nothing is painted on the carpet */
const floorY = (x) => 580 + 0.28 * x;

/* timing ---------------------------------------------------------- */
export const FADE_OUT = 0.14;
export const POP = 0.1;        // one word pops in over 100 ms
export const STAGGER = 0.03;   // words follow each other by 30 ms
export const SLIDE = 26;       // how far a word slides out from behind him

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

/** the cue visible at `t`, with its fade alpha (null when none) */
export function cueAt(t, cues) {
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (t < c.start || t >= c.end) continue;
    return { ...c, i, alpha: 1 };
  }
  return null;
}

/* --- the man ------------------------------------------------- */
const toWorld = (u, v) => {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  return [PIVOT_X + u * c - v * s, PIVOT_Y + u * s + v * c];
};

const scratch = (ctx, w, h) => {
  if (ctx.__scratch) return ctx.__scratch(w, h);
  const doc = ctx.canvas.ownerDocument || document;
  const c = doc.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
};

/** the photo's pixels where the man is — drawn back on top of big type */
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

/** build the "don't paint here" grid from the person mask */
function occupancy(ctx, mask) {
  const GU = Math.ceil((U0 + U1) / CELL);
  const GV = Math.ceil((V0 + V1) / CELL);
  if (!mask) return new Uint8Array(GU * GV);
  const m = scratch(ctx, W, H);
  m.clearRect(0, 0, W, H);
  m.drawImage(mask, 0, 0, W, H);
  const data = m.getImageData(0, 0, W, H).data;
  const grid = new Uint8Array(GU * GV);
  for (let j = 0; j < GV; j++) {
    const v = -V0 + (j + 0.5) * CELL;
    for (let i = 0; i < GU; i++) {
      const u = -U0 + (i + 0.5) * CELL;
      const [x, y] = toWorld(u, v);
      if (x < 0 || y < 0 || x >= W || y >= H) { grid[j * GU + i] = 1; continue; }
      if (data[((y | 0) * W + (x | 0)) * 4 + 3] > 60) grid[j * GU + i] = 1;
    }
  }
  return grid;
}

function clearBox(grid, u0, v0, u1, v1) {
  const GU = Math.ceil((U0 + U1) / CELL);
  for (let v = v0; v <= v1; v += CELL * 0.5) {
    const j = Math.floor((v + V0) / CELL);
    for (let u = u0; u <= u1; u += CELL * 0.5) {
      const i = Math.floor((u + U0) / CELL);
      if (i < 0 || j < 0 || i >= GU || j * GU + i >= grid.length) return false;
      if (grid[j * GU + i]) return false;
    }
  }
  // inside the photo, and above the carpet
  for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
    const [x, y] = toWorld(u, v);
    if (x < 8 || x > W - 8 || y < 8) return false;
    if (y > floorY(x) - 10) return false;
  }
  return true;
}

/* --- layouts ------------------------------------------------ */
/**
 * Flow one cue along the mural's slope: the line runs left to right and
 * a word that would land on the man steps up or down until it finds free
 * wall, then the rest of the line follows it.
 */
function flow(ctx, cue, size, grid, gap) {
  const words = cue.text.split(/\s+/);
  ctx.font = `700 ${size}px WallKufi`;
  const space = ctx.measureText(" ").width * 0.9;
  const widths = words.map((w) => ctx.measureText(w).width);
  const lh = size * 1.34;
  const half = size * 0.46;
  const steps = [0, -0.45, 0.45, -0.9, 0.9].map((k) => k * lh);

  const boxes = [];
  const placed = [];
  let v = 0;
  let cursor = -U0;

  for (let i = 0; i < widths.length; i++) {
    const w = widths[i];
    let done = false;
    for (const dy of steps) {
      const vv = v + dy;
      for (let u = Math.max(-U0, cursor); u + w <= U1; u += CELL) {
        if (!clearBox(grid, u - gap, vv - half, u + w + gap, vv + half)) continue;
        if (boxes.some((b) => u - gap < b[2] && u + w + gap > b[0] && vv - half < b[3] && vv + half > b[1])) continue;
        placed.push({ word: words[i], u, v: vv });
        boxes.push([u - gap, vv - half, u + w + gap, vv + half]);
        cursor = u + w + space;
        v = vv;
        done = true;
        break;
      }
      if (done) break;
    }
    if (!done) return null;
  }
  return { mood: gap < GAP ? "cluster" : "flow", size, placed };
}

/** a punch line, blown up and sitting behind his body */
function big(ctx, cue) {
  const words = cue.text.split(/\s+/);
  let size = 210;
  ctx.font = `700 ${size}px WallKufi`;
  const w = ctx.measureText(cue.text).width;
  const maxW = W * 0.88;
  if (w > maxW) size = Math.floor((size * maxW) / w);
  ctx.font = `700 ${size}px WallKufi`;
  return {
    mood: "big",
    size,
    placed: [{ word: cue.text, u: -ctx.measureText(cue.text).width / 2, v: 0, behind: true }],
  };
}

/**
 * Pre-compute the painted layout of every cue (once).
 * @param {CanvasRenderingContext2D} ctx  any 2D context, W×H
 * @param {Array} cues  from parseSrt()
 * @param {any} mask    the man mask image
 */
export function buildLayouts(ctx, cues, mask) {
  const grid = occupancy(ctx, mask);
  const out = [];
  for (const cue of cues) {
    const words = cue.text.trim().split(/\s+/);
    let lay = null;

    // short, punchy lines get the big treatment behind him
    if (words.length <= 2) lay = big(ctx, cue);

    if (!lay) {
      const sizes = words.length >= 4 ? [90, 84, 78, 72, 66, 60, 54] : [104, 96, 90, 84, 78, 72, 66];
      const gap = words.length >= 4 ? GAP_CLUSTER : GAP;
      for (const size of sizes) {
        lay = flow(ctx, cue, size, grid, gap);
        if (lay) break;
      }
    }
    out.push(lay);
  }
  return out;
}

/* --- drawing ------------------------------------------------ */
function inkWord(ctx, word, x, y, px, alpha) {
  ctx.globalAlpha = alpha;
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = SHADOW_BLUR * px;
  ctx.shadowOffsetX = SHADOW_DX * px;
  ctx.shadowOffsetY = SHADOW_DY * px;
  ctx.fillText(word, x, y);
  // hand-painted uneven edge (no shadow on these, they sit in the ink)
  ctx.shadowColor = "transparent";
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillText(word, x + 1.4 * px, y - 1.1 * px);
  ctx.globalAlpha = alpha * 0.4;
  ctx.fillText(word, x - 1.2 * px, y + 1.3 * px);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t  seconds
 * @param {{photo:any, person:any, cues:Array, layouts:Array, dur:number}} A
 */
export function drawFrame(ctx, t, A) {
  const { photo, person, cues = [], layouts = [], dur = 26 } = A;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (photo) ctx.drawImage(photo, 0, 0, W, H);
  else {
    ctx.fillStyle = "#b8352c";
    ctx.fillRect(0, 0, W, H);
  }

  const cue = cueAt(t, cues);
  const lay = cue && layouts[cue.i];
  let drewBehind = false;

  if (lay) {
    const outA = Math.min(1, Math.max(0, (cue.end - t) / FADE_OUT));
    const paint = (px) => {
      ctx.save();
      ctx.translate(PIVOT_X, PIVOT_Y);
      ctx.rotate(TILT);
      ctx.font = `700 ${lay.size}px WallKufi`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.direction = "ltr";
      ctx.fillStyle = INK;
      lay.placed.forEach((p, k) => {
        const d = t - cue.start - k * STAGGER;
        if (d < 0) return;
        const e = Math.min(1, d / POP);
        const alpha = e * outA;
        // pop: a touch oversized, snapping back; slides out from behind him
        const scale = 1 + 0.16 * (1 - e) * (1 - e);
        const dir = p.u + ctx.measureText(p.word).width / 2 < 0 ? 1 : -1;
        const slide = dir * SLIDE * (1 - e) * px;
        ctx.save();
        ctx.translate(p.u + slide, p.v);
        ctx.scale(scale, scale);
        inkWord(ctx, p.word, 0, 0, px, alpha);
        ctx.restore();
      });
      ctx.restore();
    };

    if (lay.mood === "big" && person) {
      paint(1);                       // huge type first…
      ctx.drawImage(person, 0, 0, W, H); // …then the man stands in front of it
      drewBehind = true;
    } else paint(1);
  }

  // gentle fade in / out of the whole clip
  const fade = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (dur - t) / 0.5));
  if (fade < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - fade;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  ctx.restore();
  return drewBehind;
}

/* --- fonts -------------------------------------------------- */
export function browserFonts() {
  return { caption: (px) => `700 ${px}px WallKufi, "Noto Kufi Arabic", sans-serif` };
}
export function nodeFonts(families = {}) {
  const f = families.caption || "WallKufi";
  return { caption: (px) => `700 ${px}px ${f}` };
}
