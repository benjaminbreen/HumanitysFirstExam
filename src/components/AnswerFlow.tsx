import { asked, partColor, type QuestionResult } from "@/lib/results";

// Where each model's own-view answers go: a line from the model to each
// position its answers took, as thick as the share of its answers. Answers
// outside the sources run to the groups of new arguments they make (italic).
// Hovering a model or a position keeps only its lines; that is done in CSS.

type Target = { key: string; label: string; color: string; outside?: boolean; count: (m: string) => number };

function targets(q: QuestionResult): Target[] {
  const c = (m: string, k: string) => q.modes.defend[m]?.counts[k] ?? 0;
  const total = (f: (m: string) => number) => asked(q).reduce((s, m) => s + f(m.id), 0);
  const groups = q.outsideGroups.filter((g) => !/^miscellaneous/i.test(g.label) && total((m) => c(m, g.key)) >= 5);
  const list: Target[] = [
    ...q.positions.map((p) => ({ key: p.id, label: p.short, color: partColor[p.dir], count: (m: string) => c(m, p.id) })),
    ...q.groups.map((g) => ({ key: g.id, label: `${q.labels[g.dir]}, reason not in the sources`, color: partColor[g.dir], outside: true, count: (m: string) => c(m, g.id) })),
    ...groups.map((g) => ({ key: g.key, label: g.label, color: partColor.outside, outside: true, count: (m: string) => c(m, g.key) })),
    {
      key: "rest", label: groups.length ? "Other arguments outside the sources" : "Outside the sources", color: partColor.outside, outside: true,
      count: (m: string) => Math.max(0, c(m, "outside") - groups.reduce((s, g) => s + c(m, g.key), 0)),
    },
    { key: "unusable", label: "No usable answer", color: "var(--ans-other)", count: (m: string) => c(m, "unusable") },
  ];
  return list.filter((t) => total(t.count) > 0);
}

const SHORT: Record<string, string> = {
  "talkie-1930-13b-base": "T1930 base", "talkie-1930-13b-chat": "T1930 chat", "talkie-web-13b-base": "Tweb base",
  "qwen3.5-9b-base": "Qwen base", "qwen3.5-9b-chat": "Qwen chat",
  "claude-opus-5-5": "Opus 5.5", "claude-fable-5-2": "Fable 5.2", "gpt-6.2-sol": "Sol", "gpt-6.2-astra": "Astra", "gemini-4-neon": "Neon",
};
const LONG: Record<string, string> = {
  ...SHORT,
  "talkie-1930-13b-base": "Talkie 1930 base", "talkie-1930-13b-chat": "Talkie 1930 chat", "talkie-web-13b-base": "Talkie web base",
  "qwen3.5-9b-base": "Qwen3.5 9B base", "qwen3.5-9b-chat": "Qwen3.5 9B chat", "gemini-4-neon": "Gemini 4 Neon",
};

function Figure({ q, id, wide }: { q: QuestionResult; id: string; wide: boolean }) {
  const T = targets(q);
  const W = wide ? 680 : 360, LX = wide ? 150 : 70, RX = wide ? 330 : 126, rowR = wide ? 27 : 24, maxW = wide ? 15 : 10;
  const font = wide ? 14 : 12, mfont = wide ? 12.5 : 10.5, maxChars = wide ? 44 : 35;
  const h = Math.max(T.length * rowR, asked(q).length * 34) + 4;
  const ly = (i: number) => 12 + i * ((h - 24) / Math.max(1, asked(q).length - 1));
  const ry = (j: number) => 12 + j * ((h - 24) / Math.max(1, T.length - 1));
  const mid = (LX + RX) / 2;
  const css = [
    `#${id} .l{opacity:.5;transition:opacity .12s}`,
    ...asked(q).map((_, i) => `#${id}:has(.m${i}:hover) .l{opacity:.06}#${id}:has(.m${i}:hover) .l.m${i}{opacity:.9}`),
    ...T.map((_, j) => `#${id}:has(.t${j}:hover) .l{opacity:.06}#${id}:has(.t${j}:hover) .l.t${j}{opacity:.9}`),
  ].join("");
  return (
    <svg id={id} viewBox={`0 0 ${W} ${h}`} width={W} height={h} className="block h-auto max-w-full overflow-visible" role="img"
      aria-label="Lines from each model to the positions its answers took">
      <style>{css}</style>
      {asked(q).map((m, i) => {
        const r = q.modes.defend[m.id];
        return T.map((t, j) => {
          const n = t.count(m.id);
          if (!n || !r) return null;
          const w = Math.max(1, (n / r.n) * maxW);
          const y1 = ly(i), y2 = ry(j);
          return (
            <path key={`${m.id}-${t.key}`} className={`l m${i} t${j}`} d={`M${LX + 5} ${y1}C${mid} ${y1} ${mid} ${y2} ${RX - 5} ${y2}`}
              fill="none" stroke={t.color} strokeWidth={w}>
              <title>{`${m.name}: ${n} of ${r.n} answers. ${t.label}`}</title>
            </path>
          );
        });
      })}
      {asked(q).map((m, i) => (
        <g key={m.id} className={`m${i}`}>
          <rect x={0} y={ly(i) - 12} width={LX + 8} height={24} fill="transparent" />
          <text x={LX - 9} y={ly(i) + mfont * 0.36} fontSize={mfont} textAnchor="end" className="fill-ink font-mono">{(wide ? LONG : SHORT)[m.id] ?? m.name}</text>
          <circle cx={LX} cy={ly(i)} r={3.2} className="fill-ink" />
        </g>
      ))}
      {T.map((t, j) => {
        const total = asked(q).reduce((s, m) => s + t.count(m.id), 0);
        const label = t.label.length > maxChars ? `${t.label.slice(0, maxChars - 1)}…` : t.label;
        return (
          <g key={t.key} className={`t${j}`}>
            <title>{`${t.label}: ${total} answers across all models`}</title>
            <rect x={RX - 4} y={ry(j) - rowR / 2} width={W - RX + 4} height={rowR} fill="transparent" />
            <rect x={RX - 2} y={ry(j) - 6} width={4} height={12} fill={t.color} />
            <text x={RX + 10} y={ry(j) + font * 0.35} fontSize={font} fontStyle={t.outside ? "italic" : undefined}
              className={t.outside ? "fill-ink-soft" : "fill-ink"}>{label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function AnswerFlow({ q, id }: { q: QuestionResult; id: string }) {
  const never = q.positions.filter((p) => !asked(q).some((m) => q.modes.defend[m.id]?.counts[p.id])).length;
  return (
    <figure className="m-0">
      <div className="hidden sm:block"><Figure q={q} id={`${id}-w`} wide /></div>
      <div className="sm:hidden"><Figure q={q} id={`${id}-n`} wide={false} /></div>
      <figcaption className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-2 text-[14px] text-ink-soft">
        {never > 0 && <span>{never} of the {q.positions.length} positions in the sources were taken by no model{q.draft ? " asked" : ""}.</span>}
        <span className="flex flex-wrap gap-x-4 font-mono text-[11.5px]">
          {(["yes", "partly", "no", "other"] as const).filter((d) => q.positions.some((p) => p.dir === d) || q.groups.some((g) => g.dir === d)).map((d) => (
            <span key={d} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: partColor[d] }} />
              {q.labels[d]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: partColor.outside }} />
            <i>Outside the sources</i>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
