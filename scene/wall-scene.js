/* ============================================================
   Wall quote scene — the song's lyrics painted on the red wall
   ------------------------------------------------------------
   One photo (the man leaning on the wall), the song's own audio,
   and the lyrics from scene/assets/wall.srt written where the old
   kufi mural used to be: same cream ink, same −16° slope as the
   mural, and every word nudged into free wall so no letter is cut
   by the man.

   Pure Canvas2D, no DOM: the page and the offline renderer share
   this file, so the MP4 is exactly what the browser draws.
   ============================================================ */

export const W = 1120;
export const H = 944;
export const FPS = 30;

/* the wall's own ink + a cream that reads the same on camera */
export const INK = "#EFBA98";

/* layout of the painted lettering --------------------------------- */
export const TILT = (-16 * Math.PI) / 180; // the mural's own slope
export const PIVOT_X = W / 2;
export const PIVOT_Y = 0.4 * H;          // centre line of the painted block
export const GAP = 14;                   // breathing room around a word
const SIZES = [104, 96, 90, 84, 78, 72, 66];
const CELL = 12;                         // occupancy cell in the tilted frame
const U0 = 620, U1 = 620, V0 = 520, V1 = 520;

export const FADE_IN = 0.12;
export const FADE_OUT = 0.14;
export const PAINT = 0.18;      // how long one word takes to ink in
export const STAGGER = 0.045;   // gap between words of the same line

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
    const inA = Math.min(1, (t - c.start) / FADE_IN);
    const outA = Math.min(1, (c.end - t) / FADE_OUT);
    return { ...c, i, alpha: Math.max(0, Math.min(inA, outA)) };
  }
  return null;
}

/* --- the man, as an occupancy grid in the tilted frame -------- */
const toWorld = (u, v) => {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  return [PIVOT_X + u * c - v * s, PIVOT_Y + u * s + v * c];
};

/** build the "don't paint here" grid from the person mask image */
function occupancy(ctx, mask) {
  const GU = Math.ceil((U0 + U1) / CELL);
  const GV = Math.ceil((V0 + V1) / CELL);
  if (!mask) return new Uint8Array(GU * GV);

  const off = ctx.canvas.ownerDocument
    ? ctx.canvas.ownerDocument.createElement("canvas")
    : null;
  let mctx;
  if (off) {
    off.width = W;
    off.height = H;
    mctx = off.getContext("2d");
  } else {
    // node: the renderer hands us a scratch canvas through ctx.__scratch
    mctx = ctx.__scratch(W, H);
  }
  mctx.clearRect(0, 0, W, H);
  mctx.drawImage(mask, 0, 0, W, H);
  const data = mctx.getImageData(0, 0, W, H).data;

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
  // and it has to stay inside the photo
  for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
    const [x, y] = toWorld(u, v);
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) return false;
  }
  return true;
}

/**
 * Flow one cue's words along the mural's slope: the line runs left to
 * right, and a word that would land on the man steps up or down a little
 * (still on the same slope) until it finds free wall.
 */
function flow(ctx, text, size, grid, allowWrap = false) {
  const words = text.split(/\s+/);
  ctx.font = `700 ${size}px WallKufi`;
  const gap = ctx.measureText(" ").width * 0.9;
  const widths = words.map((w) => ctx.measureText(w).width);
  const lh = size * 1.34;
  const half = size * 0.46;
  const steps = [0, -0.45, 0.45, -0.9, 0.9].map((k) => k * lh);

  const boxes = [];
  const placed = [];
  let v = 0;          // the line's current height — it stays where the last word went
  let cursor = -U0;

  for (let i = 0; i < widths.length; i++) {
    const w = widths[i];
    let done = false;
    const attempts = allowWrap ? 2 : 1;
    for (let attempt = 0; attempt < attempts && !done; attempt++) {
      for (const dy of steps) {
        const vv = v + dy;
        for (let u = Math.max(-U0, cursor); u + w <= U1; u += CELL) {
          if (!clearBox(grid, u - GAP, vv - half, u + w + GAP, vv + half)) continue;
          if (boxes.some((b) => u - GAP < b[2] && u + w + GAP > b[0] && vv - half < b[3] && vv + half > b[1])) continue;
          placed.push({ word: words[i], u, v: vv });
          boxes.push([u - GAP, vv - half, u + w + GAP, vv + half]);
          cursor = u + w + gap;
          v = vv;                    // follow the word, so the line reads on
          done = true;
          break;
        }
        if (done) break;
      }
      if (!done && allowWrap) { v += lh; cursor = -U0; }   // last resort: wrap down
    }
    if (!done) return null;
  }
  return { size, placed };
}

/**
 * Pre-compute the painted layout of every cue (once).
 * @param {CanvasRenderingContext2D} ctx  any 2D context, W×H
 * @param {Array} cues  from parseSrt()
 * @param {any} mask    the person mask image
 */
export function buildLayouts(ctx, cues, mask) {
  const grid = occupancy(ctx, mask);
  const prevFont = ctx.font;
  const out = [];
  for (const cue of cues) {
    let best = null;
    for (const size of SIZES) {
      best = flow(ctx, cue.text, size, grid, false);
      if (best) break;
    }
    // nothing fitted on one line — allow the cue to wrap
    if (!best) best = flow(ctx, cue.text, SIZES[SIZES.length - 1], grid, true);
    out.push(best);
  }
  ctx.font = prevFont;
  return out;
}

/* --- frame -------------------------------------------------- */
/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t  seconds
 * @param {{photo:any, cues:Array, layouts:Array, fonts:any, dur:number}} A
 */
export function drawFrame(ctx, t, A) {
  const { photo, cues = [], layouts = [], dur = 62 } = A;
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
  if (lay) {
    ctx.save();
    ctx.translate(PIVOT_X, PIVOT_Y);
    ctx.rotate(TILT);
    ctx.font = `700 ${lay.size}px WallKufi`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.direction = "ltr";
    ctx.fillStyle = INK;
    const outA = Math.min(1, Math.max(0, (cue.end - t) / FADE_OUT));
    lay.placed.forEach((p, k) => {
      // words ink in one after another, like a brush laying paint
      const d = t - cue.start - k * STAGGER;
      const a = Math.max(0, Math.min(1, d / PAINT)) * outA;
      if (a <= 0) return;
      const sc = 0.94 + 0.06 * Math.min(1, Math.max(0, d / PAINT));
      ctx.save();
      ctx.translate(p.u, p.v);
      ctx.scale(sc, sc);
      ctx.globalAlpha = a;
      ctx.fillText(p.word, 0, 0);
      // painted, slightly uneven edge
      ctx.globalAlpha = a * 0.55;
      ctx.fillText(p.word, 1.4, -1.1);
      ctx.globalAlpha = a * 0.4;
      ctx.fillText(p.word, -1.2, 1.3);
      ctx.restore();
    });
    ctx.restore();
  }

  // gentle fade in / out of the whole clip
  const fade = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (dur - t) / 0.6));
  if (fade < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - fade;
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
