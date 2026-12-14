import { useEffect, useRef, useState } from "react";
import CvPage from "./CvPage";
import { PrintIcon } from "./Icons";
import "./cv.css";

const A4_HEIGHT_PX = (297 / 25.4) * 96; // 1122.5
const A4_WIDTH_PX = (210 / 25.4) * 96; // 793.7

const ACCENTS = [
  { id: "teal", color: "#0f7268", label: "أخضر طبي" },
  { id: "navy", color: "#23557f", label: "كحلي" },
  { id: "plum", color: "#8c2f4d", label: "نبيتي" },
  { id: "graphite", color: "#3f4a52", label: "رمادي" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];

export default function CvApp() {
  const [accent, setAccent] = useState<AccentId>("teal");
  const [scale, setScale] = useState(1);
  const contentRef = useRef<HTMLDivElement>(null);

  /* Fit the sheet on exactly one A4 page by optically scaling typography. */
  useEffect(() => {
    let frame = 0;

    const fit = () => {
      const el = contentRef.current;
      if (!el) return;
      const steps = [1, 0.985, 0.97, 0.955, 0.94, 0.925, 0.91, 0.895, 0.88, 0.865, 0.85, 0.835, 0.82, 0.805];
      let chosen = steps[steps.length - 1];
      for (const s of steps) {
        el.style.setProperty("--fs", String(s));
        if (el.offsetHeight <= A4_HEIGHT_PX) {
          chosen = s;
          break;
        }
      }
      el.style.setProperty("--fs", String(chosen));
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        fit();
      });
    };

    fit();
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => undefined);

    const ro = new ResizeObserver(schedule);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  /* Scale the whole sheet down on narrow screens (never up). */
  useEffect(() => {
    const resize = () => {
      const available = Math.min(window.innerWidth - 24, A4_WIDTH_PX);
      setScale(Math.max(0.32, Math.min(1, available / A4_WIDTH_PX)));
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  return (
    <div className="cv-root" data-accent={accent}>
      <div className="cv-stage">
        <div
          className="cv-scale-box"
          style={{
            width: A4_WIDTH_PX * scale,
            height: A4_HEIGHT_PX * scale,
            position: "relative",
          }}
        >
          <div
            className="cv-scaler"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <CvPage innerRef={contentRef} />
          </div>
        </div>
      </div>

      <div className="cv-toolbar" role="toolbar" aria-label="خيارات التصميم">
        <span className="tb-label">لون التصميم</span>
        <div className="swatches">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              title={a.label}
              aria-label={a.label}
              aria-pressed={accent === a.id}
              className={`swatch${accent === a.id ? " is-active" : ""}`}
              style={{ background: a.color }}
              onClick={() => setAccent(a.id)}
            />
          ))}
        </div>
        <span className="tb-divider" />
        <button type="button" className="tb-btn" onClick={() => window.print()}>
          <PrintIcon />
          طباعة / حفظ PDF
        </button>
      </div>
    </div>
  );
}
