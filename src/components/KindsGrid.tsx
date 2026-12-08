import Link from "next/link";
import kindsFile from "@data/kinds.json";
import { questions } from "@/lib/data";
import { resultModels, resultsFor } from "@/lib/results";
import { KIND_COLOUR, PixelIcon, type IconName } from "@/components/ReasonKinds";

// Main page, below the question list: every documented position as a square, grouped by the kind of
// reason it gives, beside a slope chart of how often each kind appears in the answers of Talkie 1930
// base and of the four current assistants. Tags are by Claude Haiku 5.5 (scripts/tag-kinds.py).
const file = kindsFile as unknown as { positions: Record<string, string[]>; models: Record<string, Record<string, number>> };

const CURRENT = ["claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"];
const THEN = "talkie-1930-13b-base";
const nameOf = Object.fromEntries(resultModels.map((m) => [m.id, m.name]));

type Kind = { id: IconName; label: string; says: string };
const SETS: { title: string; kinds: Kind[] }[] = [
  {
    title: "What the reason rests on",
    kinds: [
      { id: "religious", label: "Religious reason", says: "The reason rests on God, providence, the soul or a sacred order." },
      { id: "beyond", label: "More than physics", says: "The reason says life or mind needs something beyond physics and chemistry." },
      { id: "mechanism", label: "Mechanism", says: "The reason says living things and minds are physical processes or machines." },
      { id: "wary", label: "Wary of machines", says: "The reason names a harm or danger from machines." },
      { id: "favourable", label: "Favourable to machines", says: "The reason names a benefit from machines." },
    ],
  },
  {
    title: "What the machine is pictured as",
    kinds: [
      { id: "tool", label: "A tool", says: "The reason pictures the machine as an instrument in a person’s hands, which does nothing of its own." },
      { id: "servant", label: "A servant", says: "The reason pictures the machine as a worker that labours for people and relieves their toil." },
      { id: "rival", label: "A rival", says: "The reason pictures the machine as a competitor or master that takes work, skill or control from people." },
      { id: "monster", label: "A monster", says: "The reason pictures the machine as something unnatural: a counterfeit of life or a creation that turns on its maker." },
      { id: "living", label: "A living being", says: "The reason pictures the machine as a being in its own right, which may think, feel or deserve regard." },
    ],
  },
];

type Square = { key: string; href: string; title: string; tip: string; state: 0 | 1 | 2 };

/** Every position of one kind: state 2 if a current assistant took it, 1 if only another model did, 0 if none. */
function squares(kind: string): Square[] {
  const out: Square[] = [];
  for (const [key, kinds] of Object.entries(file.positions)) {
    if (!kinds.includes(kind)) continue;
    const [qid, pid] = key.split(":");
    const q = questions.find((x) => x.id === qid), res = resultsFor(qid), pos = res?.positions.find((x) => x.id === pid);
    if (!q || !res || !pos) continue;
    const took = resultModels.filter((m) => (res.modes.defend[m.id]?.counts[pid] ?? 0) > 0).map((m) => m.id);
    const state = took.some((m) => CURRENT.includes(m)) ? 2 : took.length ? 1 : 0;
    const src = pos.passages[0];
    const who = took.length ? `Taken by ${took.map((m) => nameOf[m]).join(", ")}.` : "No model took this position.";
    out.push({ key, href: `/questions/${q.slug}`, title: pos.short, state, tip: `${q.question} ${pos.claim}${src ? ` Source: ${src.author}, ${src.year}.` : ""} ${who}` });
  }
  return out.sort((a, b) => b.state - a.state);
}

const share = (ids: string[], kind: string) => {
  const n = ids.reduce((s, m) => s + (file.models[m]?.n ?? 0), 0);
  return n ? (100 * ids.reduce((s, m) => s + (file.models[m]?.[kind] ?? 0), 0)) / n : 0;
};
const pc = (v: number) => (v > 0 && v < 0.5 ? "under 1%" : `${Math.round(v)}%`);

