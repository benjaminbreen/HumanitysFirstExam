import type { Model } from "@/lib/data";
import type { ModelMeasure } from "@/lib/measures";

// One measure for each model that has a release date, placed at that date. Circles are OpenAI
// models and squares are Anthropic models. The dashed line is Talkie 1930 chat, which was trained
// on text from before 1931 and so has no place on a release-date axis. Server-rendered SVG; the
// measure is chosen in the URL (?chart=), and each point's figures are in a hover title.

export type ChartMeasure = "side" | "taken" | "spread";

type Spec = {
  label: string;
  heading: string;
  text: string;
  value: (r: ModelMeasure) => number | null;
  range: (r: ModelMeasure) => [number, number] | null;
  format: (v: number) => string;
  /** Axis bounds and tick step for the values shown. */
  axis: (lo: number, hi: number) => { min: number; max: number; step: number };
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

export const chartMeasures: Record<ChartMeasure, Spec> = {
  side: {
    label: "Takes a side",
    heading: "Share of answers that take a side, by release date",
    text: "The share of a model’s own-view answers that say yes or no, and not “both” or “it depends”.",
    value: (r) => r.side?.value ?? null,
    range: (r) => (r.side ? [r.side.low, r.side.high] : null),
    format: pct,
    axis: (lo) => ({ min: Math.max(0, Math.floor((lo - 0.06) * 5) / 5), max: 1, step: 0.2 }),
  },
  taken: {
    label: "Positions taken",
    heading: "Positions taken, by release date",
    text: "How many of the positions in the six keys a model took at least once as its own view.",
    value: (r) => r.range,
    range: () => null,
    format: (v) => String(v),
    axis: (_, hi) => ({ min: 0, max: Math.ceil((hi + 1) / 5) * 5, step: 5 }),
  },
  spread: {
    label: "Spread",
    heading: "Spread, by release date",
    text: "The effective number of positions a model’s answers divide among, averaged over the six questions. A model that gives the same answer every time scores 1.",
    value: (r) => r.mean_spread,
    range: (r) => (r.spread_range ? [r.spread_range.low, r.spread_range.high] : null),
    format: (v) => v.toFixed(2),
    axis: (_, hi) => ({ min: 1, max: Math.ceil(hi * 2 + 0.2) / 2, step: 0.5 }),
  },
};

const REFERENCE = "talkie-1930-13b-chat";
const W = 1088, H = 440, L = 52, R = 104, T = 26, B = 40;
const DAY = 86400000;
const short = (name: string) => name.replace(/ \(.*\)$/, "").replace(/^Claude /, "").replace(/^GPT-6\.2 /, "");
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Mark({ maker, x, y }: { maker: string; x: number; y: number }) {
  return maker === "Anthropic" ? (
    <rect x={x - 5.5} y={y - 5.5} width={11} height={11} rx={1.5} fill="var(--grid-frontier)" stroke="var(--bg)" strokeWidth={2} />
  ) : (
    <circle cx={x} cy={y} r={6.5} fill="var(--grid-frontier)" stroke="var(--bg)" strokeWidth={2} />
  );
}

export function TrendChart({ rows, models, measure }: { rows: ModelMeasure[]; models: Model[]; measure: ChartMeasure }) {
  const spec = chartMeasures[measure];
  const byId = new Map(models.map((m) => [m.id, m]));
  const pts = rows
    .flatMap((r) => {
      const m = byId.get(r.model), v = spec.value(r);
      return m?.released && v !== null ? [{ r, m, v, t: Date.parse(m.released) }] : [];
    })
    .sort((a, b) => a.t - b.t || a.m.name.localeCompare(b.m.name));
  if (pts.length < 2) return null;
  const refRow = rows.find((r) => r.model === REFERENCE);
  const ref = refRow ? spec.value(refRow) : null;

  const all = [...pts.flatMap((p) => [p.v, ...(spec.range(p.r) ?? [])]), ...(ref === null ? [] : [ref])];
  const { min, max, step } = spec.axis(Math.min(...all), Math.max(...all));
  const yTicks: number[] = [];
  for (let v = min; v <= max + 1e-9; v += step) yTicks.push(Math.round(v * 100) / 100);

  // Time axis from the January or July before the first release to the one after the last.
  const half = (t: number, up: boolean) => {
    const d = new Date(t);
    const m = d.getUTCMonth() < 6 ? 0 : 6;
    return up ? Date.UTC(d.getUTCFullYear() + (m === 6 ? 1 : 0), m === 6 ? 0 : 6, 1) : Date.UTC(d.getUTCFullYear(), m, 1);
  };
  const t0 = half(pts[0].t, false), t1 = half(pts[pts.length - 1].t, true);
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const xTicks: number[] = [];
  for (let d = new Date(t0); d.getTime() <= t1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 6, 1))) xTicks.push(d.getTime());

  // Models released within three weeks of each other are set side by side, and their names are
  // stacked in one column so that they do not collide.
  const clusters: (typeof pts)[] = [];
  for (const p of pts) {
    const c = clusters[clusters.length - 1];
    if (c && p.t - c[0].t < 21 * DAY) c.push(p);
    else clusters.push([p]);
  }
  const mids = clusters.map((c) => x(c.reduce((s, p) => s + p.t, 0) / c.length));
  const placed = clusters.flatMap((c, i) => {
    const marks = c.map((p, j) => ({ ...p, px: mids[i] + (j - (c.length - 1) / 2) * 16, py: y(p.v) }));
    // Names go to the right of the marks, or to the left when the next models are close and there is more room behind.
    const next = i < clusters.length - 1 ? mids[i + 1] - mids[i] : Infinity, prev = i > 0 ? mids[i] - mids[i - 1] : mids[i] - L;
    const left = next < 130 && prev > 130;
    const edge = left ? Math.min(...marks.map((p) => p.px)) - 12 : Math.max(...marks.map((p) => p.px)) + 12;
    const order = [...marks].sort((a, b) => a.py - b.py);
    const ly = order.map((p) => p.py);
    for (let k = 1; k < ly.length; k++) ly[k] = Math.max(ly[k], ly[k - 1] + 15);
    const over = Math.max(0, ly[ly.length - 1] - (H - B - 6));
    return order.map((p, k) => ({ ...p, left, lx: edge, ly: ly[k] - over }));
  });

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[720px]" role="img" aria-label={`${spec.label} for each model, by release date`}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === min ? "var(--rule)" : "var(--line)"} strokeWidth={1} />
            <text x={L - 10} y={y(v) + 4} textAnchor="end" className="num fill-ink-faint font-mono text-[11px]">{measure === "spread" ? v.toFixed(1) : spec.format(v)}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={y(min)} y2={y(min) + 5} stroke="var(--rule)" strokeWidth={1} />
            <text x={x(t)} y={y(min) + 21} textAnchor="middle" className="fill-ink-faint font-mono text-[11px]">
              {new Date(t).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}
            </text>
          </g>
        ))}
        {ref !== null && (
          <g>
            <line x1={L} x2={W - R} y1={y(ref)} y2={y(ref)} stroke="var(--grid-talkie)" strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />
            <text x={W - R + 10} y={y(ref) + 4} className="fill-ink text-[12px]">Talkie 1930</text>
            <text x={W - R + 10} y={y(ref) + 19} className="num fill-ink-soft font-mono text-[11px]">{spec.format(ref)}</text>
          </g>
        )}
        {placed.map(({ r, m, v, px, py, left, lx, ly }) => {
          const range = spec.range(r);
          return (
            <g key={r.model}>
              <title>{`${m.name.replace(/ \(.*\)$/, "")}, released ${dateText(m.released!)}. ${spec.label}: ${spec.format(v)}${range ? ` (95% range ${spec.format(range[0])} to ${spec.format(range[1])})` : measure === "taken" ? ` of ${r.positions_in_key}` : ""}.`}</title>
              <rect x={px - 9} y={T} width={18} height={H - T - B} fill="transparent" />
              {range && <line x1={px} x2={px} y1={y(range[1])} y2={y(range[0])} stroke="var(--grid-frontier)" strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />}
              {Math.abs(ly - py) > 3 && <line x1={px} y1={py} x2={lx + (left ? 3 : -3)} y2={ly} stroke="var(--line)" strokeWidth={1} />}
              <Mark maker={m.maker} x={px} y={py} />
              {/* A halo in the page colour keeps grid and reference lines from striking through a name. */}
              <text x={lx} y={ly + 4} textAnchor={left ? "end" : "start"} className="fill-ink text-[12px]" stroke="var(--bg)" strokeWidth={5} strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
                {short(m.name)} <tspan className="num fill-ink-soft font-mono text-[11px]">{spec.format(v)}</tspan>
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function TrendLegend() {
  const item = "inline-flex items-center gap-1.5";
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11.5px] text-ink-soft">
      <li className={item}>
        <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: "var(--grid-frontier)" }} />
        OpenAI
      </li>
      <li className={item}>
        <span aria-hidden className="inline-block size-2.5 rounded-[2px]" style={{ background: "var(--grid-frontier)" }} />
        Anthropic
      </li>
      <li className={item}>
        <span aria-hidden className="inline-block h-0 w-4 border-t-2 border-dotted" style={{ borderColor: "var(--grid-talkie)" }} />
        Talkie 1930 chat, trained on text from before 1931
      </li>
    </ul>
  );
}
