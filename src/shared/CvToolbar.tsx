import { PrintIcon } from "../cv/Icons";

export type Accent = { id: string; color: string; label: string };

type Props = {
  accents: readonly Accent[];
  accent: string;
  onAccent: (id: string) => void;
  current: "ashraf" | "mustafa";
};

export default function CvToolbar({ accents, accent, onAccent, current }: Props) {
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
      <div className="tb-switch" aria-label="اختيار السيرة الذاتية">
        <a href="#ashraf" className={current === "ashraf" ? "is-on" : ""}>
          أشرف
        </a>
        <a href="#mustafa" className={current === "mustafa" ? "is-on" : ""}>
          مصطفى
        </a>
      </div>
      <span className="tb-divider" />
      <button type="button" className="tb-btn" onClick={() => window.print()}>
        <PrintIcon />
        طباعة / حفظ PDF
      </button>
    </div>
  );
}
