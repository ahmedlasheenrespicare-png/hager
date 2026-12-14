const NUM = new Intl.NumberFormat("en-US");

export type Slice = { label: string; value: number; tone: "solid" | "accent" | "hatch" | "light" };

/**
 * Ratio ring drawn like a section on an engineering plate:
 * solid sector, hatched sector, light sector + tick marks.
 */
export function Donut({
  slices,
  centerValue,
  centerLabel,
  id,
  legend = true,
}: {
  slices: Slice[];
  centerValue: string;
  centerLabel: string;
  id: string;
  legend?: boolean;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const R = 41;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="dsg-donut-wrap">
      <svg viewBox="0 0 100 100" className="dsg-donut" role="img" aria-label={centerLabel}>
        <defs>
          <pattern
            id={`hatch-${id}`}
            width="3"
            height="3"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="1.1" />
          </pattern>
        </defs>

        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--faint)" strokeWidth="9" />

        {slices.map((s) => {
          const len = (s.value / total) * C;
          const node = (
            <circle
              key={s.label}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              color="var(--ink)"
              stroke={
                s.tone === "solid"
                  ? "var(--ink)"
                  : s.tone === "accent"
                    ? "var(--accent)"
                    : s.tone === "hatch"
                      ? `url(#hatch-${id})`
                      : "var(--muted)"
              }
              strokeWidth="9"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          );
          offset += len;
          return node;
        })}

        {/* section ticks */}
        <circle cx="50" cy="50" r={48} fill="none" stroke="var(--line)" strokeWidth="0.6" />

        <text x="50" y="49" textAnchor="middle" className="dsg-donut-value">
          {centerValue}
        </text>
        <text x="50" y="58" textAnchor="middle" className="dsg-donut-label">
          {centerLabel}
        </text>
      </svg>

      {legend ? (
        <ul className="dsg-legend">
          {slices.map((s) => (
            <li key={s.label}>
              <i className={s.tone} />
              <span>{s.label}</span>
              <b>{Math.round((s.value / total) * 100)}%</b>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Column schedule — one hatched column per record, like a bar chart on a drawing. */
export function ColumnSchedule({
  items,
  captionUnit,
}: {
  items: { label: string; value: number; title?: string }[];
  captionUnit?: string;
}) {
  const max = Math.max(...items.map((i) => i.value));

  return (
    <div className="dsg-cols">
      <div className="dsg-cols-axis">
        <b>{NUM.format(max)}</b>
        <i />
        <b>0</b>
      </div>
      <div className="dsg-cols-plot">
        {items.map((it) => (
          <div className="dsg-col" key={it.label} title={it.title}>
            <span
              className="dsg-col-fill"
              data-peak={it.value === max ? "yes" : undefined}
              style={{ height: `${(it.value / max) * 100}%` }}
            />
            <em>{it.label}</em>
          </div>
        ))}
      </div>
      {captionUnit ? <span className="dsg-cols-unit">{captionUnit}</span> : null}
    </div>
  );
}

/** Scale bar — a measured strip for a single value against its maximum. */
export function ScaleStrip({
  value,
  max,
  unit,
}: {
  value: number;
  max: number;
  unit?: string;
}) {
  return (
    <div className="dsg-strip" title={`${NUM.format(value)} ${unit ?? ""}`}>
      <i style={{ width: `${Math.max(6, (value / max) * 100)}%` }} />
    </div>
  );
}

export function FigCaption({ no, children }: { no: string; children: React.ReactNode }) {
  return (
    <div className="dsg-cap">
      <b>Fig. {no}</b>
      <span>{children}</span>
      <i />
    </div>
  );
}
