# CV designs — print-ready A4

Two CVs live in this app, switchable from the toolbar (or via the URL hash):

| View | URL | Person | Pages |
| --- | --- | --- | --- |
| ١ هندسي (blueprint) | `/` or `#ashraf` | **Eng. Ashraf Lasheen** | 3 |
| ٢ تحريري (editorial) | `#ashraf-2` | **Eng. Ashraf Lasheen** | 3 |
| ٣ جسور (bold) | `#ashraf-3` | **Eng. Ashraf Lasheen** | 3 |
| ٤ لوحة رسم (drawing sheet) | `#ashraf-4` | **Eng. Ashraf Lasheen** | 3 |
| مصطفى | `#mustafa` | **Mustafa Ezz Al-Arab Mohammed** | 1 |

All Ashraf designs share the same content (`src/ashraf/data.ts`) and the same statistics
components (`src/ashraf/charts.tsx`); each has its own layout + stylesheet.

## CV — Eng. Ashraf Lasheen

Engineering / blueprint visual language: dark gridded hero with a stats band, mono technical labels,
`01…04` numbered sections. Page 1 profile + experience + education + skills + personal rail;
page 2 the 15-contract Msaken Aljazeera portfolio (Arabic name, English name, scope, SAR value, total);
page 3 twelve design & supervision projects plus an "also delivered" strip.
Files: `src/ashraf/{data.ts,AshrafCv.tsx,ashraf.css}`.

## CV — Mustafa Ezz Al-Arab Mohammed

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
| `src/cv/CvPage.tsx` | The A4 sheet: dark rail (contact, languages, personal, education, courses, agencies) + main column (profile, award, experience timeline, strengths, skills, coverage) |
| `src/cv/data.ts` | All CV content in one typed file — edit here, nothing else |
| `src/cv/cv.css` | Layout, theme tokens (4 accent palettes), `@media print` rules |
| `src/cv/Icons.tsx` | Inline SVG icons (no icon dependency) |

Typography sizes are declared in `em` relative to `.cv-content`, so the fit algorithm can shave a few
percent off and always land on a single page, regardless of tiny content changes.

## Highlights included

- **Top Logistics Award — Attieh Medico, 2025** (gold highlight card under the profile).
- Urgent supply of **transcatheter heart valves (TAVI)** to all cardiac cath labs in the Kingdom.
- Supply to **NUPCO** (National Unified Procurement Company) and all **health clusters**.
- Each hospital's own supply mechanism: **direct to department or through the warehouse**.
- **Agencies handled:** Edwards Lifesciences, Cordis, Argon Medical, Sterylab — plus Lemaitre, Jotec,
  AngioDynamics and EvenMore.

## Notes

- Fonts are bundled via `@fontsource` (Manrope, Instrument Serif, Cairo) — no external requests, so
  the printed PDF and the offline preview look identical.
- The previous dashboard code (`src/App.tsx`, `src/components/*`) is kept untouched in the working
  tree; `src/main.tsx` now mounts the CV instead.
