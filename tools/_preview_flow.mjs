/* preview: text flows around the man along the mural's slope */
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import { writeFile } from "node:fs/promises";

GlobalFonts.registerFromPath("scene/assets/fonts/wall-kufi-700.woff2", "WallKufi");

const W = 1120, H = 944, INK = "#EFBA98";
const TILT = -16 * Math.PI / 180;
const PX = W / 2, PY = 0.40 * H;

const photo = await loadImage("scene/assets/wall-clean.jpg");
const personA = await loadImage("/tmp/personmask_a.png");

/* person mask in pixels */
const mc = createCanvas(W, H), mx = mc.getContext("2d");
mx.drawImage(personA, 0, 0, W, H);
const pd = mx.getImageData(0, 0, W, H).data;
const solid = (x, y) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return true;
  return pd[((y | 0) * W + (x | 0)) * 4 + 3] > 60;
};

/* world ← local (rotated text frame) */
const toWorld = (u, v) => {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  return [PX + u * c - v * s, PY + u * s + v * c];
};

/* local occupancy: cell grid over u∈[-U0,U1], v∈[-V0,V1] */
const M = 14;   // breathing room around each word
const CELL = 12, U0 = 620, U1 = 620, V0 = 520, V1 = 520;
const GU = Math.ceil((U0 + U1) / CELL), GV = Math.ceil((V0 + V1) / CELL);
const occ = new Uint8Array(GU * GV);
for (let j = 0; j < GV; j++) {
  const v = -V0 + (j + 0.5) * CELL;
  for (let i = 0; i < GU; i++) {
    const u = -U0 + (i + 0.5) * CELL;
    const [x, y] = toWorld(u, v);
    occ[j * GU + i] = solid(x, y) ? 1 : 0;
  }
}
const cellAt = (u, v) => {
  const i = Math.floor((u + U0) / CELL), j = Math.floor((v + V0) / CELL);
  if (i < 0 || j < 0 || i >= GU || j >= GV) return 1;
  return occ[j * GU + i];
};
/** is this local box clear of the man and inside the photo? */
const fits = (u0, v0, u1, v1) => {
  for (let v = v0; v <= v1; v += CELL * 0.5)
    for (let u = u0; u <= u1; u += CELL * 0.5) if (cellAt(u, v)) return false;
  const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => toWorld(u, v));
  for (const [x, y] of pts) if (x < 8 || x > W - 8 || y < 8 || y > H - 8) return false;
  return true;
};

function wrapWords(ctx, text, maxW) {
  const out = []; let cur = "";
  for (const w of text.split(/\s+/)) {
    const t = cur ? cur + " " + w : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  return out;
}

/** flow the words into free space, band by band, in reading order */
function flow(ctx, text, o) {
  const words = text.split(/\s+/);
  ctx.font = `700 ${o.size}px WallKufi`;
  const gap = ctx.measureText(" ").width * 0.9;
  const ws = words.map((w) => ctx.measureText(w).width);
  const lh = o.size * 1.32;
  const boxes = [];
  const placed = [];
  let band = 0;
  let cursor = null, v = 0;
  const bands = [];
  for (let k = 0; k < o.bands; k++) bands.push((k - (o.bands - 1) / 2) * lh);

  const nextBand = () => {
    if (band >= bands.length) return false;
    v = bands[band++];
    cursor = -U0 - 999;                   // start scanning from the far left
    return true;
  };
  nextBand();

  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    const half = o.size * 0.46;
    let spot = null;
    // scan the band for the first clear slot after the cursor
    for (let u = Math.max(-U0, cursor + gap); u + w <= U1; u += CELL) {
      if (!fits(u - M, v - half, u + w + M, v + half)) continue;
      if (boxes.some((b) => u - M < b[2] && u + w + M > b[0] && v - half < b[3] && v + half > b[1])) continue;
      spot = u; break;
    }
    if (spot === null) {
      // try the next band
      let ok = false;
      while (!ok && nextBand()) {
        for (let u = -U0; u + w <= U1; u += CELL) {
          if (!fits(u - M, v - half, u + w + M, v + half)) continue;
          if (boxes.some((b) => u - M < b[2] && u + w + M > b[0] && v - half < b[3] && v + half > b[1])) continue;
          spot = u; ok = true; break;
        }
      }
      if (!ok) return null;
    }
    placed.push({ word: words[i], u: spot, v });
    boxes.push([spot - 4, v - half, spot + w + 4, v + half]);
    cursor = spot + w;
  }
  return { size: o.size, placed };
}

function solve(ctx, text, o) {
  for (const size of o.sizes) {
    for (const bands of o.bandCounts) {
      const r = flow(ctx, text, { ...o, size, bands });
      if (r) return r;
    }
  }
  return null;
}

function draw(ctx, lay) {
  const layer = createCanvas(W, H), lx = layer.getContext("2d");
  lx.save();
  lx.translate(PX, PY);
  lx.rotate(TILT);
  lx.font = `700 ${lay.size}px WallKufi`;
  lx.textAlign = "left";
  lx.textBaseline = "middle";
  lx.fillStyle = INK;
  for (const p of lay.placed) {
    lx.globalAlpha = 1; lx.fillText(p.word, p.u, p.v);
    lx.globalAlpha = 0.55; lx.fillText(p.word, p.u + 1.4, p.v - 1.1);
    lx.globalAlpha = 0.4; lx.fillText(p.word, p.u - 1.2, p.v + 1.3);
  }
  lx.restore();
  ctx.drawImage(layer, 0, 0);
}

const CUES = process.env.CUES
  ? process.env.CUES.split("|")
  : ["everybody dies", "is 'bout to be a", "Baccarat glasses", "scream welcome"];
const OPTS = { sizes: [104, 96, 90, 84, 78, 72, 66], bandCounts: [3, 2, 4] };

const cols = 2, rows = Math.ceil(CUES.length / cols);
const canvas = createCanvas(W * cols, H * rows);
const ctx = canvas.getContext("2d");
const log = [];
CUES.forEach((text, i) => {
  const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
  ctx.save(); ctx.translate(ox, oy);
  ctx.drawImage(photo, 0, 0, W, H);
  const lay = solve(ctx, text, OPTS);
  if (lay) draw(ctx, lay);
  ctx.restore();
  log.push(`${text} → ${lay ? lay.size + "px" : "FAILED"}`);
});
await writeFile("/tmp/flow_prev.png", canvas.toBuffer("image/png"));
console.log(log.join("\n"));
