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
export const CAP_Y = 0.145;     // centre line of the caption band (× H)
export const CAP_MAXW = 0.86;   // widest a line may get (× W)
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
  if (cue) {
    let size = 110;
    ctx.font = fonts.caption(size);
    let w = ctx.measureText(cue.text).width;
    const maxW = W * CAP_MAXW;
    if (w > maxW) {
      size = Math.max(46, Math.floor((size * maxW) / w));
      ctx.font = fonts.caption(size);
      w = ctx.measureText(cue.text).width;
    }

    ctx.save();
    ctx.globalAlpha = cue.alpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "ltr";
    ctx.fillStyle = INK;
    // painted, slightly uneven edge
    ctx.fillText(cue.text, W / 2, H * CAP_Y);
    ctx.globalAlpha = cue.alpha * 0.55;
    ctx.fillText(cue.text, W / 2 + 1.4, H * CAP_Y - 1.1);
    ctx.globalAlpha = cue.alpha * 0.4;
    ctx.fillText(cue.text, W / 2 - 1.2, H * CAP_Y + 1.3);
    ctx.restore();
  }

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

/* --- fonts -------------------------------------------------- */
export function browserFonts() {
  return { caption: (px) => `700 ${px}px WallKufi, "Noto Kufi Arabic", sans-serif` };
}
export function nodeFonts(families = {}) {
  const f = families.caption || "WallKufi";
  return { caption: (px) => `700 ${px}px ${f}` };
}
