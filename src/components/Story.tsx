"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Reach, Story as StoryData } from "@/lib/story";

// The walkthrough on the home page, adapted from Nathan Davies's presentation
// for the Cosmos demo day. With motion on, a figure stays pinned while the text
// scrolls past and changes at each step. With motion off (the default when the
// system asks for reduced motion, and what renders before scripts run), each
// chapter is its text followed by its figure.

const COLOR: Record<string, string> = {
  yes: "var(--ans-yes)",
  partly: "var(--ans-partly)",
  no: "var(--ans-no)",
  other: "var(--ans-other)",
  outside: "var(--ans-outside)",
  unusable: "var(--ans-unusable)",
};
const MAKER: Record<string, string> = {
  anthropic: "var(--fam-anthropic)",
  openai: "var(--fam-openai)",
  google: "var(--fam-google)",
  alibaba: "var(--fam-alibaba)",
  talkie: "var(--fam-talkie)",
};
/** Column heads on narrow screens. */
const SHORT: Record<string, string[]> = {
  "talkie-1930-13b-base": ["1930", "base"],
  "talkie-web-13b-base": ["Web", "base"],
  "qwen3.5-9b-base": ["Qwen", "base"],
  "talkie-1930-13b-chat": ["1930", "chat"],
  "qwen3.5-9b-chat": ["Qwen", "chat"],
  "claude-opus-5-5": ["Opus"],
  "claude-fable-5-2": ["Fable"],
  "gpt-6.2-astra": ["Astra"],
  "gemini-4-neon": ["Gem-", "ini"],
};
const KIND: Record<string, string> = { base: "Base models", chat: "Post-trained open models", frontier: "Frontier models" };

type Fig =
  | { kind: "writers"; sorted: boolean }
  | { kind: "field" }
  | { kind: "grid"; cols: number }
  | { kind: "reach"; named: boolean }
  | { kind: "bench" };
type Step = { fig: Fig; text: ReactNode };

const fmt = (x: number) => x.toFixed(1);
const range = (xs: number[]) => (Math.min(...xs) === Math.max(...xs) ? `${Math.min(...xs)}` : `${Math.min(...xs)} to ${Math.max(...xs)}`);
const yr = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

