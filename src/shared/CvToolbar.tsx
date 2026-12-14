import { PrintIcon } from "../cv/Icons";

export type Accent = { id: string; color: string; label: string };
export type ToolbarView = { id: string; label: string; href: string };

type Props = {
  accents: readonly Accent[];
  accent: string;
  onAccent: (id: string) => void;
  views: readonly ToolbarView[];
  current: string;
};

export default function CvToolbar({ accents, accent, onAccent, views, current }: Props) {
  return (
    <div className="cv-toolbar" role="toolbar" aria-label="خيارات التصميم">
      <span className="tb-label">لون التصميم</span>
      <div className="swatches">
        {accents.map((a) => (
          <button
            key={a.id}
            type="button"
            title={a.label}
            aria-label={a.label}
            aria-pressed={accent === a.id}
            className={`swatch${accent === a.id ? " is-active" : ""}`}
            style={{ background: a.color }}
            onClick={() => onAccent(a.id)}
          />
        ))}
      </div>
      <span className="tb-divider" />
      <div className="tb-switch" aria-label="اختيار التصميم">
        {views.map((v) => (
          <a key={v.id} href={v.href} className={current === v.id ? "is-on" : ""}>
            {v.label}
          </a>
        ))}
      </div>
      <span className="tb-divider" />
      <button type="button" className="tb-btn" onClick={() => window.print()}>
        <PrintIcon />
        طباعة / حفظ PDF
      </button>
    </div>
  );
}
