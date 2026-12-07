import { PARTS, partColor, type Part } from "@/lib/results";

// A pie of one model's answers, split by part. Segments are separated by a
// thin gap in the page colour. With nothing to show it draws a dashed ring.
// Hovering a segment opens the site's hover card (Tips.tsx) with that part's
// count first, then the model's whole summary.
export function Pie({ parts, n, r = 15, name, summary }: { parts: Record<Part, number>; n: number; r?: number; name: string; summary: string }) {
  const label = `${name}, ${summary}`;
  const size = 2 * r;
  if (!n) {
    return (
      <svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`} aria-hidden className="block">
        <circle r={r - 1} fill="none" stroke="var(--ink-faint)" strokeDasharray="2 3" opacity={0.5} />
      </svg>
    );
  }
  const nz = PARTS.filter((k) => parts[k] > 0);
  let a0 = -Math.PI / 2;
  const tip = (k: Part) => ({
    "data-tip-title": `${name}: ${partName[k]}`,
    "data-tip": `${parts[k]} of ${n} answers (${Math.round((100 * parts[k]) / n)}%). All ${summary}`,
  });
  return (
    <svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`} role="img" aria-label={label} className="block overflow-visible">
      {nz.length === 1 ? (
        <circle r={r - 0.5} fill={partColor[nz[0]]} {...tip(nz[0])} />
      ) : (
        nz.map((k) => {
          const a1 = a0 + (parts[k] / n) * 2 * Math.PI;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const d = `M0 0L${(r * Math.cos(a0)).toFixed(2)} ${(r * Math.sin(a0)).toFixed(2)}A${r} ${r} 0 ${large} 1 ${(r * Math.cos(a1)).toFixed(2)} ${(r * Math.sin(a1)).toFixed(2)}Z`;
          a0 = a1;
          return <path key={k} d={d} fill={partColor[k]} stroke="var(--bg)" strokeWidth={1.25} strokeLinejoin="round" {...tip(k)} />;
        })
      )}
    </svg>
  );
}

const partName: Record<Part, string> = { yes: "Yes", partly: "Partly", no: "No", other: "Neither", outside: "Outside the sources", unusable: "No usable answer" };

export function PieLegend({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11.5px] text-ink-soft ${className}`}>
      {PARTS.map((k) => (
        <li key={k} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: partColor[k] }} />
          {partName[k]}
        </li>
      ))}
    </ul>
  );
}

export function pieSummary(s: { n: number; parts: Record<Part, number>; used: number; of: number; top: { short: string; n: number } | null }) {
  const bits = PARTS.filter((k) => s.parts[k]).map((k) => `${partName[k]} ${s.parts[k]}`);
  return `${s.n} answers: ${bits.join(", ")}. ${s.used} of ${s.of} positions taken${s.top ? `; most often “${s.top.short}” (${s.top.n})` : ""}.`;
}
