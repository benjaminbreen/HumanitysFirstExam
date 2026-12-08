import { Mark, styleOf } from "@/components/TrendChart";
import { models } from "@/lib/data";
import { experimentModels, traitMedian, traitRows, traits, type TraitId } from "@/lib/experiments";

// Every model placed on two of the five traits, with lines at the median of the models splitting
// the chart into four quarters. Marks are the maker marks used across the site (hollow for base models).

const W = 720, H = 520, L = 56, R = 24, T = 28, B = 52;
const short = (name: string) => name.replace(/^Claude |^GPT-6\.2 |^Gemini 4 /, "").replace(/ 9B/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function scale(id: TraitId, lo: number, hi: number) {
  const v = traitRows.map((r) => r[id]);
  const min = Math.min(...v), max = Math.max(...v), pad = (max - min) * 0.1 || 0.1;
  return (x: number) => lo + ((x - (min - pad)) / (max - min + 2 * pad)) * (hi - lo);
}

export function Quadrant({ x, y }: { x: TraitId; y: TraitId }) {
  const tx = traits.find((t) => t.id === x)!, ty = traits.find((t) => t.id === y)!;
  const sx = scale(x, L, W - R), sy = scale(y, H - B, T);
  const mx = sx(traitMedian(x)), my = sy(traitMedian(y));
  const corner = (hx: boolean, hy: boolean) =>
    hx && hy ? `${cap(tx.adj)} and ${ty.adj}` : hx ? `${cap(tx.adj)}, not ${ty.adj}` : hy ? `${cap(ty.adj)}, not ${tx.adj}` : `Neither ${tx.adj} nor ${ty.adj}`;

  // Labels try spots right then left of their mark, moving further up or down until they clear
  // every mark, every label already placed and the corner captions.
  type Box = { x: number; y: number; w: number; h: number };
  const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const raw = traitRows.map((r) => ({ r, px: sx(r[x]), py: sy(r[y]) }));
  const boxes: Box[] = [
    ...raw.map((p) => ({ x: p.px - 8, y: p.py - 8, w: 16, h: 16 })),
    { x: L, y: T, w: 190, h: 26 }, { x: W - R - 190, y: T, w: 190, h: 26 },
    { x: L, y: H - B - 24, w: 190, h: 24 }, { x: W - R - 190, y: H - B - 24, w: 190, h: 24 },
  ];
  const points = [...raw]
    .sort((a, b) => a.px - b.px || a.py - b.py)
    .map(({ r, px, py }) => {
      const name = experimentModels.find((m) => m.id === r.model)?.name ?? r.model;
      const m = models.find((m) => m.id === r.model);
      const label = short(name);
      const w = label.length * 6.6 + 4;
      let spot = { lx: px + 12, ly: py + 4, left: false };
      search: for (const dy of [0, -16, 16, -32, 32, -48, 48, -64, 64]) {
        for (const left of [false, true]) {
          const lx = left ? px - 12 - w : px + 12, ly = py + 4 + dy;
          const box = { x: lx, y: ly - 11, w, h: 14 };
          if (lx < L + 2 || lx + w > W - R - 2 || box.y < T || ly > H - B - 2) continue;
          if (boxes.some((b) => hit(b, box))) continue;
          spot = { lx, ly, left };
          boxes.push(box);
          break search;
        }
      }
      return { r, name, m, px, py, label, ...spot, w };
    });

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[720px]" role="img" aria-label={`The models placed by ${tx.name.toLowerCase()} (across) and ${ty.name.toLowerCase()} (up)`}>
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="none" stroke="var(--line)" />
        <line x1={mx} x2={mx} y1={T} y2={H - B} stroke="var(--rule)" strokeOpacity={0.35} strokeDasharray="3 4" />
        <line x1={L} x2={W - R} y1={my} y2={my} stroke="var(--rule)" strokeOpacity={0.35} strokeDasharray="3 4" />
        <g className="fill-ink-faint text-[12px]" style={{ fontSize: 12 }}>
          <text x={W - R - 8} y={T + 18} textAnchor="end">{corner(true, true)}</text>
          <text x={L + 8} y={T + 18}>{corner(false, true)}</text>
          <text x={W - R - 8} y={H - B - 10} textAnchor="end">{corner(true, false)}</text>
          <text x={L + 8} y={H - B - 10}>{corner(false, false)}</text>
        </g>
        <g className="fill-ink-soft" style={{ fontSize: 12 }}>
          <text x={(L + W - R) / 2} y={H - 14} textAnchor="middle">{tx.name}: {tx.measure.toLowerCase()} →</text>
          <text transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">{ty.name}: {ty.measure.toLowerCase()} →</text>
        </g>
        {points.map((p) => {
          const st = p.m ? styleOf(p.m) : { color: "var(--ink-soft)", shape: "circle" as const };
          return (
            <g key={p.r.model} data-tip-title={p.name} data-tip={`${tx.name}: ${tx.format(p.r[x])}. ${ty.name}: ${ty.format(p.r[y])}.`} tabIndex={0} className="cursor-help">
              {Math.abs(p.ly - 4 - p.py) > 6 && (
                <line x1={p.left ? p.px - 8 : p.px + 8} y1={p.py} x2={p.left ? p.lx + p.w : p.lx - 2} y2={p.ly - 4} stroke="var(--ink-faint)" strokeOpacity={0.5} />
              )}
              <Mark shape={st.shape} color={st.color} hollow={p.m?.kind === "Base"} x={p.px} y={p.py} />
              <text x={p.lx} y={p.ly} className="fill-ink" style={{ fontSize: 12 }}>{p.label}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 max-w-[720px] text-[13px] text-ink-faint">
        Dashed lines mark the median of the {traitRows.length} models, so each quarter is relative to this group, not to any fixed standard.
        Hollow marks are base models.
      </figcaption>
    </figure>
  );
}
