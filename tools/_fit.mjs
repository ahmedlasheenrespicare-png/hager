import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { readFile } from "node:fs/promises";
GlobalFonts.registerFromPath("scene/assets/fonts/wall-kufi-700.woff2", "WallKufi");
const W = 1120, H = 944, TILT = -16 * Math.PI / 180, PX = W / 2, PY = 0.44 * H;
const src = await readFile("scene/assets/wall.srt", "utf8");
const cues = src.replace(/\r/g, "").split(/\n\s*\n/).map((b) => {
  const l = b.split("\n").filter(Boolean);
  const ti = l.findIndex((x) => x.includes("-->"));
  return l.slice(ti + 1).join(" ").trim();
}).filter(Boolean);
const ctx = createCanvas(W, H).getContext("2d");
function wrap(text, maxW) {
  const out = []; let cur = "";
  for (const w of text.split(/\s+/)) {
    const t = cur ? cur + " " + w : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  return out;
}
for (const S of [172, 150, 132, 120, 112, 104, 96, 88]) {
  const lh = S * 1.3, maxW = W * 0.78;
  let worst = 0, lines = 0;
  for (const c of cues) {
    ctx.font = `700 ${S}px WallKufi`;
    const ls = wrap(c, maxW);
    lines = Math.max(lines, ls.length);
    const h = ls.length * lh;
    const w = Math.max(...ls.map((l) => ctx.measureText(l).width));
    // rotated bbox of the block
    const hw = w / 2, hh = h / 2;
    const c16 = Math.cos(TILT), s16 = Math.sin(TILT);
    const xs = [], ys = [];
    for (const [x, y] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
      xs.push(PX + x * c16 - y * s16);
      ys.push(PY + x * s16 + y * c16);
    }
    const over = Math.max(0, 8 - Math.min(...xs), Math.max(...xs) - (W - 8), 8 - Math.min(...ys), Math.max(...ys) - (H - 8));
    worst = Math.max(worst, over);
  }
  console.log(`size ${S}: maxLines ${lines}, worst overflow ${worst.toFixed(0)}px`);
}
