/**
 * Civil / structural motifs for the drawing-sheet CV:
 * a line-drawn building section and a hatched "cut" band.
 * Everything is vector, so it prints crisp at any size.
 */
export function BuildingSection({ className = "" }: { className?: string }) {
  const left = 16;
  const right = 92;
  const mid = (left + right) / 2;
  const above = [14, 22, 30, 38, 46]; // roof → ground
  const below = [54, 62, 70]; // basement slabs + raft
  const ground = 46;

  return (
    <svg
      viewBox="0 0 124 88"
      className={`eng-section ${className}`.trim()}
      role="img"
      aria-label="Typical reinforced-concrete frame section"
    >
      <defs>
        <pattern id="eng-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="0.8" />
        </pattern>
        <pattern id="eng-hatch-soft" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke="currentColor" strokeWidth="0.5" />
        </pattern>
      </defs>

      {/* soil */}
      <rect x="0" y={ground + 1} width="112" height="34" fill="url(#eng-hatch-soft)" opacity="0.16" />

      {/* ground line */}
      <line x1="0" y1={ground} x2="112" y2={ground} stroke="currentColor" strokeWidth="1" strokeDasharray="5 2.5" opacity="0.55" />

      {/* slabs */}
      {[...above, ...below].map((y) => (
        <line key={y} x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeWidth="1.1" />
      ))}

      {/* columns / walls */}
      {[left, mid, right].map((x) => (
        <line key={x} x1={x} y1={above[0]} x2={x} y2={below[below.length - 1]} stroke="currentColor" strokeWidth="1.1" />
      ))}

      {/* ground floor shaded like a section cut */}
      <rect x={left} y={above[3]} width={right - left} height={ground - above[3]} fill="url(#eng-hatch)" opacity="0.24" />

      {/* accent marker on the top slab */}
      <line x1={left} y1={above[0]} x2={right} y2={above[0]} stroke="var(--accent)" strokeWidth="2.2" />

      {/* dimension line, right side */}
      <line x1="100" y1={above[0]} x2="100" y2={ground} stroke="var(--accent)" strokeWidth="0.7" />
      <line x1="97" y1={above[0]} x2="103" y2={above[0]} stroke="var(--accent)" strokeWidth="0.7" />
      <line x1="97" y1={ground} x2="103" y2={ground} stroke="var(--accent)" strokeWidth="0.7" />

      {/* dimension line, below ground */}
      <line x1="100" y1={ground} x2="100" y2={below[below.length - 1]} stroke="currentColor" strokeWidth="0.6" opacity="0.7" />
      <line x1="97" y1={below[below.length - 1]} x2="103" y2={below[below.length - 1]} stroke="currentColor" strokeWidth="0.6" opacity="0.7" />

      {/* rebars in the raft */}
      <line x1={left + 4} y1={below[below.length - 1] - 2.4} x2={right - 4} y2={below[below.length - 1] - 2.4} stroke="var(--accent)" strokeWidth="0.6" strokeDasharray="1.5 2" />

      {/* labels */}
      <text x="106" y={above[0] + 3} className="eng-note" fill="var(--accent)">
        +3
      </text>
      <text x="106" y={ground + 2} className="eng-note" fill="currentColor" opacity="0.8">
        G
      </text>
      <text x="106" y={below[1] + 2} className="eng-note" fill="currentColor" opacity="0.8">
        B2
      </text>

      {/* caption */}
      <text x="0" y="86" className="eng-caption" fill="currentColor" opacity="0.65">
        TYPICAL RC FRAME — B2 + G + 3
      </text>
    </svg>
  );
}

export function HatchBand() {
  return <div className="eng-band" aria-hidden />;
}