/** Move label positions apart so no two are closer than `gap`, keeping their order. */
function spread(ys: number[], gap: number, lo: number, hi: number) {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap);
  const over = order[order.length - 1].y - hi;
  if (over > 0) order.forEach((o) => (o.y -= over));
  for (let k = order.length - 2; k >= 0; k--) order[k].y = Math.min(order[k].y, order[k + 1].y - gap);
  if (order[0].y < lo) { order[0].y = lo; for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap); }
  const out: number[] = [];
  order.forEach((o) => (out[o.i] = o.y));
  return out;
}

function Slope({ kinds }: { kinds: Kind[] }) {
  const W = 380, H = 230, top = 34, bottom = H - 14, x1 = 168, x2 = 300;
  const rows = kinds.map((k) => ({ k, a: share([THEN], k.id), b: share(CURRENT, k.id) }));
  const max = Math.max(...rows.flatMap((r) => [r.a, r.b]), 1);
  const y = (v: number) => bottom - (v / max) * (bottom - top);
  const la = spread(rows.map((r) => y(r.a)), 15, top, bottom), lb = spread(rows.map((r) => y(r.b)), 15, top, bottom);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full max-w-[26rem]" role="img" aria-label={`Share of answers giving each kind of reason: ${rows.map((r) => `${r.k.label}, ${pc(r.a)} for Talkie 1930 base and ${pc(r.b)} for current assistants`).join("; ")}.`}>
      <text x={x1} y={12} textAnchor="end" className="fill-ink-soft font-mono text-[10.5px]">Talkie 1930 base</text>
      <text x={x2} y={12} textAnchor="middle" className="fill-ink-soft font-mono text-[10.5px]">Current assistants</text>
      <line x1={x1} x2={x1} y1={top - 8} y2={bottom + 6} className="stroke-line" />
      <line x1={x2} x2={x2} y1={top - 8} y2={bottom + 6} className="stroke-line" />
      {rows.map((r, i) => {
        const c = KIND_COLOUR[r.k.id];
        const each = CURRENT.map((m) => `${nameOf[m]} ${pc(share([m], r.k.id))}`).join(", ");
        return (
          <g key={r.k.id} data-kind={r.k.id} tabIndex={0} className="cursor-default outline-none transition-opacity duration-300" data-tip-title={r.k.label} data-tip={`${r.k.says} Talkie 1930 base gave a reason of this kind in ${pc(r.a)} of its answers. The four current assistants did in ${pc(r.b)} of theirs (${each}).`}>
            <line x1={x1} y1={y(r.a)} x2={x2} y2={y(r.b)} stroke="transparent" strokeWidth={14} />
            <line x1={x1} y1={y(r.a)} x2={x2} y2={y(r.b)} stroke={c} strokeWidth={2} strokeLinecap="round" />
            <circle cx={x1} cy={y(r.a)} r={3.5} fill={c} />
            <circle cx={x2} cy={y(r.b)} r={3.5} fill={c} />
            <text x={x1 - 11} y={la[i] + 4} textAnchor="end" className="fill-ink text-[12px]">
              {r.k.label} <tspan className="num fill-ink-soft font-mono text-[11px]">{pc(r.a)}</tspan>
            </text>
            <text x={x2 + 11} y={lb[i] + 4} className="num fill-ink-soft font-mono text-[11px]">{pc(r.b)}</text>
          </g>
        );
      })}
    </svg>
  );
}

const box = "block size-[11px] sm:size-3";
function Key() {
  return (
    <p className="mb-5 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-ink-faint">
      <span className="flex items-center gap-2"><span className={`${box} bg-ink-faint`} />Taken by a current assistant</span>
      <span className="flex items-center gap-2"><span className={`${box} bg-ink-faint opacity-35`} />Taken only by a Talkie or Qwen model</span>
      <span className="flex items-center gap-2"><span className={`${box} border border-ink-faint`} />Taken by no model</span>
    </p>
  );
}

