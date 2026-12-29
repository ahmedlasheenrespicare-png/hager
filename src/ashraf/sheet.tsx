import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

const A4_W = (210 / 25.4) * 96; // 793.7px

/** Shrinks typography (via --fs) until a page's content fits its A4 sheet. */
export function useFitPage(ref: RefObject<HTMLDivElement | null>, min = 0.82) {
  useEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      const steps: number[] = [];
      for (let s = 1; s > min + 1e-9; s -= 0.02) steps.push(Number(s.toFixed(2)));
      steps.push(min);
      let chosen = steps[steps.length - 1];
      for (const s of steps) {
        el.style.setProperty("--fs", String(s));
        if (el.scrollHeight <= el.clientHeight + 1) {
          chosen = s;
          break;
        }
      }
      el.style.setProperty("--fs", String(chosen));
    };

    fit();
    if (document.fonts?.ready) document.fonts.ready.then(fit).catch(() => undefined);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref]);
}

/** Scales the whole sheet down on narrow screens and keeps the layout height in sync. */
export function SheetStage({ children, className }: { children: ReactNode; className: string }) {
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const available = Math.min(window.innerWidth - 24, A4_W);
      setScale(Math.max(0.3, Math.min(1, available / A4_W)));
      if (ref.current) setHeight(ref.current.offsetHeight);
    };
    update();
    window.addEventListener("resize", update);
    const t = window.setTimeout(update, 140);
    return () => {
      window.removeEventListener("resize", update);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <div className="cv-scale-outer" style={{ width: A4_W * scale, height: height * scale || undefined }}>
      <div
        className={className}
        ref={ref}
        style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        {children}
      </div>
    </div>
  );
}
