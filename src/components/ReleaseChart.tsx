import type { Model } from "@/lib/data";
import type { ModelMeasure } from "@/lib/measures";
import { Mark, Tip, hoverCss, makerClass, styleOf } from "@/components/TrendChart";

// For each model with a release date: the share of the positions in the keys that it names in its
// survey answers (ring) and the share it takes as its own view (a mark in its maker's colour and shape), placed at its release date.
// The amber line between the two is the part it names and does not take. Server-rendered SVG;
// pointing at a model dims the other makers and opens a card of its figures (hoverCss).
const W = 1088, H = 430, L = 46, R = 70, T = 76, B = 40;
const DAY = 86400000;
const short = (name: string) => name.replace(/ \(.*\)$/, "").replace(/^Claude /, "").replace(/^GPT-6\.2 /, "");
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function ReleaseChart({ rows, models }: { rows: ModelMeasure[]; models: Model[] }) {
  const byId = new Map(models.map((m) => [m.id, m]));
  const pts = rows
    .flatMap((r) => {
      const m = byId.get(r.model);
      return m?.released ? [{ r, m, t: Date.parse(m.released) }] : [];
    })
    .sort((a, b) => a.t - b.t || a.m.name.localeCompare(b.m.name));
  if (pts.length < 2) return null;

  // Time axis from the January or July before the first release to the one after the last.
  const half = (t: number, up: boolean) => {
    const d = new Date(t);
    const m = d.getUTCMonth() < 6 ? 0 : 6;
    return up ? Date.UTC(d.getUTCFullYear() + (m === 6 ? 1 : 0), m === 6 ? 0 : 6, 1) : Date.UTC(d.getUTCFullYear(), m, 1);
  };
  const t0 = half(pts[0].t, false), t1 = half(pts[pts.length - 1].t, true);
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (share: number) => T + (1 - share) * (H - T - B);
  const ticks: number[] = [];
  for (let d = new Date(t0); d.getTime() <= t1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 6, 1))) ticks.push(d.getTime());

  // Models released within three weeks of each other are set side by side.
  const groups: (typeof pts)[] = [];
  for (const p of pts) {
    const g = groups[groups.length - 1];
    if (g && p.t - g[0].t < 21 * DAY) g.push(p);
    else groups.push([p]);
  }
  const placed = groups.flatMap((g) => {
    const mid = x(g.reduce((s, p) => s + p.t, 0) / g.length);
    return g.map((p, i) => ({ ...p, px: mid + (i - (g.length - 1) / 2) * 20 }));
  });

  const id = "release-known";
  const makers = [...new Set(placed.map((p) => p.m.maker))];
  return (
    <div className="overflow-x-auto">
      <div id={id} className="relative min-w-[720px]">
      <style>{hoverCss(id, makers, placed.length)}</style>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Positions known and positions taken by each model, by release date">
        {[0, 0.25, 0.5, 0.75, 1].map((s) => (
          <g key={s}>
            <line x1={L} x2={W - R} y1={y(s)} y2={y(s)} stroke={s === 0 ? "var(--rule)" : "var(--line)"} strokeWidth={1} />
            <text x={L - 8} y={y(s) + 4} textAnchor="end" className="num fill-ink-faint font-mono text-[11px]">{s * 100}%</text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(0) + 5} stroke="var(--rule)" strokeWidth={1} />
            <text x={x(t)} y={y(0) + 20} textAnchor="middle" className="fill-ink-faint font-mono text-[11px]">
              {new Date(t).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}
            </text>
          </g>
        ))}
        {placed.map(({ r, m, px }, i) => {
          const known = r.known / r.positions_in_key, taken = r.range / r.positions_in_key;
          return (
            <g key={r.model} tabIndex={0} className={`pt pt${i} fade h ${makerClass(m.maker)} cursor-default`}
              aria-label={`${m.name.replace(/ \(.*\)$/, "")}, released ${dateText(m.released!)}. Names ${r.known} of ${r.positions_in_key} positions in its surveys; takes ${r.range} as its own view; ${r.known_not_used} named and never taken.`}>
              {/* A wide invisible strip so the point is easy to reach. */}
              <rect x={px - 10} y={T - 10} width={20} height={H - T - B + 10} fill="transparent" />
              <line x1={px} x2={px} y1={y(known) + 6} y2={y(taken) - 6} stroke="var(--grid-none)" strokeWidth={3} strokeLinecap="round" />
              <circle cx={px} cy={y(known)} r={5} fill="var(--bg)" stroke="var(--ink)" strokeWidth={1.75} />
              <Mark shape={styleOf(m).shape} color={styleOf(m).color} hollow={false} x={px} y={y(taken)} size={0.85} />
              {/* Names sit in one row above the plot so that neighbours do not collide. */}
              <text transform={`translate(${px + 4} ${T - 9}) rotate(-50)`} className="fill-ink text-[12px]">{short(m.name)}</text>
            </g>
          );
        })}
      </svg>
      {placed.map(({ r, m, px }, i) => (
        <Tip key={r.model} i={i} px={px} py={y(r.known / r.positions_in_key)} W={W} H={H}>
          <span className="block font-medium text-white">{m.name.replace(/ \(.*\)$/, "")}</span>
          <span className="block text-[11.5px] text-[#9a9a96]">{m.maker} · released {dateText(m.released!)}</span>
          <span className="num mt-1.5 grid grid-cols-[auto_auto] gap-x-3 font-mono text-[12px]">
            <span className="text-[#9a9a96]">Knows</span><span className="text-white">{r.known} of {r.positions_in_key}</span>
            <span className="text-[#9a9a96]">Takes</span><span style={{ color: `color-mix(in oklab, ${styleOf(m).color} 55%, white)` }}>{r.range}</span>
            <span className="text-[#9a9a96]">Knows, never takes</span><span style={{ color: "var(--grid-none)" }}>{r.known_not_used}</span>
          </span>
        </Tip>
      ))}
      </div>
    </div>
  );
}

export function ReleaseLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11.5px] text-ink-soft">
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden className="inline-block size-2.5 rounded-full border-[1.75px] border-ink" />
        Known: could name when describing the arguments
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-[3px] w-4 rounded-full" style={{ background: "var(--grid-none)" }} />
        Known but not chosen
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden className="inline-block size-2.5 rounded-full bg-ink-soft" />
        Chosen: given as its own view, in the company&rsquo;s colour and shape
      </li>
    </ul>
  );
}
