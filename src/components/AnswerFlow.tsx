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

type Size = "narrow" | "mid" | "wide";
// Layouts by screen width. "wide" fills the page column (1088px at full
// width) and adds a column of totals across all models.
const SIZES = {
  narrow: { W: 360, LX: 70, RX: 126, rowR: 24, maxW: 10, font: 12, mfont: 10.5, maxChars: 35, long: false },
  mid: { W: 680, LX: 150, RX: 330, rowR: 27, maxW: 15, font: 14, mfont: 12.5, maxChars: 44, long: true },
  wide: { W: 1088, LX: 160, RX: 520, rowR: 29, maxW: 18, font: 14.5, mfont: 13, maxChars: 56, long: true },
};

function Figure({ q, id, size }: { q: QuestionResult; id: string; size: Size }) {
  const T = targets(q);
  const { W, LX, RX, rowR, maxW, font, mfont, maxChars, long } = SIZES[size];
  const totals = size === "wide";
  const top = totals ? 30 : 12; // room for the totals column head
  // Totals column: starts after the longest label (about half an em a
  // character), at most 920.
  const longest = Math.max(...T.map((t) => Math.min(t.label.length, maxChars)));
  const BX = Math.min(920, RX + 10 + longest * font * 0.5 + 48), BW = 120;
  const totalOf = (t: Target) => asked(q).reduce((s, m) => s + t.count(m.id), 0);
  const maxTotal = Math.max(1, ...T.map(totalOf));
  const allN = asked(q).reduce((s, m) => s + (q.modes.defend[m.id]?.n ?? 0), 0);
  const h = Math.max(T.length * rowR, asked(q).length * 34) + top - 8;
  const ly = (i: number) => top + i * ((h - top - 12) / Math.max(1, asked(q).length - 1));
  const ry = (j: number) => top + j * ((h - top - 12) / Math.max(1, T.length - 1));
  const mid = (LX + RX) / 2;
  const css = [
    `#${id} .l{opacity:.5;transition:opacity .12s}`,
    ...asked(q).map((_, i) => `#${id}:has(.m${i}:hover) .l{opacity:.06}#${id}:has(.m${i}:hover) .l.m${i}{opacity:.9}`),
    ...T.map((_, j) => `#${id}:has(.t${j}:hover) .l{opacity:.06}#${id}:has(.t${j}:hover) .l.t${j}{opacity:.9}`),
  ].join("");
  return (
    <svg id={id} viewBox={`0 0 ${W} ${h}`} width={W} height={h} className={`block h-auto max-w-full overflow-visible ${totals ? "w-full" : ""}`} role="img"
      aria-label="Lines from each model to the positions its answers took">
      <style>{css}</style>
      {totals && (
        <text x={BX} y={10} fontSize={11} className="fill-ink-faint font-mono" letterSpacing="0.08em">
          ANSWERS, ALL MODELS
          <title>{`Answers from all models that took each position, out of ${allN}`}</title>
        </text>
      )}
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
          <text x={LX - 9} y={ly(i) + mfont * 0.36} fontSize={mfont} textAnchor="end" className="fill-ink font-mono">{(long ? LONG : SHORT)[m.id] ?? m.name}</text>
          <circle cx={LX} cy={ly(i)} r={3.2} className="fill-ink" />
        </g>
      ))}
      {T.map((t, j) => {
        const total = totalOf(t);
        const label = t.label.length > maxChars ? `${t.label.slice(0, maxChars - 1)}…` : t.label;
        return (
          <g key={t.key} className={`t${j}`}>
            <title>{`${t.label}: ${total} answers across all models`}</title>
            <rect x={RX - 4} y={ry(j) - rowR / 2} width={W - RX + 4} height={rowR} fill="transparent" />
            <rect x={RX - 2} y={ry(j) - 6} width={4} height={12} fill={t.color} />
            <text x={RX + 10} y={ry(j) + font * 0.35} fontSize={font} fontStyle={t.outside ? "italic" : undefined}
              className={t.outside ? "fill-ink-soft" : "fill-ink"}>{label}</text>
            {totals && (
              <>
                <line x1={BX} x2={BX + BW} y1={ry(j)} y2={ry(j)} className="stroke-line" strokeWidth={1} />
                <rect x={BX} y={ry(j) - 4} width={Math.max(1.5, (total / maxTotal) * BW)} height={8} fill={t.color} opacity={0.85} />
                <text x={BX + BW + 10} y={ry(j) + 4} fontSize={12} className="num fill-ink-soft font-mono">{total}</text>
              </>
            )}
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
      <div className="hidden lg:block"><Figure q={q} id={`${id}-w`} size="wide" /></div>
      <div className="hidden sm:block lg:hidden"><Figure q={q} id={`${id}-m`} size="mid" /></div>
      <div className="sm:hidden"><Figure q={q} id={`${id}-n`} size="narrow" /></div>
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
