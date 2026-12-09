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
export const BOKEH = Array.from({ length: 22 }, () => ({
  x: lerp(-0.05, 1.05, rand()) * W,
  y: lerp(0.34, 0.50, rand() * rand() + rand() * 0.3) * H,
  r: lerp(1.5, 6.5, rand() * rand() + 0.15),
  a: lerp(0.03, 0.14, rand()),
  ph: rand() * TAU,
  sp: lerp(0.5, 1.9, rand()),
}));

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

/** TikTok-ish note mark, drawn with the brand colours fringed */
function drawNoteMark(ctx, x, y, size, alpha) {
  const path = () => {
    ctx.beginPath();
    // stem + flag
    ctx.moveTo(x + 0.34 * size, y + 0.10 * size);
    ctx.bezierCurveTo(x + 0.34 * size, y + 0.02 * size, x + 0.62 * size, y + 0.0 * size, x + 0.70 * size, y + 0.06 * size);
    ctx.bezierCurveTo(x + 0.93 * size, y + 0.16 * size, x + 0.98 * size, y + 0.30 * size, x + 0.96 * size, y + 0.44 * size);
    ctx.bezierCurveTo(x + 0.86 * size, y + 0.33 * size, x + 0.74 * size, y + 0.28 * size, x + 0.64 * size, y + 0.28 * size);
    ctx.lineTo(x + 0.64 * size, y + 0.73 * size);
    ctx.lineTo(x + 0.34 * size, y + 0.73 * size);
    ctx.closePath();
    // the head of the note
    ctx.moveTo(x + 0.34 * size + 0.19 * size, y + 0.73 * size);
    ctx.arc(x + 0.34 * size, y + 0.73 * size, 0.19 * size, 0, TAU);
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  const fringe = [
    ["#25f4ee", -0.045, -0.03],
    ["#fe2c55", 0.045, 0.03],
    ["#ffffff", 0, 0],
  ];
  for (const [color, dx, dy] of fringe) {
    ctx.save();
    ctx.translate(dx * size, dy * size);
    ctx.fillStyle = color;
    path();
    ctx.fill();
    ctx.restore();
  }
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

export function plateTransform(t, dur = DUR) {
  const p = clamp(t / dur, 0, 1);
  const zoom = 1.1 * (1 + 0.04 * smooth(0, 1, p));
  const swayX = 2.6 * Math.sin(t * 0.55) + 1.1 * Math.sin(t * 1.7 + 1.3);
  const swayY = 2.0 * Math.sin(t * 0.42 + 0.7) + 0.9 * Math.sin(t * 1.3 + 2.1);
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
    handle = DEFAULT_HANDLE,
    brand = "HAGER",
    showWatermark = true,
    showSteam = true,
    showGrain = true,
  } = A;
  if (!plate) return;

  const dur = A.dur || durationFor(captions.length, A.times);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#080d0c";
  ctx.fillRect(0, 0, W, H);

  /* ---------- 1. photo plate ---------- */
  const p = plateTransform(t, dur);
  ctx.drawImage(plate, p.x, p.y, p.w, p.h);

  /* ---------- 2. warm horizon glow ---------- */
  const glow = ctx.createRadialGradient(W * 0.62, H * 0.335, 10, W * 0.62, H * 0.335, W * 0.55);
  glow.addColorStop(0, "rgba(255,178,96,0.16)");
  glow.addColorStop(0.45, "rgba(255,140,70,0.06)");
  glow.addColorStop(1, "rgba(255,120,60,0)");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  /* ---------- 3. bokeh glints ---------- */
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const b of BOKEH) {
    const pulse = 0.55 + 0.45 * Math.sin(t * b.sp + b.ph);
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 3.2);
    g.addColorStop(0, `rgba(255,214,158,${(b.a * pulse).toFixed(3)})`);
    g.addColorStop(0.4, `rgba(255,196,132,${(b.a * pulse * 0.35).toFixed(3)})`);
    g.addColorStop(1, "rgba(255,180,120,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 3.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  /* ---------- 4. grade: teal shadows, warm horizon ---------- */
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  const grade = ctx.createLinearGradient(0, 0, 0, H);
  grade.addColorStop(0, "rgba(30,104,98,0.85)");
  grade.addColorStop(0.30, "rgba(58,132,120,0.55)");
  grade.addColorStop(0.36, "rgba(255,160,86,0.75)");
  grade.addColorStop(0.46, "rgba(120,150,120,0.35)");
  grade.addColorStop(0.72, "rgba(24,86,88,0.55)");
  grade.addColorStop(1, "rgba(10,30,32,0.75)");
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, W, H);

  ctx.globalCompositeOperation = "multiply";
  const lift = ctx.createLinearGradient(0, H * 0.45, 0, H);
  lift.addColorStop(0, "rgba(255,255,255,1)");
  lift.addColorStop(0.55, "rgba(232,240,236,1)");
  lift.addColorStop(1, "rgba(150,170,166,1)");
  ctx.fillStyle = lift;
  ctx.fillRect(0, H * 0.45, W, H * 0.55);

  // cool the top of the sky only – keeps the sunset band warm
  ctx.globalCompositeOperation = "soft-light";
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.34);
  sky.addColorStop(0, "rgba(18,86,92,0.85)");
  sky.addColorStop(1, "rgba(18,86,92,0)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H * 0.34);
  ctx.restore();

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
  vig.addColorStop(0.6, "rgba(4,10,10,0.22)");
  vig.addColorStop(1, "rgba(2,6,6,0.62)");
  ctx.save();
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  /* ---------- 8. captions ---------- */
  const active = captionAt(t, captions, A.times);
  const CAP_Y = 612;
  for (const c of active) {
    ctx.save();
    ctx.globalAlpha = c.alpha;
    if (c.blur > 0.2) ctx.filter = `blur(${c.blur.toFixed(2)}px)`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.97)";

    // fit long lines
    let size = 52;
    ctx.font = fonts.caption(size);
    let w = ctx.measureText(c.text).width;
    if (w > 560) {
      size = Math.max(34, Math.floor((size * 560) / w));
      ctx.font = fonts.caption(size);
      w = ctx.measureText(c.text).width;
    }

    ctx.translate(W / 2, CAP_Y + c.dy);
    ctx.scale(c.scale, c.scale);
    ctx.translate(-W / 2, -CAP_Y);

    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 13;
    ctx.shadowOffsetY = 3;
    ctx.fillText(c.text, W / 2, CAP_Y);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    /* brand line + flourish under the caption */
    const bAlpha = clamp(c.alpha * 1.15, 0, 1);
    ctx.globalAlpha = bAlpha;
    ctx.fillStyle = "rgba(240,246,242,0.92)";
    ctx.font = fonts.brand;
    ctx.textBaseline = "middle";
    drawTracked(ctx, String(brand).toUpperCase(), W / 2, CAP_Y + 44, 10.5, "center");

    const lineGrad = ctx.createLinearGradient(W / 2 - 170, 0, W / 2 + 170, 0);
    lineGrad.addColorStop(0, "rgba(255,255,255,0)");
    lineGrad.addColorStop(0.5, `rgba(255,255,255,${(0.34 * bAlpha).toFixed(3)})`);
    lineGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(W / 2 - 170, CAP_Y + 58, 340, 1);
    drawFlourish(ctx, W / 2, CAP_Y + 70, 1.15, bAlpha * 0.85);
    ctx.restore();
  }

  /* ---------- 9. TikTok-style watermark ---------- */
  if (showWatermark) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawNoteMark(ctx, W - 116, H * 0.775, 34, 0.9);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = fonts.wordmark;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 10;
    ctx.fillText("TikTok", W - 78, H * 0.775 + 46);
    ctx.font = fonts.handle;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.shadowBlur = 6;
    ctx.fillText("@" + handle, W - 78, H * 0.775 + 70);
    ctx.restore();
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
    scrim.addColorStop(0, "rgba(4,12,12,0.18)");
    scrim.addColorStop(1, "rgba(3,9,9,0.78)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.font = fonts.big;
    drawTracked(ctx, String(brand).toUpperCase(), W / 2, H * 0.45, 12, "center");

    ctx.shadowBlur = 0;
    const lg = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)");
    lg.addColorStop(0.5, "rgba(255,255,255,0.4)");
    lg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(W / 2 - 140, H * 0.486, 280, 1);

    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.font = fonts.caption(24);
    ctx.fillText("قراءة فنجان", W / 2, H * 0.515);
    drawFlourish(ctx, W / 2, H * 0.543, 1.25, 0.8);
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
    brand: '400 14px Cairo, Tahoma, sans-serif',
    big: '700 44px Cairo, Tahoma, sans-serif',
    wordmark: '700 21px Cairo, Tahoma, sans-serif',
    handle: '400 15px Cairo, Tahoma, sans-serif',
  };
}

export function nodeFonts(families = {}) {
  const cap = families.caption || "Cairo800";
  const ui = families.ui || "CairoUi";
  const uiBold = families.uiBold || "CairoUiBold";
  return {
    caption: (px) => `${px}px ${cap}`,
    brand: `14px ${ui}`,
    big: `44px ${uiBold}`,
    wordmark: `21px ${uiBold}`,
    handle: `15px ${ui}`,
  };
}
