import { useEffect, useRef, useState } from "react";
import { LDEC_HERO } from "../generated/ldec3d-hero.js";
import { attachHandle, SceneErrorBoundary, setCardSlot, useLdecScene } from "./Ldec3D";

interface Props {
  /** opens the fullscreen viewer — the same mounted scene moves there */
  onOpen: () => void;
}

const FACTS = [
  { k: "برج الشركة", v: "واجهة زجاجية · لوجو LDEC مضيء" },
  { k: "موقع البناء", v: "٣ رافعات متحركة · ٤ أدوار" },
  { k: "التفاعل", v: "تدوير · زوم · تركيز بالنقر" },
];

/* ============================================================
   The LDEC 3D maquette lives inside the dashboard, always visible.
   Nothing is loaded (and no blank page is shown) unless this card mounts;
   a static poster covers the first frames and doubles as a fallback when
   WebGL is unavailable.
   ============================================================ */
export default function LdecMaquettePanel(props: Props) {
  return (
    <SceneErrorBoundary fallback={<MaquetteFallback {...props} />}>
      <MaquetteCard {...props} />
    </SceneErrorBoundary>
  );
}

/* Static version: used when the 3D scene could not start in this browser. */
function MaquetteFallback({ onOpen }: Props) {
  return (
    <section className="overflow-hidden rounded-3xl border border-[#e8c877]/40 bg-[#0d1b2e] shadow-xl shadow-slate-900/20">
      <div className="relative">
        <img src={LDEC_HERO} alt="ماكيتات LDEC — برج الشركة وموقع البناء" className="h-[280px] w-full object-cover sm:h-[340px]" />
        <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/60 px-3 py-2 text-[11px] leading-relaxed text-white/90 backdrop-blur">
          المتصفح/الجهاز ده مش بيشغّل WebGL، فالمجسم الحي مش هيظهر — دي صورة الماكيت.
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="absolute left-3 top-3 rounded-full bg-gradient-to-br from-[#e8c877] to-[#b8912f] px-3.5 py-1.5 text-[11px] font-extrabold text-[#0d1b2e] shadow-lg"
        >
          ⛶ عرض كامل الشاشة
        </button>
      </div>
    </section>
  );
}

function MaquetteCard({ onOpen }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const handle = useLdecScene();

  useEffect(() => {
    if (!handle) return;
    const host = stageRef.current;
    if (!host) return;
    setCardSlot(host);
    attachHandle(handle, host, true);

    // the scene flips window.__ready on its first painted frame
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (window.__ready) {
        setReady(true);
        window.clearInterval(timer);
      } else if (tries > 40) {
        window.clearInterval(timer);
        setFailed(true);
      }
    }, 250);

    return () => {
      window.clearInterval(timer);
      setCardSlot(null);
    };
  }, [handle]);

  return (
    <section className="animate-fade-up overflow-hidden rounded-3xl border border-[#e8c877]/40 bg-[#0d1b2e] shadow-xl shadow-slate-900/20">
      <div className="grid gap-0 lg:grid-cols-[1.35fr_1fr]">
        {/* 3D stage */}
        <div className="relative min-h-[300px] overflow-hidden bg-[#f4ead8] sm:min-h-[380px]">
          <div ref={stageRef} className="absolute inset-0" />

          {/* poster / fallback */}
          <img
            src={LDEC_HERO}
            alt="ماكيتات LDEC — برج الشركة وموقع البناء"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              ready && !failed ? "opacity-0" : "opacity-100"
            }`}
          />

          {!ready && !failed && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#0d1b2e]/45 backdrop-blur-[1px]">
              <div className="flex items-center gap-3 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-[#13253f] shadow-lg">
                <span className="h-2 w-2 animate-ping rounded-full bg-[#b8912f]" />
                جارٍ بناء الماكيتات… (أول تحميل فقط)
              </div>
            </div>
          )}

          {failed && (
            <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/55 px-3 py-2 text-[11px] leading-relaxed text-white/90 backdrop-blur">
              المتصفح لا يدعم WebGL هنا — دي صورة للمجسم. افتح المعاينة في تاب كامل لعرض الماكيت الحي.
            </div>
          )}

          <button
            type="button"
            onClick={onOpen}
            className="absolute left-3 top-3 rounded-full bg-gradient-to-br from-[#e8c877] to-[#b8912f] px-3.5 py-1.5 text-[11px] font-extrabold text-[#0d1b2e] shadow-lg transition hover:brightness-110"
          >
            ⛶ عرض كامل الشاشة
          </button>
        </div>

        {/* copy + CTA */}
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#e8c877]/35 bg-[#e8c877]/10 px-3 py-1 text-[11px] font-bold text-[#e8c877]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e8c877]" />
              مجسم 3D تفاعلي · LDEC / LASHEEN
            </div>
            <h2 className="text-lg font-extrabold text-white sm:text-xl">ماكيتات الشركة ثلاثية الأبعاد</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              برج المقر الزجاجي وموقع البناء اتحوّلوا لماكيتات مصغّرة على قواعد عرض، مبنية هندسة حقيقية — الزوم
              بيفضل حاد عند أي مسافة. حرّك المجسم من غير ما تسيب اللوحة.
            </p>
            <dl className="mt-4 space-y-2">
              {FACTS.map((f) => (
                <div key={f.k} className="flex items-baseline gap-2 text-[11px]">
                  <dt className="shrink-0 font-bold text-[#e8c877]">{f.k}</dt>
                  <dd className="text-slate-400">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handle?.setView("tower")}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-white/10"
            >
              🏢 برج الشركة
            </button>
            <button
              type="button"
              onClick={() => handle?.setView("site")}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-white/10"
            >
              🏗️ موقع البناء
            </button>
            <button
              type="button"
              onClick={onOpen}
              className="rounded-xl bg-gradient-to-br from-[#e8c877] to-[#b8912f] px-3.5 py-2 text-[11px] font-extrabold text-[#0d1b2e] transition hover:brightness-110"
            >
              افتح المجسم التفاعلي ←
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
