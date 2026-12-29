const SAR = new Intl.NumberFormat("en-US");

export type StatItem = {
  value: string;
  suffix?: string;
  label: string;
  hint?: string;
};

/** KPI strip — the numbers from the CV, pulled out of the prose. */
export function StatsRow({ items }: { items: StatItem[] }) {
  return (
    <div className="acv-kpis">
      {items.map((s) => (
        <div className="acv-kpi" key={s.label}>
          <b>
            {s.value}
            {s.suffix ? <i>{s.suffix}</i> : null}
          </b>
          <small>{s.label}</small>
          {s.hint ? <span className="acv-kpi-hint">{s.hint}</span> : null}
        </div>
      ))}
    </div>
  );
}

/** Horizontal comparison bars (div-based: crisp in print, no JS chart layer). */
export function HBars({
  title,
  items,
  unit = "m²",
  max,
}: {
  title?: string;
  items: { label: string; value: number }[];
  unit?: string;
  max?: number;
}) {
  const top = max ?? Math.max(...items.map((i) => i.value));
  return (
    <div className="acv-chart">
      {title ? <div className="acv-chart-title">{title}</div> : null}
      <div className="acv-bars">
        {items.map((i) => (
          <div className="acv-bar-row" key={i.label}>
            <span className="acv-bar-label">{i.label}</span>
            <span className="acv-bar-track">
              <i style={{ width: `${Math.max(3, (i.value / top) * 100)}%` }} />
            </span>
            <span className="acv-bar-value">
              {SAR.format(i.value)}
              <em>{unit}</em>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Thin bar used inside table cells to make contract values comparable. */
export function MiniBar({ value, max }: { value: number; max: number }) {
  return (
    <span className="acv-mini" aria-hidden>
      <i style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
    </span>
  );
}

/** 16 years of practice, drawn to scale. */
export function CareerTimeline({
  segments,
  years,
  yearUnit = "yrs",
}: {
  segments: { label: string; hint: string; years: number; from: number; to: number }[];
  years: number;
  yearUnit?: string;
}) {
  return (
    <div className="acv-tl">
      <div className="acv-tl-bar">
        {segments.map((s, idx) => (
          <div
            className={`acv-tl-seg${idx === segments.length - 1 ? " is-now" : ""}`}
            key={s.label}
            style={{ flexGrow: s.years, flexBasis: 0 }}
          />
        ))}
      </div>
      <div className="acv-tl-legend">
        {segments.map((s, idx) => (
          <span className="acv-tl-key" key={s.label}>
            <i className={idx === segments.length - 1 ? "is-now" : ""} />
            {s.label}
            <em>
              {s.years} {yearUnit} · {s.from}–{s.to}
            </em>
          </span>
        ))}
        <span className="acv-tl-total">{years} years</span>
      </div>
    </div>
  );
}
