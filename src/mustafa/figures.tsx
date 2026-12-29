/* Shared clinical line-art for the Mostafa CV designs. */

/** One ECG strip — four beats, drawn as a single polyline. */
export function Ecg({
  className = "mc-ecg",
  beats = 4,
}: {
  className?: string;
  beats?: number;
}) {
  const beat = "h26 l3 0 l3 -14 l3 27 l3 -13 h26";
  const d = `M0 22 ${Array.from({ length: beats }).map(() => beat).join(" ")}`;
  return (
    <svg className={className} viewBox="0 0 340 44" preserveAspectRatio="none" aria-hidden>
      <line
        x1="0"
        y1="22"
        x2="340"
        y2="22"
        stroke="currentColor"
        strokeWidth="0.4"
        opacity="0.25"
        strokeDasharray="2 3"
      />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

/** Transcatheter heart valve seen end-on: three leaflets inside two rings. */
export function Valve({ className = "mc-valve" }: { className?: string }) {
  const cx = 50;
  const cy = 50;
  const inner = 16;
  const outer = 27;
  const angles = [-90, 30, 150];

  const point = (a: number, r: number) => {
    const rad = (a * Math.PI) / 180;
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r] as const;
  };

  const leaflets = angles.map((a, i) => {
    const [x1, y1] = point(a, inner);
    const [x2, y2] = point(angles[(i + 1) % 3], inner);
    const mid = (a + 60) % 360;
    const [mx, my] = point(mid, outer - 2);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  });

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="Transcatheter heart valve, end-on view"
    >
      <circle cx={cx} cy={cy} r={38} fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle
        cx={cx}
        cy={cy}
        r={33}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="1.4 2.4"
        opacity="0.7"
      />
      <circle cx={cx} cy={cy} r={inner} fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.85" />
      {angles.map((a) => {
        const [x, y] = point(a, inner);
        return (
          <line key={a} x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" strokeWidth="0.5" opacity="0.55" />
        );
      })}
      {leaflets.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      ))}
      <circle cx={cx} cy={cy} r={1.6} fill="currentColor" />
      <line x1="50" y1="4" x2="50" y2="9" stroke="currentColor" strokeWidth="0.8" />
      <line x1="50" y1="91" x2="50" y2="96" stroke="currentColor" strokeWidth="0.8" />
      <line x1="4" y1="50" x2="9" y2="50" stroke="currentColor" strokeWidth="0.8" />
      <line x1="91" y1="50" x2="96" y2="50" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

/** A plain measuring ruler — used as a decorative edge, never as data. */
export function Ruler({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 8 200" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: 41 }).map((_, i) => {
        const y = i * 5;
        const long = i % 5 === 0;
        return (
          <line
            key={i}
            x1={long ? 0 : 4}
            y1={y}
            x2={8}
            y2={y}
            stroke="currentColor"
            strokeWidth={long ? 0.8 : 0.5}
            opacity={long ? 0.9 : 0.45}
          />
        );
      })}
    </svg>
  );
}
