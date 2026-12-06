import { useCallback, useEffect, useRef } from "react";
import { LDEC_HERO } from "../generated/ldec3d-hero.js";
import {
  attachHandle,
  restoreToCard,
  useExistingScene,
  type LdecHandle,
  type ViewPreset,
  VIEW_PRESETS,
} from "./Ldec3D";

interface Props {
  onClose: () => void;
}

/* ============================================================
   Fullscreen LDEC viewer: the dashboard card hands its mounted scene over
   here, so opening/closing the viewer never re-creates the 3D scene.
   ============================================================ */

export default function LdecHero({ onClose }: Props) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<LdecHandle | null>(null);
  const handle = useExistingScene();

  handleRef.current = handle;

  useEffect(() => {
    attachHandle(handle, stageRef.current, false);
    // when the viewer closes, the live scene goes back into the dashboard card
    return () => restoreToCard(handle);
  }, [handle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shot = useCallback(() => {
    // the scene renders its own pixel-doubled PNG
    const btn = handleRef.current?.el.querySelector<HTMLButtonElement>("#shotBtn");
    btn?.click();
  }, []);

  const toggleRotate = useCallback(() => {
    const btn = handleRef.current?.el.querySelector<HTMLButtonElement>("#rotateBtn");
    btn?.click();
  }, []);

  const setView = useCallback((v: ViewPreset) => {
    handleRef.current?.setView(v);
  }, []);

  return (
    <div ref={shellRef} className="fixed inset-0 z-50 flex flex-col bg-[#0d1b2e]" dir="rtl">
      {/* stage */}
      <div ref={stageRef} className="relative min-h-0 flex-1" />

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="pointer-events-auto rounded-2xl border border-[#e8c877]/30 bg-[#0d1b2e]/80 px-4 py-2.5 backdrop-blur">
          <h2 className="text-sm font-extrabold text-[#e8c877] sm:text-base">🏗️ ماكيتات LASHEEN — LDEC</h2>
          <p className="mt-0.5 text-[11px] text-slate-300">
            مجسم ثلاثي الأبعاد تفاعلي · اسحب للتدوير · دبل كليك للتركيز · زوم بالعجلة أو بإصبعين
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={shot}
            className="rounded-xl bg-gradient-to-br from-[#e8c877] to-[#b8912f] px-3 py-2 text-xs font-bold text-[#0d1b2e] shadow-lg transition hover:brightness-110"
          >
            📷 لقطة عالية الدقة
          </button>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/20 bg-white/10 text-lg text-white transition hover:bg-white/20"
            aria-label="إغلاق"
          >
            ✕
          </button>
        </div>
      </div>

      {/* bottom bar: views + quick tools */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-2 p-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#0d1b2e]/80 p-1.5 backdrop-blur">
          {VIEW_PRESETS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className="rounded-xl px-3 py-1.5 text-xs font-bold text-[#e8c877] transition hover:bg-white/10"
            >
              {v.label}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => handleRef.current?.dolly(0.72)}
            className="rounded-xl px-2.5 py-1.5 text-sm font-bold text-white transition hover:bg-white/10"
            title="تقريب"
          >
            ＋
          </button>
          <button
            type="button"
            onClick={() => handleRef.current?.dolly(1.38)}
            className="rounded-xl px-2.5 py-1.5 text-sm font-bold text-white transition hover:bg-white/10"
            title="إبعاد"
          >
            －
          </button>
          <button
            type="button"
            onClick={toggleRotate}
            className="rounded-xl px-2.5 py-1.5 text-sm font-bold text-white transition hover:bg-white/10"
            title="دوران تلقائي"
          >
            ⟳
          </button>
        </div>
      </div>

      {/* poster shown until the WebGL scene paints */}
      <img
        src={LDEC_HERO}
        alt="ماكيتات LDEC — برج الشركة وموقع البناء"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-30"
      />
    </div>
  );
}
