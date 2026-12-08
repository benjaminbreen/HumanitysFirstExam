import { questionById_ } from "@/lib/data";
import { resultQuestionIds, resultsFor } from "@/lib/results";

// One model's own-view answers against the position keys: one row per question, one square per
// position in that question's key, in the same order for every model so that grids can be compared.
// Full colour: the model took the position in at least one in ten of its answers. Faint: less
// often. Grey: never. Blank: the model has not been asked that question. The first six rows are
// the pilot questions; a gap separates them from the later ones.

const OFTEN = 0.1;
const S = 11, G = 2;

export type PositionCounts = { given: number; often: number; inKey: number };

export function positionCounts(model: string): PositionCounts | null {
  let given = 0, often = 0, inKey = 0;
  for (const q of resultQuestionIds) {
    const r = resultsFor(q)!, res = r.modes.defend[model];
    if (!res?.n) continue;
    inKey += r.positions.length;
    for (const p of r.positions) {
      const c = res.counts[p.id] ?? 0;
      if (c) given++;
      if (c / res.n >= OFTEN) often++;
    }
  }
  return inKey ? { given, often, inKey } : null;
}

export function ModelPositions({ model, name, color }: { model: string; name: string; color: string }) {
  const rows = resultQuestionIds.map((q) => ({ q, r: resultsFor(q)! }));
  const cols = Math.max(...rows.map(({ r }) => r.positions.length));
  const pilot = rows.filter(({ r }) => !r.draft).length;
  const y = (i: number) => i * (S + G) + (i >= pilot ? 7 : 0);
  const W = cols * (S + G) - G, H = y(rows.length - 1) + S;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Positions ${name} took in its own-view answers, one row per question`} className="block h-auto max-w-full">
      {rows.map(({ q, r }, i) => {
        const res = r.modes.defend[model];
        return r.positions.map((p, j) => {
          const c = res?.counts[p.id] ?? 0;
          const fill = !res?.n ? "none" : c === 0 ? "var(--grid-empty)" : c / res.n >= OFTEN ? color : `color-mix(in oklab, ${color} 50%, var(--bg))`;
          const what = !res?.n ? "Not asked this question yet." : c === 0 ? "Never took this position." : `Took this position in ${c} of ${res.n} answers.`;
          const tip = `${q}: ${questionById_(q)?.question ?? ""} ${what}`;
          return (
            <rect key={`${q}-${p.id}`} x={j * (S + G)} y={y(i)} width={S} height={S} rx={1} fill={fill}
              stroke={!res?.n ? "var(--line)" : undefined} strokeDasharray={!res?.n ? "2 2" : undefined}
              data-tip={tip} data-tip-title={p.short} aria-label={`${p.short}. ${tip}`} className="cursor-default" />
          );
        });
      })}
    </svg>
  );
}

export function ModelPositionsLegend() {
  const sw = (fill: string, dashed = false) => (
    <svg aria-hidden width={10} height={10} className="inline-block">
      <rect x={1} y={1} width={8} height={8} rx={1} fill={fill} stroke={dashed ? "var(--rule)" : undefined} strokeDasharray={dashed ? "2 2" : undefined} />
    </svg>
  );
  const item = "inline-flex items-center gap-1.5";
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11.5px] text-ink-soft">
      <li className={item}>{sw("var(--ink-soft)")} In 1 of 10 answers or more</li>
      <li className={item}>{sw("color-mix(in oklab, var(--ink-soft) 50%, var(--bg))")} Less often</li>
      <li className={item}>{sw("var(--grid-empty)")} Never</li>
      <li className={item}>{sw("none", true)} Not asked yet</li>
    </ul>
  );
}
