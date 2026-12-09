/* ============================================================
   Wall quote scene — "Mo' money" edit
   ------------------------------------------------------------
   One photo (the man leaning on the red wall), the song's audio
   track, and the lyrics from scene/assets/wall.srt drawn where the
   painted lettering used to be: same cream colour, same stencil
   kufi face.

   Pure Canvas2D, no DOM: the page and the offline renderer share
   this file, so the MP4 is exactly what the browser draws.
   ============================================================ */

export const W = 1120;
export const H = 944;
export const FPS = 30;

/* the wall's own ink + a cream that reads the same on camera */
export const INK = "#EFBA98";
/* The painted block that was on the wall (left of the man) is the
   caption panel: the words are laid out where the kufi used to be,
   large, left-aligned, up to three lines — one painted block per cue. */
export const CAP_X = 0.045;     // left edge of the panel (× W)
export const CAP_W = 0.375;     // widest a line may get (× W)
export const CAP_Y = 0.36;      // centre line of the block (× H)
export const CAP_MAX = 132;     // base type size (auto-shrinks to fit)
export const CAP_LINES = 3;     // max lines per cue
export const FADE_IN = 0.12;
export const FADE_OUT = 0.14;

/* --- SRT ---------------------------------------------------- */
const toSeconds = (stamp) => {
  const m = stamp.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return NaN;
  return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
};

/** "1\n00:00:44,160 --> 00:00:44,810\nMo' money," → [{start,end,text}] */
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
    const text = lines
      .slice(ti + 1)
      .join(" ")
      .trim();
    if (!text) continue;
    cues.push({ start, end: Number.isFinite(end) ? end : start + 1, text });
  }
  return cues.sort((x, y) => x.start - y.start);
}

/** the line visible at `t`, with its fade alpha (null when none) */
export function cueAt(t, cues) {
  for (const c of cues) {
    if (t < c.start || t >= c.end) continue;
    const inA = Math.min(1, (t - c.start) / FADE_IN);
    const outA = Math.min(1, (c.end - t) / FADE_OUT);
    return { ...c, alpha: Math.max(0, Math.min(inA, outA)) };
  }
  return null;
}

/* --- frame -------------------------------------------------- */
/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t  seconds
 * @param {{photo:any, cues:Array, fonts:{caption:(px:number)=>string},
 *          dur:number, showGrain?:boolean}} A
 */
export function drawFrame(ctx, t, A) {
  const { photo, cues = [], fonts, dur = 62 } = A;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (photo) ctx.drawImage(photo, 0, 0, W, H);
  else {
    ctx.fillStyle = "#b8352c";
    ctx.fillRect(0, 0, W, H);
  }

  const cue = cueAt(t, cues);
  if (cue) drawCaption(ctx, cue, fonts);

  // gentle fade in / out of the whole clip
  const fade =
    Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (dur - t) / 0.6));
  if (fade < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - fade;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  ctx.restore();
}

/* --- caption ------------------------------------------------ */
/** greedy word wrap at `maxW` with the font that is already set */
function wrapWords(ctx, text, maxW) {
  const lines = [];
  let cur = "";
  for (const word of text.split(/\s+/)) {
    const next = cur ? cur + " " + word : word;
    if (!cur || ctx.measureText(next).width <= maxW) cur = next;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** biggest type size (≤ CAP_MAX) that fits the cue in CAP_LINES lines */
function fitLines(ctx, text, fonts) {
  const maxW = W * CAP_W;
  for (let size = CAP_MAX; size >= 44; size -= 2) {
    ctx.font = fonts.caption(size);
    const lines = wrapWords(ctx, text, maxW);
    if (lines.length <= CAP_LINES && lines.every((l) => ctx.measureText(l).width <= maxW))
      return { size, lines };
  }
  ctx.font = fonts.caption(44);
  return { size: 44, lines: wrapWords(ctx, text, maxW) };
}

/** one cue, painted on the wall like the lettering it replaces */
export function drawCaption(ctx, cue, fonts) {
  const { size, lines } = fitLines(ctx, cue.text, fonts);
  const lh = size * 1.26;
  const top = H * CAP_Y - (lines.length * lh) / 2;
  const x = W * CAP_X;

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.direction = "ltr";
  ctx.fillStyle = INK;
  lines.forEach((line, i) => {
    const y = top + lh * i + lh / 2;
    ctx.globalAlpha = cue.alpha;
    ctx.fillText(line, x, y);
    // uneven, hand-painted edge
    ctx.globalAlpha = cue.alpha * 0.55;
    ctx.fillText(line, x + 1.4, y - 1.1);
    ctx.globalAlpha = cue.alpha * 0.4;
    ctx.fillText(line, x - 1.2, y + 1.3);
  });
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