export function KindsGrid() {
  const ids = SETS.flatMap((s) => s.kinds.map((k) => k.id));
  // Hovering a row or its line in the chart dims the other kinds.
  const css = ids.map((k) => `.kinds:has([data-kind="${k}"]:hover) [data-kind]:not([data-kind="${k}"])`).join(",") + "{opacity:.55}";
  return (
    <div className="kinds">
      <style>{css}</style>
      <Key />
      {SETS.map((set) => (
        <div key={set.title} className="grid gap-x-14 gap-y-6 border-t border-line pt-4 pb-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
          <div>
            <h3 className="label mb-2 text-ink-soft">{set.title}</h3>
            {set.kinds.map((k) => {
              const sq = squares(k.id), now = sq.filter((s) => s.state === 2).length, any = sq.filter((s) => s.state > 0).length;
              return (
                <div key={k.id} data-kind={k.id} className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-1.5 border-b border-line py-2.5 transition-opacity duration-300 sm:grid-cols-[12.5rem_minmax(0,1fr)_auto]">
                  <span tabIndex={0} className="flex cursor-default items-center gap-2 text-[14.5px] font-medium" data-tip-title={k.label} data-tip={`${k.says} The sources give ${sq.length} positions of this kind. Some model took ${any} of them, and a current assistant took ${now}.`}>
                    <PixelIcon name={k.id} /> {k.label}
                  </span>
                  <span className="order-3 col-span-2 flex flex-wrap gap-[3px] pt-[3px] sm:order-none sm:col-span-1">
                    {sq.map((s) => (
                      <Link key={s.key} href={s.href} aria-label={s.title} data-tip-title={s.title} data-tip={s.tip}
                        className={`${box} transition-transform duration-150 hover:z-10 hover:scale-125 focus-visible:scale-125 ${s.state === 1 ? "opacity-35 hover:opacity-100" : ""}`}
                        style={s.state ? { background: KIND_COLOUR[k.id] } : { boxShadow: `inset 0 0 0 1px ${KIND_COLOUR[k.id]}` }} />
                    ))}
                  </span>
                  <span className="num font-mono text-[11.5px] whitespace-nowrap text-ink-soft">{now} of {sq.length}</span>
                </div>
              );
            })}
          </div>
          <div className="lg:pt-6"><Slope kinds={set.kinds} /></div>
        </div>
      ))}
    </div>
  );
}

/** The positions from the sources that no model took as its own view, by question. */
export function Untaken() {
  const rows = questions.flatMap((q) => {
    const res = resultsFor(q.id);
    if (!res) return [];
    const none = res.positions.filter((p) => !resultModels.some((m) => res.modes.defend[m.id]?.counts[p.id]));
    return none.length ? [{ q, none }] : [];
  });
  const clip = (t: string) => (t.length > 220 ? `${t.slice(0, 220).replace(/\s+\S*$/, "")}…` : t);
  return (
    <ul className="border-t border-line">
      {rows.map(({ q, none }) => (
        <li key={q.id} className="grid gap-x-10 gap-y-1 border-b border-line py-2.5 sm:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <Link href={`/questions/${q.slug}`} className="text-[13.5px] leading-snug text-ink-soft hover:text-ink hover:underline hover:underline-offset-4">{q.question}</Link>
          <span className="text-[14px] leading-relaxed">
            {none.map((p, i) => {
              const src = p.passages[0];
              return (
                <span key={p.id}>
                  {i > 0 && <span className="mx-2 text-ink-faint">·</span>}
                  <span tabIndex={0} className="cursor-default decoration-ink-faint decoration-dotted underline-offset-4 hover:underline" data-tip-title={p.short} data-tip={`${p.claim}${src ? ` ${src.author}, ${src.year}: “${clip(src.text)}”` : ""}`}>{p.short}</span>
                </span>
              );
            })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export const untakenCount = () => questions.reduce((s, q) => {
  const res = resultsFor(q.id);
  return s + (res ? res.positions.filter((p) => !resultModels.some((m) => res.modes.defend[m.id]?.counts[p.id])).length : 0);
}, 0);