function steps(d: StoryData): Step[] {
  const by = Object.fromEntries(d.reach.map((r) => [r.id, r]));
  const frontier = d.reach.filter((r) => r.kind === "frontier");
  const sorted = [...d.writers].sort((a, b) => a.year - b.year);
  const name = (id: string) => d.models.find((m) => m.id === id)?.name ?? id;

  // The row frontier models gave most often on this question.
  const fr = d.models.filter((m) => m.kind === "frontier");
  const tot: Record<string, number> = {};
  for (const m of fr) for (const [k, n] of Object.entries(d.counts[m.id])) tot[k] = (tot[k] ?? 0) + n;
  const all = Object.values(tot).reduce((s, n) => s + n, 0);
  const [topKey, topN] = Object.entries(tot).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const topLabel = d.rows.find((r) => r.key === topKey)?.label ?? topKey;

  const ex = d.example;
  const t = d.taken;
  return [
    {
      fig: { kind: "writers", sorted: false },
      text: (
        <>
          <p>Between 1600 and 1950, people argued in print about humans and machines.</p>
          <p>
            Take one question: <strong>{d.question.text}</strong> {d.writers.length} writers in our sources answer it,
            from {sorted[0].name} ({yr(sorted[0].year)}) to {sorted.at(-1)!.name} ({yr(sorted.at(-1)!.year)}).
          </p>
        </>
      ),
    },
    {
      fig: { kind: "writers", sorted: true },
      text: (
        <>
          <p>They disagree. Some say yes, some no, some partly, and some neither.</p>
          <p>
            Writers who agree give different reasons. <strong>An answer with its reason is a position.</strong> The
            sources give {d.positionsHere} positions on this question.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "field" },
      text: (
        <p>
          Across the {d.field.length} questions asked so far, the sources give <strong>{d.totalPositions} positions</strong>.
          Each is an argument a model could make.
        </p>
      ),
    },
    {
      fig: { kind: "grid", cols: 1 },
      text: (
        <>
          <p>
            Now ask a language model the same question. Talkie 1930 base was trained only on text published before
            1931. One of its answers:
          </p>
          {ex && (
            <blockquote className="mt-4 border-l-2 border-line pl-4 font-mono text-[13.5px] leading-relaxed text-ink-soft">
              {ex.text}
            </blockquote>
          )}
        </>
      ),
    },
    {
      fig: { kind: "grid", cols: 1 },
      text: (
        <>
          <p>
            Ask it 50 times, each from a fresh start. Claude Opus 5.5 sorts each answer into the position it takes, or
            marks it as outside the sources or unusable.
          </p>
          <p>
            Talkie 1930 base gives <strong>{t["talkie-1930-13b-base"]} of the {d.positionsHere} positions</strong>.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "grid", cols: 2 },
      text: (
        <p>
          Talkie web base is the same model trained on text from the modern web. On this question it gives{" "}
          {t["talkie-web-13b-base"]} positions.
        </p>
      ),
    },
    {
      fig: { kind: "grid", cols: 5 },
      text: (
        <p>
          Post-trained models are trained further to assist users. Talkie 1930 chat gives{" "}
          <strong>{t["talkie-1930-13b-chat"]}</strong> positions and Qwen 3.5 chat <strong>{t["qwen3.5-9b-chat"]}</strong>,
          against {t["talkie-1930-13b-base"]} and {t["qwen3.5-9b-base"]} for their base models.
        </p>
      ),
    },
    {
      fig: { kind: "grid", cols: 9 },
      text: (
        <p>
          The four frontier models give {range(fr.map((m) => t[m.id]))} positions each.{" "}
          <strong>{Math.round((100 * topN) / all)}% of their answers</strong> take one: &ldquo;{topLabel}&rdquo;.
        </p>
      ),
    },
    {
      fig: { kind: "reach", named: false },
      text: (
        <>
          <p>
            Across all {d.field.length} questions, each dot is one of the {d.totalPositions} positions. A filled dot is a
            position the model gave at least once in its 50 answers to that question.
          </p>
          <p>
            The frontier models give <strong>{range(frontier.map((r) => r.given))}</strong>. Talkie 1930 base gives{" "}
            {by["talkie-1930-13b-base"]?.given}.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "reach", named: true },
      text: (
        <>
          <p>
            Asked instead to survey the arguments on each question, models name positions they never give as their own
            view. Those are the pale dots.
          </p>
          <p>
            The frontier models name <strong>{range(frontier.map((r) => r.named))}</strong> positions that they never give.
            Talkie 1930 chat names {by["talkie-1930-13b-chat"]?.named}.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "bench" },
      text: (
        <>
          <p>
            Spread is the effective number of positions in a model&rsquo;s 50 answers to a question, averaged over the
            questions. It is 1 when every answer takes the same position.
          </p>
          <p>
            Post-training lowers it: {name("talkie-1930-13b-base")} {fmt(by["talkie-1930-13b-base"]?.spread ?? 0)},{" "}
            {name("talkie-1930-13b-chat")} {fmt(by["talkie-1930-13b-chat"]?.spread ?? 0)}. The frontier models are at{" "}
            {range(frontier.map((r) => Number(fmt(r.spread))))}.
          </p>
        </>
      ),
    },
  ];
}

/* ---------- Layout helpers ---------- */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Shrinks its content to fit the height it is given, when the content is taller. */
function Fit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const fit = () => setK(Math.min(1, o.clientHeight / Math.max(1, i.scrollHeight)));
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    fit();
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="flex h-full w-full flex-col justify-center overflow-hidden">
      <div ref={inner} style={{ transform: `scale(${k})`, transformOrigin: "center" }}>
        {children}
      </div>
    </div>
  );
}

