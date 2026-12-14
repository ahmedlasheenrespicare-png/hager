# CV — Mustafa Ezz Al-Arab Mohammed

تصميم سيرة ذاتية احترافية (Senior Medical Sales) على مقاس A4، مبني بـ React + Vite + Tailwind،
وجاهز للطباعة أو الحفظ كملف PDF من المتصفح.

A print-first, single-page A4 résumé for a medical sales professional, built with React 19 + Vite 7.
Typography auto-fits the sheet to exactly one page, colors are self-hosted (offline-safe) and the
print stylesheet removes all on-screen chrome.

## Run

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # single-file build in dist/
```

## Print / PDF

Click **طباعة / حفظ PDF** in the floating toolbar (or `Ctrl/Cmd + P`).
In the print dialog choose **A4**, **margins: none**, and enable **background graphics** so the dark
side rail is printed.

## Structure

| File | Purpose |
| --- | --- |
| `src/cv/CvApp.tsx` | Page shell, accent themes, one-page auto-fit, mobile scaling, print toolbar |
| `src/cv/CvPage.tsx` | The A4 sheet: dark rail (contact, languages, personal, education, courses) + main column |
| `src/cv/data.ts` | All CV content in one typed file — edit here, nothing else |
| `src/cv/cv.css` | Layout, theme tokens (4 accent palettes), `@media print` rules |
| `src/cv/Icons.tsx` | Inline SVG icons (no icon dependency) |

Typography sizes are declared in `em` relative to `.cv-content`, so the fit algorithm can shave a few
percent off and always land on a single page, regardless of tiny content changes.

## Notes

- Fonts are bundled via `@fontsource` (Manrope, Instrument Serif, Cairo) — no external requests, so
  the printed PDF and the offline preview look identical.
- The previous dashboard code (`src/App.tsx`, `src/components/*`) is kept untouched in the working
  tree; `src/main.tsx` now mounts the CV instead.
