import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import "../generated/ldec3d-runtime.js";
import ldecCss from "../generated/ldec3d.styles.js";
import stageHtml from "../generated/ldec3d-stage.html?raw";

/* ============================================================
   LDEC 3D maquettes — the interactive miniature models of the LDEC /
   LASHEEN tower and construction site.

   The whole scene (three.js + OrbitControls + the geometry built in
   scene/ldec3d.js) is packed by `npm run gen:ldec` into
   src/generated/ldec3d-runtime.js and is booted ONCE per page.

   One single mounted scene is then moved between the dashboard card and
   the fullscreen viewer, so the WebGL context is never rebuilt and the
   camera keeps its position when you open/close the full view.
   ============================================================ */

const STYLE_ID = "ldec3d-styles";

export const VIEW_PRESETS = [
  { id: "both", label: "المشهدان معًا" },
  { id: "tower", label: "برج الشركة" },
  { id: "site", label: "موقع البناء" },
  { id: "logo", label: "اللوجو عن قرب" },
  { id: "crane", label: "الرافعة عن قرب" },
] as const;

export type ViewPreset = (typeof VIEW_PRESETS)[number]["id"];

declare global {
  interface Window {
    __setView?: (name: string) => void;
    __dolly?: (factor: number) => void;
    __ldecBoot?: () => void;
    __ready?: boolean;
    __ldecDispose?: () => void;
  }
}

export type LdecHandle = {
  el: HTMLDivElement;
  setView: (v: ViewPreset) => void;
  dolly: (f: number) => void;
  /** inserts the stage markup and boots WebGL — call once the element is in the DOM */
  start: () => void;
  started: () => boolean;
  /** React tree mounted over the canvas (view chips, hints) */
  overlay: Root | null;
};

function createScene(): LdecHandle {
  const el = document.createElement("div");
  el.className = "ldec-embed";

  let started = false;
  const overlaySlot = document.createElement("div");
  overlaySlot.className = "ldec-overlay";

  const handle: LdecHandle = {
    el,
    started: () => started,
    overlay: null,
    start: () => {
      if (started) return;
      started = true;

      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = ldecCss;
        document.head.appendChild(style);
      }

      el.innerHTML = stageHtml;
      el.appendChild(overlaySlot);
      // one frame, so the canvas has its final size before the renderer boots
      requestAnimationFrame(() => {
        // a synchronous throw inside the scene must not unmount the dashboard
        try {
          window.__ldecBoot?.();
        } catch (err) {
          console.error("LDEC scene failed to boot:", err);
          el.innerHTML = "";
        }
      });
    },
    setView: (v) => window.__setView?.(v),
    dolly: (f) => window.__dolly?.(f),
  };

  handle.overlay = createRoot(overlaySlot);
  handle.overlay.render(<LdecOverlay handle={handle} />);

  return handle;
}

let scene: LdecHandle | null = null;
let cardSlot: HTMLElement | null = null;

/** The one and only scene instance (created lazily, booted on first mount). */
export function getScene(): LdecHandle {
  scene ??= createScene();
  return scene;
}

/** Dashboard card: creates the scene on first render and boots it there. */
export function useLdecScene() {
  const [handle, setHandle] = useState<LdecHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    const id = requestAnimationFrame(() => {
      if (!cancelled) setHandle(getScene());
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, []);

  return handle;
}

/** Fullscreen viewer: reuses the scene that is already running. */
export function useExistingScene() {
  const [handle, setHandle] = useState<LdecHandle | null>(scene);
  useEffect(() => {
    if (!scene) setHandle(getScene());
    else setHandle(scene);
  }, []);
  return handle;
}

/** The dashboard card remembers its slot, so the scene can come back after the viewer closes. */
export function setCardSlot(el: HTMLElement | null) {
  cardSlot = el;
}

/** Puts the scene back in the dashboard card. */
export function restoreToCard(handle: LdecHandle | null) {
  if (handle && cardSlot) attachHandle(handle, cardSlot, true);
}

/** Moves the scene (and its canvas) into another container. */
export function attachHandle(handle: LdecHandle | null, container: HTMLElement | null, compact = false) {
  if (!handle || !container) return;
  if (handle.el.parentElement !== container) container.appendChild(handle.el);
  handle.el.classList.toggle("card", compact);
  handle.start();
}

/* ============================================================
   View chips drawn over the canvas (Tailwind-styled) so the scene does not
   depend on its old fullscreen toolbar while it lives inside the dashboard.
   ============================================================ */
function LdecOverlay({ handle }: { handle: LdecHandle }) {
  const [active, setActive] = useState<ViewPreset>("both");
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    handle.setView("both");
  }, [handle]);

  const pick = (v: ViewPreset) => {
    setActive(v);
    handle.setView(v);
  };

  const toggleRotate = () => {
    const btn = handle.el.querySelector<HTMLButtonElement>("#rotateBtn");
    btn?.click();
    setAutoRotate((on) => !on);
  };

  return (
    <>
      <div className="ldec-chips absolute inset-x-2 bottom-2 z-20 flex flex-wrap items-center justify-center gap-1.5 sm:inset-x-auto sm:right-2">
        {VIEW_PRESETS.slice(0, 3).map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => pick(v.id)}
            className={
              "rounded-full px-2.5 py-1 text-[10px] font-bold shadow-lg backdrop-blur transition sm:text-[11px] " +
              (active === v.id
                ? "bg-[#13253f] text-[#e8c877]"
                : "bg-white/85 text-[#13253f] hover:bg-white")
            }
          >
            {v.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handle.dolly(0.72)}
          aria-label="تقريب"
          className="grid h-7 w-7 place-items-center rounded-full bg-white/85 text-sm font-bold text-[#13253f] shadow-lg backdrop-blur transition hover:bg-white"
        >
          ＋
        </button>
        <button
          type="button"
          onClick={() => handle.dolly(1.38)}
          aria-label="إبعاد"
          className="grid h-7 w-7 place-items-center rounded-full bg-white/85 text-sm font-bold text-[#13253f] shadow-lg backdrop-blur transition hover:bg-white"
        >
          －
        </button>
        <button
          type="button"
          onClick={toggleRotate}
          aria-label="دوران تلقائي"
          className={
            "grid h-7 w-7 place-items-center rounded-full text-sm font-bold shadow-lg backdrop-blur transition " +
            (autoRotate ? "bg-[#e8c877] text-[#13253f]" : "bg-white/85 text-[#13253f] hover:bg-white")
          }
        >
          ⟳
        </button>
      </div>
    </>
  );
}

/* ============================================================
   Safety net: if WebGL / the scene throws, the dashboard keeps working and
   the card falls back to the poster instead of blanking the whole page.
   ============================================================ */
export class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err: unknown) {
    console.error("LDEC scene error:", err);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