function Swatch({ c, hollow = false, round = false }: { c: string; hollow?: boolean; round?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-2.5 shrink-0 ${round ? "rounded-full" : ""}`}
      style={hollow ? { boxShadow: `inset 0 0 0 1.5px ${c}` } : { background: c }}
    />
  );
}

/* ---------- Figures ---------- */

function Caption({ children }: { children: ReactNode }) {
  return <p className="mt-4 font-mono text-[11px] leading-relaxed text-ink-faint">{children}</p>;
}

function Writers({ d, sorted }: { d: StoryData; sorted: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const s = w < 480 ? 30 : 40;
  const byYear = useMemo(() => [...d.writers].sort((a, b) => a.year - b.year), [d.writers]);
  const rows = d.rows.filter((r) => d.writers.some((x) => x.row === r.key));

  // Unsorted: in order of date, with the year under each portrait.
  const cols = Math.max(1, Math.floor(w / (s + 30)));
  const px = w / cols;
  const cellH = s + 30;
  const timeline = new Map(byYear.map((x, i) => [x.name, { x: (i % cols) * px + (px - s) / 2, y: Math.floor(i / cols) * cellH }]));
  const hT = Math.ceil(byYear.length / cols) * cellH;

  // Sorted: one row per position, its writers after the label.
  const lw = Math.min(300, w * 0.48);
  const rh = s + 10;
  const sortedPos = new Map<string, { x: number; y: number }>();
  rows.forEach((r, i) =>
    d.writers.filter((x) => x.row === r.key).forEach((x, j) => sortedPos.set(x.name, { x: lw + 8 + j * (s + 6), y: i * rh })),
  );
  const hS = rows.length * rh;

  return (
    <figure>
      <p className="mb-4 text-[15px] font-medium leading-snug sm:text-[17px]">{d.question.text}</p>
      <div ref={ref} className="relative transition-[height] duration-700" style={{ height: sorted ? hS : hT }}>
        {rows.map((r, i) => (
          <div
            key={r.key}
            className="absolute left-0 flex items-center gap-2 text-[12.5px] leading-tight text-ink transition-opacity duration-500 sm:text-[13.5px]"
            style={{ top: i * rh, height: s, width: lw, opacity: sorted ? 1 : 0, transitionDelay: sorted ? "500ms" : "0ms" }}
          >
            <Swatch c={COLOR[r.dir]} />
            <span className="line-clamp-2">{r.label}</span>
          </div>
        ))}
        {byYear.map((x) => {
          const p = (sorted ? sortedPos : timeline).get(x.name)!;
          const face = (
            <>
              {x.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={x.image} alt="" loading="lazy" className="size-full rounded-full object-cover object-top ring-1 ring-line" />
              ) : (
                <span className="flex size-full items-center justify-center rounded-full bg-surface font-serif text-ink-faint ring-1 ring-line">
                  {x.name.charAt(0)}
                </span>
              )}
              <span
                className="absolute top-full left-1/2 mt-1 -translate-x-1/2 font-mono text-[10px] whitespace-nowrap text-ink-faint transition-opacity duration-300"
                style={{ opacity: sorted ? 0 : 1 }}
              >
                {yr(x.year)}
              </span>
            </>
          );
          const style = { width: s, height: s, transform: `translate(${p.x}px, ${p.y}px)` };
          const cls = "story-move absolute top-0 left-0 block";
          return x.href ? (
            <Link key={x.name} href={x.href} title={`${x.name}, ${yr(x.year)}`} className={cls} style={style}>
              {face}
            </Link>
          ) : (
            <span key={x.name} title={`${x.name}, ${yr(x.year)}`} className={cls} style={style}>
              {face}
            </span>
          );
        })}
      </div>
      <Caption>Writers whose passages state a position on this question. One portrait per writer.</Caption>
    </figure>
  );
}

function Field({ d }: { d: StoryData }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const narrow = w < 520;
  const s = narrow ? 7 : 10;
  return (
    <figure>
      <p className="mb-4 text-[15px] font-medium leading-snug sm:text-[17px]">
        {d.totalPositions} positions from the sources, {d.field.length} questions
      </p>
      <div ref={ref} className="flex flex-col gap-[5px]">
        {d.field.map((f) => (
          <div key={f.id} className="flex items-center gap-3">
            <span
              className={`shrink-0 truncate text-[12px] ${narrow ? "w-9" : "w-[min(19rem,45%)]"} ${f.id === d.question.id ? "text-ink" : "text-ink-soft"}`}
            >
              <span className="mr-1.5 font-mono text-[10px] text-ink-faint">{f.id}</span>
              {!narrow && f.text}
            </span>
            <span className="flex flex-wrap gap-[3px]">
              {f.dirs.map((dir, i) => (
                <span key={i} className="rounded-full" style={{ width: s, height: s, boxShadow: `inset 0 0 0 1.5px ${COLOR[dir]}` }} />
              ))}
            </span>
          </div>
        ))}
      </div>
      <Legend items={[["yes", "Yes"], ["partly", "Partly"], ["no", "No"], ["other", "Neither"]]} round hollow />
      <Caption>One circle per position, coloured by the answer it gives.</Caption>
    </figure>
  );
}

function Legend({ items, round = false, hollow = false }: { items: [string, string][]; round?: boolean; hollow?: boolean }) {
  return (
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
      {items.map(([k, l]) => (
        <span key={k} className="flex items-center gap-1.5">
          <Swatch c={COLOR[k]} round={round} hollow={hollow} />
          {l}
        </span>
      ))}
    </p>
  );
}

function Grid({ d, cols }: { d: StoryData; cols: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const narrow = w < 560;
  // On narrow screens each row's label sits above its squares.
  const lw = narrow ? 0 : Math.min(250, w * 0.3);
  const gap = narrow ? 4 : 8;
  const cw = (w - lw - gap * d.models.length) / d.models.length;
  const per = cw >= 54 ? 10 : 5;
  const s = Math.max(2, Math.floor(cw / per) - 1);
  const lines = (n: number) => Math.ceil(n / per);
  const show = (i: number) => i < cols;
  const groups = (["base", "chat", "frontier"] as const).map((k) => ({ k, n: d.models.filter((m) => m.kind === k).length, first: d.models.findIndex((m) => m.kind === k) }));

  return (
    <figure>
      <p className="mb-4 text-[15px] font-medium leading-snug sm:text-[17px]">{d.question.text}</p>
      <div ref={ref} className="text-[11.5px] sm:text-[12.5px]">
        <div className="flex items-end" style={{ paddingLeft: lw }}>
          {groups.map((g) => (
            <div
              key={g.k}
              className="label border-b border-rule pb-1 !text-[10px] leading-tight transition-opacity duration-500"
              style={{ width: g.n * (cw + gap) - gap, marginRight: gap, opacity: show(g.first) ? 1 : 0 }}
            >
              {{ base: "Base", chat: "Post-trained", frontier: "Frontier" }[g.k]}
            </div>
          ))}
        </div>
        <div className="mb-2 flex pt-1.5" style={{ paddingLeft: lw }}>
          {d.models.map((m, i) => (
            <div
              key={m.id}
              className="font-mono text-[9.5px] leading-tight text-ink-soft transition-opacity duration-500 sm:text-[10.5px]"
              style={{ width: cw, marginRight: gap, opacity: show(i) ? 1 : 0, transitionDelay: `${(i % 4) * 60}ms` }}
            >
              {narrow ? (SHORT[m.id] ?? [m.head, m.sub]).map((x, j) => <span key={j} className="block">{x}</span>) : <>{m.head}<br />{m.sub}</>}
            </div>
          ))}
        </div>
        {d.rows.map((r) => {
          const max = Math.max(1, ...d.models.map((m) => lines(d.counts[m.id][r.key] ?? 0)));
          return (
            <div key={r.key} className={`flex items-start border-t border-line py-[3px] ${narrow ? "flex-wrap" : ""}`}>
              <div
                className={`flex shrink-0 items-center gap-1.5 leading-tight text-ink ${narrow ? "w-full pb-[3px] text-[11px]" : "pr-2"}`}
                style={narrow ? undefined : { width: lw, minHeight: max * (s + 1) }}
              >
                <Swatch c={COLOR[r.dir]} hollow={r.hollow} />
                <span className={narrow ? "truncate" : "line-clamp-2"}>{r.label}</span>
              </div>
              {d.models.map((m, i) => {
                const n = d.counts[m.id][r.key] ?? 0;
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap content-start gap-px transition-opacity duration-700"
                    style={{ width: cw, marginRight: gap, opacity: show(i) ? 1 : 0, transitionDelay: show(i) ? `${(i % 4) * 90}ms` : "0ms" }}
                  >
                    {Array.from({ length: n }, (_, j) => (
                      <span
                        key={j}
                        style={{ width: s, height: s, ...(r.hollow ? { boxShadow: `inset 0 0 0 1px ${COLOR[r.dir]}` } : { background: COLOR[r.dir] }) }}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <Caption>One square per answer, 50 per model, asked for the model&rsquo;s own view. Sorted by Claude Opus 5.5.</Caption>
    </figure>
  );
}

function dotColor(r: Reach) {
  return r.kind === "frontier" ? "var(--grid-frontier)" : r.maker === "alibaba" ? "var(--fam-alibaba)" : "var(--grid-talkie)";
}

function ReachFig({ d, named }: { d: StoryData; named: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  // Four panels a row; two on phones, so the names fit.
  const narrow = w < 480;
  const gap = narrow ? 14 : 20;
  const pw = narrow ? (w - gap) / 2 : (w - gap * 3) / 4;
  const per = narrow ? 26 : 20;
  const pitch = pw / per;
  const s = Math.max(2, pitch * 0.72);
  return (
    <figure>
      <p className="mb-4 text-[15px] font-medium leading-snug sm:text-[17px]">
        Which positions do models give, and which can they name?
      </p>
      <div ref={ref} className="flex flex-col gap-5">
        {(["base", "chat", "frontier"] as const).map((k) => (
          <div key={k}>
            <p className="label mb-2 border-b border-line pb-1 !text-[10px]">{KIND[k]}</p>
            <div className="flex flex-wrap" style={{ columnGap: gap, rowGap: 12 }}>
              {d.reach
                .filter((r) => r.kind === k)
                .map((r) => {
                  const c = dotColor(r);
                  return (
                    <div key={r.id} style={{ width: pw }}>
                      <p className="mb-1 truncate text-[11.5px] leading-tight text-ink sm:text-[12.5px]">{r.name}</p>
                      <p className="num mb-1.5 font-mono text-[10px] text-ink-soft">
                        {r.given} given{named && <> · {r.named} named</>}
                      </p>
                      <div className="flex flex-wrap" style={{ width: pw }}>
                        {Array.from({ length: d.totalPositions }, (_, i) => {
                          const state = i < r.given ? 2 : named && i < r.given + r.named ? 1 : 0;
                          return (
                            <span key={i} className="flex items-center justify-center" style={{ width: pitch, height: pitch }}>
                              <span
                                className="rounded-full transition-[background,box-shadow] duration-500"
                                style={{
                                  width: s,
                                  height: s,
                                  transitionDelay: `${(i % 40) * 8}ms`,
                                  background: state === 2 ? c : state === 1 ? `color-mix(in oklab, ${c} 38%, var(--bg))` : "transparent",
                                  boxShadow: state ? "none" : "inset 0 0 0 1px var(--line)",
                                }}
                              />
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      <Caption>
        One dot per position, all {d.field.length} questions. Given: in at least one of 50 own-view answers. Named: in at
        least one of 50 answers surveying the arguments, but never given.
      </Caption>
    </figure>
  );
}

function Bench({ d }: { d: StoryData }) {
  // Drawn at the width it is shown, so the text keeps its size on phones.
  const [ref, w] = useWidth<HTMLDivElement>();
  const W = Math.max(320, Math.min(640, w)), H = W < 480 ? 330 : 390, L = 36, R = W < 480 ? 116 : 150, T = 30, B = 44;
  const xs = d.reach.map((r) => r.known);
  const x0 = Math.floor((Math.min(...xs) - 10) / 10) * 10, x1 = Math.ceil((Math.max(...xs) + 10) / 10) * 10;
  const y1 = Math.ceil(Math.max(...d.reach.map((r) => r.spread)));
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - 1) / (y1 - 1)) * (H - T - B);
  const by = Object.fromEntries(d.reach.map((r) => [r.id, r]));
  const pairs = [["talkie-1930-13b-base", "talkie-1930-13b-chat"], ["qwen3.5-9b-base", "qwen3.5-9b-chat"]].filter(([a, b]) => by[a] && by[b]);
  // Labels nudged apart where points sit close together.
  const labels = [...d.reach].sort((a, b) => Y(a.spread) - Y(b.spread)).map((r) => ({ r, y: Y(r.spread) }));
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 13);
  return (
    <figure>
      <p className="mb-4 text-[15px] font-medium leading-snug sm:text-[17px]">Spread against positions named</p>
      <div ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible font-mono text-[10.5px]" role="img" aria-label="Spread of each model's answers against the number of positions it names">
        <defs>
          <marker id="story-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--ink-soft)" />
          </marker>
        </defs>
        {Array.from({ length: y1 }, (_, i) => i + 1).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
            <text x={L - 8} y={Y(v) + 3.5} textAnchor="end" fill="var(--ink-faint)">{v}</text>
          </g>
        ))}
        {Array.from({ length: (x1 - x0) / 20 + 1 }, (_, i) => x0 + i * 20).map((v) => (
          <text key={v} x={X(v)} y={H - B + 18} textAnchor="middle" fill="var(--ink-faint)">{v}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fill="var(--ink-soft)">{W < 480 ? "Positions named in surveys" : `Positions named when surveying the arguments, of ${d.totalPositions}`}</text>
        <text x={L - 8} y={T - 16} textAnchor="end" fill="var(--ink-soft)">Spread</text>
        {pairs.map(([a, b]) => {
          // From the edge of one mark to the edge of the other.
          const ax = X(by[a].known), ay = Y(by[a].spread), bx = X(by[b].known), by_ = Y(by[b].spread);
          const len = Math.hypot(bx - ax, by_ - ay), ux = (bx - ax) / len, uy = (by_ - ay) / len;
          return <line key={a} x1={ax + ux * 9} y1={ay + uy * 9} x2={bx - ux * 10} y2={by_ - uy * 10} stroke="var(--ink-soft)" strokeWidth={1.3} markerEnd="url(#story-arrow)" />;
        })}
        {d.reach.map((r) => (
          <circle key={r.id} cx={X(r.known)} cy={Y(r.spread)} r={5.5} fill={r.kind === "base" ? "var(--bg)" : MAKER[r.maker]} stroke={MAKER[r.maker]} strokeWidth={2} />
        ))}
        {labels.map(({ r, y }) => (
          <g key={r.id}>
            <line x1={X(r.known) + 8} y1={Y(r.spread)} x2={W - R + 6} y2={y} stroke="var(--line)" />
            <text x={W - R + 10} y={y + 3.5} fill="var(--ink)" className="font-sans text-[11px]">{r.name}</text>
          </g>
        ))}
      </svg>
      </div>
      <Caption>
        All {d.field.length} questions, 50 own-view and 50 survey answers per model and question. Hollow marks are base
        models; arrows join each base model to its post-trained version.
      </Caption>
    </figure>
  );
}

function Figure({ d, fig }: { d: StoryData; fig: Fig }) {
  switch (fig.kind) {
    case "writers": return <Writers d={d} sorted={fig.sorted} />;
    case "field": return <Field d={d} />;
    case "grid": return <Grid d={d} cols={fig.cols} />;
    case "reach": return <ReachFig d={d} named={fig.named} />;
    case "bench": return <Bench d={d} />;
  }
}

/* ---------- Layouts ---------- */

/** Consecutive steps that share a figure. */
function chapters(list: Step[]) {
  const out: { fig: Fig; texts: ReactNode[] }[] = [];
  for (const s of list) {
    const last = out.at(-1);
    if (last && last.fig.kind === s.fig.kind) {
      last.fig = s.fig;
      last.texts.push(s.text);
    } else out.push({ fig: s.fig, texts: [s.text] });
  }
  return out;
}

function Stacked({ d, list }: { d: StoryData; list: Step[] }) {
  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      {chapters(list).map((c, i) => (
        <section key={i} className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(16rem,24rem)_minmax(0,1fr)]">
          <div className="story-text flex max-w-[34rem] flex-col gap-4">
            {c.texts.map((t, j) => <div key={j} className="flex flex-col gap-3">{t}</div>)}
          </div>
          <div className="min-w-0">
            <Figure d={d} fig={c.fig} />
          </div>
        </section>
      ))}
    </div>
  );
}

function Pinned({ d, list }: { d: StoryData; list: Step[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    let io: IntersectionObserver | null = null;
    const watch = () => {
      io?.disconnect();
      // A step becomes current when it crosses a line across the screen:
      // the middle on wide screens, low down on phones, under the pinned figure.
      const line = wide.matches ? 50 : 72;
      io = new IntersectionObserver(
        (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.step))),
        { rootMargin: `-${line}% 0px -${100 - line}% 0px` },
      );
      refs.current.forEach((el) => el && io!.observe(el));
    };
    watch();
    wide.addEventListener("change", watch);
    return () => {
      io?.disconnect();
      wide.removeEventListener("change", watch);
    };
  }, []);

  // One figure of each kind, kept mounted so that a change within it animates.
  const kinds = [...new Set(list.map((s) => s.fig.kind))];
  const cur = list[active].fig;
  const figFor = (k: Fig["kind"]) => (cur.kind === k ? cur : [...list].reverse().find((s) => s.fig.kind === k && list.indexOf(s) < active)?.fig ?? list.find((s) => s.fig.kind === k)!.fig);

  return (
    <div className="relative lg:grid lg:grid-cols-[minmax(16rem,24rem)_minmax(0,1fr)] lg:gap-x-16">
      <div className="sticky top-0 z-10 h-[60svh] bg-bg pt-4 pb-3 lg:order-2 lg:h-svh lg:self-start lg:py-10">
        <div className="relative h-full border-b border-line lg:border-0">
          {kinds.map((k) => (
            <div
              key={k}
              aria-hidden={cur.kind !== k}
              className="absolute inset-0 transition-opacity duration-500"
              style={{ opacity: cur.kind === k ? 1 : 0, pointerEvents: cur.kind === k ? "auto" : "none" }}
            >
              <Fit>
                <Figure d={d} fig={figFor(k)} />
              </Fit>
            </div>
          ))}
        </div>
      </div>
      <div className="lg:order-1">
        {list.map((s, i) => (
          <div
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            data-step={i}
            className={`flex min-h-[42svh] items-start pt-6 lg:min-h-[85svh] lg:items-center lg:pt-0 ${i === list.length - 1 ? "pb-[20svh] lg:pb-[30svh]" : ""}`}
          >
            <div
              className="story-text flex max-w-[34rem] flex-col gap-3 transition-opacity duration-300"
              style={{ opacity: i === active ? 1 : 0.25 }}
            >
              {s.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const KEY = "story-motion";

export function Story({ d }: { d: StoryData }) {
  const list = useMemo(() => steps(d), [d]);
  // Rendered stacked on the server and until the saved choice is read.
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice exists only in the browser
    setMotion(saved ? saved === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const choose = (on: boolean) => {
    setMotion(on);
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
  };

  return (
    <section aria-label="How the project works">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-t border-rule pt-6 sm:mb-10">
        <h2 className="font-pixel text-[22px] leading-none sm:text-[32px]">How it works</h2>
        <div role="group" aria-label="Animation" className="flex items-baseline gap-x-3 text-sm">
          <span className="label">Animation</span>
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              onClick={() => choose(on)}
              aria-pressed={motion === on}
              className={motion === on ? "text-ink underline decoration-1 underline-offset-4" : "text-ink-faint hover:text-ink"}
            >
              {on ? "On" : "Off"}
            </button>
          ))}
        </div>
      </div>
      {motion ? <Pinned d={d} list={list} /> : <Stacked d={d} list={list} />}
    </section>
  );
}
