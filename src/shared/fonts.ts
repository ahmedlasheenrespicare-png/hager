import { useState } from "react";
import type { FontChoice } from "./CvToolbar";

const FONT_KEY = "ashraf-cv-font";

/** Bundled, self-hosted faces — no network needed, identical on paper. */
export const FONTS_AR: readonly FontChoice[] = [
  { id: "cairo", label: "القاهرة", stack: '"Cairo", sans-serif' },
  { id: "tajawal", label: "تجوّل", stack: '"Tajawal", sans-serif' },
  { id: "almarai", label: "المراعي", stack: '"Almarai", sans-serif' },
  { id: "plex", label: "بلكس", stack: '"IBM Plex Sans Arabic", sans-serif' },
  { id: "kufi", label: "كوفي", stack: '"Noto Kufi Arabic", sans-serif' },
];

export const FONTS: readonly FontChoice[] = [
  { id: "manrope", label: "Manrope", stack: '"Manrope Variable", sans-serif' },
  { id: "inter", label: "Inter", stack: '"Inter Variable", sans-serif' },
  { id: "space", label: "Space", stack: '"Space Grotesk Variable", sans-serif' },
  { id: "archivo", label: "Archivo", stack: '"Archivo Variable", sans-serif' },
  { id: "plex", label: "Plex", stack: '"IBM Plex Sans Variable", sans-serif' },
];

function readFont(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Font choice that survives a route change (and reloads). */
export function useCvFont(
  key = FONT_KEY,
  fallback = "manrope",
): [string, (id: string) => void] {
  const [font, setFont] = useState(() => readFont(key, fallback));

  const choose = (id: string) => {
    setFont(id);
    try {
      localStorage.setItem(key, id);
    } catch {
      /* private mode — the choice simply will not persist */
    }
  };

  return [font, choose];
}
