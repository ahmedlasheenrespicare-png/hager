import { useState } from "react";
import type { FontChoice } from "./CvToolbar";

const FONT_KEY = "ashraf-cv-font";

/** Bundled, self-hosted faces — no network needed, identical on paper. */
export const FONTS: readonly FontChoice[] = [
  { id: "manrope", label: "Manrope", stack: '"Manrope Variable", sans-serif' },
  { id: "inter", label: "Inter", stack: '"Inter Variable", sans-serif' },
  { id: "space", label: "Space", stack: '"Space Grotesk Variable", sans-serif' },
  { id: "archivo", label: "Archivo", stack: '"Archivo Variable", sans-serif' },
  { id: "plex", label: "Plex", stack: '"IBM Plex Sans Variable", sans-serif' },
];

function readFont(): string {
  try {
    return localStorage.getItem(FONT_KEY) ?? "manrope";
  } catch {
    return "manrope";
  }
}

/** Font choice that survives a route change (and reloads). */
export function useCvFont(): [string, (id: string) => void] {
  const [font, setFont] = useState(readFont);

  const choose = (id: string) => {
    setFont(id);
    try {
      localStorage.setItem(FONT_KEY, id);
    } catch {
      /* private mode — the choice simply will not persist */
    }
  };

  return [font, choose];
}
