"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EXAMPLES, type Reach, type Story as StoryData } from "@/lib/story";

// The walkthrough on the home page, adapted from Nathan Davies's presentation
// for the Cosmos demo day. With motion on, a figure stays pinned while the text
// scrolls past and changes at each step. With motion off (the default when the
// default; also what renders before scripts run), each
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
  "talkie-1930-13b-base": ["Talkie", "1930", "base"],
  "talkie-web-13b-base": ["Talkie", "web", "base"],
  "qwen3.5-9b-base": ["Qwen", "base"],
  "talkie-1930-13b-chat": ["Talkie", "1930", "chat"],
  "qwen3.5-9b-chat": ["Qwen", "chat"],
  "claude-opus-5-5": ["Opus"],
  "claude-fable-5-2": ["Fable"],
  "gpt-6.2-astra": ["Astra"],
  "gemini-4-neon": ["Gemini"],
};
const KIND: Record<string, string> = { base: "Base models", chat: "Post-trained open models", frontier: "Frontier models" };

type Fig =
  | { kind: "writers"; sorted: boolean }
  | { kind: "field" }
  | { kind: "answer" }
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

  const t = d.taken;
  const pct = Math.round((100 * topN) / all);

  // The answers the writers give on this question, in words.
  const dirs = new Set(d.rows.filter((r) => !r.hollow).map((r) => r.dir));
  const said = (["yes", "no", "partly", "other"] as const).filter((x) => dirs.has(x)).map((x) => ({ yes: "yes", no: "no", partly: "partly", other: "neither" })[x]);
  const parts = said.map((x) => `some ${x}`);
  const joined = parts.length > 2 ? `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}` : parts.join(", ");
  const disagree = `Some say ${joined.replace(/^some /, "")}.`;

  // The position each Talkie base model gives most often.
  const topOf = (m: string) => {
    const [k] = Object.entries(d.counts[m] ?? {}).filter(([k]) => d.rows.some((r) => r.key === k && !r.hollow && r.dir !== "outside" && r.dir !== "unusable")).sort((a, b) => b[1] - a[1])[0] ?? [];
    return d.rows.find((r) => r.key === k)?.label;
  };
  const webTop = topOf("talkie-web-13b-base"), oldTop = topOf("talkie-1930-13b-base");
  return [
    {
      fig: { kind: "writers", sorted: false },
      text: (
        <>
          <p>Between 1600 and 1950, people argued in print about humans and machines.</p>
          <p>Take one question.</p>
          <Picker current={d.question.id} />
          <p>
            <strong>{d.question.text}</strong> {new Set(d.writers.map((x) => x.name)).size} writers in our sources answer it,
            from {sorted[0].name} ({yr(sorted[0].year)}) to {sorted.at(-1)!.name} ({yr(sorted.at(-1)!.year)}).
          </p>
        </>
      ),
    },
    {
      fig: { kind: "writers", sorted: true },
      text: (
        <>
          <p>They disagree. {disagree}</p>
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
          Models answer in their own words; we then check which of these positions, if any, each answer takes.
        </p>
      ),
    },
    {
      fig: { kind: "answer" },
      text: (
        <>
          <p>
            Now ask a language model the same question. Talkie 1930 base was trained only on text published before
            1931.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "grid", cols: 1 },
      text: (
        <>
          <p>
            Ask it 50 times, each from a fresh start. Claude Opus 5.5 reads each answer and decides which position it
            takes. Some answers say yes or no for a reason no writer gives; these count as &ldquo;other reason&rdquo;
            (hollow squares). Some fit nothing in the sources, and some don&rsquo;t answer at all.
          </p>
          <p>
            Across its 50 answers, Talkie 1930 base takes <strong>{t["talkie-1930-13b-base"]} of the {d.positionsHere} positions</strong>.
          </p>
        </>
      ),
    },
    {
      fig: { kind: "grid", cols: 2 },
      text: (
        <p>
          Talkie web base is built the same way as Talkie 1930 base but trained on modern web text. On this question it
          takes{" "}
          {t["talkie-web-13b-base"]} positions.
          {webTop && webTop !== oldTop && (
            <> Its most common is &ldquo;{webTop}&rdquo;, where Talkie 1930 base&rsquo;s is &ldquo;{oldTop}&rdquo;.</>
          )}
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
          {(() => {
            const other = d.rows.filter((r) => r.hollow).reduce((n, r) => n + (d.counts["talkie-1930-13b-chat"][r.key] ?? 0), 0);
            return other >= 10 ? ` Another ${other} of Talkie 1930 chat’s answers give a reason none of the writers gives.` : "";
          })()}
        </p>
      ),
    },
    {
      fig: { kind: "grid", cols: 9 },
      text: (
        <p>
          {`The frontier models ${fr.map((m) => m.name).join(", ").replace(/, ([^,]*)$/, " and $1")} `}
          {fr.every((m) => t[m.id] === 1) ? "each give one position." : `give ${range(fr.map((m) => t[m.id]))} positions each.`}{" "}
          {pct === 100 ? (
            <><strong>All {all} of their answers</strong> take one: &ldquo;{topLabel}&rdquo;.</>
          ) : (
            <><strong>{pct}% of their answers</strong> take one: &ldquo;{topLabel}&rdquo;.</>
          )}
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
            Of the {d.totalPositions} positions, the frontier models take <strong>{range(frontier.map((r) => r.given))}</strong>.
            Talkie 1930 base takes {by["talkie-1930-13b-base"]?.given}.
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
            Spread measures how evenly a model&rsquo;s 50 answers to a question divide among positions, averaged over the
            questions. If every answer takes the same position, spread is 1. If the answers split evenly between two
            positions, it is 2.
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

/** Chooses the question the walkthrough follows. The choice is in the address (?q=q18), so it can be shared. */
function Picker({ current }: { current: string }) {
  const params = useSearchParams();
  const href = (id: string) => {
    const p = new URLSearchParams(params.toString());
    if (id === EXAMPLES[0].id) p.delete("q");
    else p.set("q", id.toLowerCase());
    const q = p.toString();
    return q ? `/?${q}` : "/";
  };
  return (
    <div role="group" aria-label="Question" className="flex flex-col gap-y-1.5 border-l border-line pl-4 text-[15px] sm:text-[16px]">
      {EXAMPLES.map((e) => (
        <Link
          key={e.id}
          href={href(e.id)}
          scroll={false}
          replace
          aria-current={e.id === current ? "true" : undefined}
          className={`flex items-baseline gap-2.5 ${e.id === current ? "text-ink" : "text-ink-faint hover:text-ink"}`}
        >
          <span className="num w-8 shrink-0 font-mono text-[11px]">{e.id}</span>
          <span className={e.id === current ? "underline decoration-1 underline-offset-4" : ""}>{e.label}</span>
        </Link>
      ))}
    </div>
  );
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
  // Unsorted, each writer appears once; a second entry for the same writer waits under the first.
  const names = [...new Set(byYear.map((x) => x.name))];
  const rows = d.rows.filter((r) => d.writers.some((x) => x.row === r.key));

  // Unsorted: in order of date, with the year under each portrait.
  const cols = Math.max(1, Math.floor(w / (s + 30)));
  const px = w / cols;
  const cellH = s + 30;
  const timeline = new Map(names.map((n, i) => [n, { x: (i % cols) * px + (px - s) / 2, y: Math.floor(i / cols) * cellH }]));
  const hT = Math.ceil(names.length / cols) * cellH;

  // Sorted: one row per position, its writers after the label.
  const lw = Math.min(300, w * 0.48);
  const rh = s + 10;
  const sortedPos = new Map<string, { x: number; y: number }>();
  rows.forEach((r, i) =>
    d.writers.filter((x) => x.row === r.key).forEach((x, j) => sortedPos.set(`${x.name}|${x.row}`, { x: lw + 8 + j * (s + 6), y: i * rh })),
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
          const p = (sorted ? sortedPos.get(`${x.name}|${x.row}`) : timeline.get(x.name))!;
          const repeat = byYear.find((y) => y.name === x.name) !== x;
          const code = `w|${d.writers.indexOf(x)}`;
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
                style={{ opacity: sorted || repeat ? 0 : 1 }}
              >
                {yr(x.year)}
              </span>
            </>
          );
          const style = { width: s, height: s, transform: `translate(${p.x}px, ${p.y}px)`, zIndex: repeat ? 0 : 1 };
          const cls = "story-move absolute top-0 left-0 block";
          return x.href ? (
            <Link key={`${x.name}|${x.row}`} href={x.href} data-s={code} aria-label={`${x.name}, ${yr(x.year)}`} className={cls} style={style}>
              {face}
            </Link>
          ) : (
            <span key={`${x.name}|${x.row}`} data-s={code} aria-label={`${x.name}, ${yr(x.year)}`} className={cls} style={style}>
              {face}
            </span>
          );
        })}
      </div>
      <Caption>Writers whose passages state a position on this question. A writer who states two positions appears in both.</Caption>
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
        {d.field.map((f, qi) => (
          <div key={f.id} className="flex items-center gap-3">
            <span
              className={`shrink-0 truncate text-[12px] ${narrow ? "w-9" : "w-[min(19rem,45%)]"} ${f.id === d.question.id ? "text-ink" : "text-ink-soft"}`}
            >
              <span className="mr-1.5 font-mono text-[10px] text-ink-faint">{f.id}</span>
              {!narrow && f.text}
            </span>
            <span className="flex flex-wrap gap-[3px]">
              {f.positions.map((p, i) => (
                <span key={i} data-s={`f|${qi}|${i}`} className="rounded-full" style={{ width: s, height: s, boxShadow: `inset 0 0 0 1.5px ${COLOR[p.dir]}` }} />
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
  // Only rows that some model's answers fall in.
  const rows = d.rows.filter((r) => d.models.some((m) => d.counts[m.id][r.key]));
  const lw = narrow ? 0 : Math.min(250, w * 0.34);
  const gap = narrow ? 6 : 14;
  // Extra space where one kind of model gives way to the next.
  const brk = (i: number) => (i > 0 && d.models[i].kind !== d.models[i - 1].kind ? (narrow ? 6 : 14) : 0);
  const extra = d.models.reduce((s, _, i) => s + brk(i), 0);
  const cw = (w - lw - gap * (d.models.length - 1) - extra) / d.models.length;
  const per = cw >= 80 ? 10 : 5;
  const sq = Math.max(3, Math.floor((cw - (per - 1) * 2) / per));
  const show = (i: number) => i < cols;
  const firstWriter = (key: string) => d.writers.find((x) => x.row === key);
  const shown = new Set(rows.map((r) => r.dir));
  const legend = (["yes", "no", "partly", "other", "outside", "unusable"] as const).filter((k) => shown.has(k));

  return (
    <figure>
      <p className="mb-3 text-[15px] font-medium leading-snug sm:text-[17px]">{d.question.text}</p>
      <p className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
        {legend.map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <Swatch c={COLOR[k]} />
            {DIRNAME[k]}
          </span>
        ))}
        {rows.some((r) => r.hollow) && (
          <span className="flex items-center gap-1.5">
            <Swatch c="var(--ink-faint)" hollow />
            Other reason
          </span>
        )}
      </p>
      <div ref={ref}>
        <div className="mb-2 flex items-end" style={{ paddingLeft: lw }}>
          {d.models.map((m, i) => (
            <div
              key={m.id}
              title={m.name}
              className="font-mono text-[10.5px] leading-tight text-ink transition-opacity duration-500 sm:text-[11.5px]"
              style={{ width: cw, marginLeft: i ? gap + brk(i) : 0, opacity: show(i) ? 1 : 0, transitionDelay: `${(i % 3) * 60}ms` }}
            >
              {cw < 80 ? (SHORT[m.id] ?? [m.head, m.sub]).map((x, j) => <span key={j} className="block">{x}</span>) : <>{m.head}<br />{m.sub}</>}
            </div>
          ))}
        </div>
        {rows.map((r) => {
          const max = Math.max(1, ...d.models.map((m) => Math.ceil((d.counts[m.id][r.key] ?? 0) / per)));
          const wr = firstWriter(r.key);
          return (
            <div key={r.key} className={`flex items-start border-t border-line py-[5px] ${narrow ? "flex-wrap" : ""}`}>
              <div
                className={`flex shrink-0 items-center gap-2 leading-tight ${narrow ? "w-full pb-1 text-[11.5px]" : "pr-3 text-[12.5px]"}`}
                style={narrow ? undefined : { width: lw, minHeight: Math.max(22, max * (sq + 2)) }}
              >
                {!narrow && (
                  <span className="size-[22px] shrink-0">
                    {wr?.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={wr.image} alt="" loading="lazy" className="size-full rounded-full object-cover object-top ring-1 ring-line" />
                    )}
                  </span>
                )}
                <Swatch c={COLOR[r.dir]} hollow={r.hollow} />
                <span className={`min-w-0 text-ink ${narrow ? "truncate" : "line-clamp-2"}`}>
                  {r.label}
                  {wr && <span className="text-ink-faint"> · {wr.name.split(" ").at(-1)}</span>}
                </span>
              </div>
              {d.models.map((m, i) => {
                const list = d.answers[m.id]?.[r.key] ?? [];
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap content-start gap-[2px] transition-opacity duration-700"
                    style={{ width: cw, marginLeft: i ? gap + brk(i) : 0, opacity: show(i) ? 1 : 0, transitionDelay: show(i) ? `${(i % 3) * 90}ms` : "0ms" }}
                  >
                    {list.map((a, j) => (
                      <span
                        key={a.n}
                        data-s={`a|${i}|${r.key}|${j}`}
                        style={{ width: sq, height: sq, ...(r.hollow ? { boxShadow: `inset 0 0 0 1.5px ${COLOR[r.dir]}` } : { background: COLOR[r.dir] }) }}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <Caption>
        One square per answer, 50 per model, asked for the model&rsquo;s own view and sorted by Claude Opus 5.5. Rows with
        no answers are left out. All models and questions are on the results page.
      </Caption>
    </figure>
  );
}

/** One of Talkie 1930 base's answers, typed on a scrap of paper, with arrows to the others. */
function Typed({ d, typing }: { d: StoryData; typing: boolean }) {
  const [i, setI] = useState(0);
  const a = d.talkie[i] ?? d.talkie[0];
  const row = d.rows.find((r) => r.key === a?.row);
  const [shown, setShown] = useState(typing ? 0 : Infinity);
  useEffect(() => {
    if (!typing || !a) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no typing: show the whole answer
      setShown(Infinity);
      return;
    }
    setShown(0);
    // About a second for any length.
    const step = Math.max(1, Math.ceil(a.text.length / 60));
    const id = setInterval(() => setShown((n) => (n >= a.text.length ? (clearInterval(id), n) : n + step)), 16);
    return () => clearInterval(id);
  }, [typing, a]);
  if (!a) return null;
  const go = (k: number) => setI((x) => (x + k + d.talkie.length) % d.talkie.length);
  const done = shown >= a.text.length;
  return (
    <figure className="mx-auto max-w-[36rem]">
      <p className="text-[15px] leading-relaxed text-ink-soft sm:text-[16px]">&ldquo;{d.prompt}&rdquo;</p>
      <div className="mt-6 [filter:drop-shadow(0_1px_1px_rgba(0,0,0,0.08))_drop-shadow(0_10px_16px_rgba(0,0,0,0.1))]">
      <div className="story-paper relative px-7 pt-7 pb-8 sm:px-10 sm:pt-9 sm:pb-10">
        <p className="font-typewriter text-[11.5px] tracking-wide text-[#77736c] uppercase">Answer.—</p>
        <p className="mt-3 min-h-[4.8em] font-typewriter text-[18px] leading-[1.6] text-[#26231f] sm:text-[21px]">
          {a.text.slice(0, shown)}
          {!done && <span className="story-caret" aria-hidden />}
        </p>
      </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-2 text-[13px] text-ink-soft">
          {row && <Swatch c={COLOR[row.dir]} hollow={row.hollow} />}
          <span>
            <span className="text-ink">Talkie 1930 base</span>, from answer {a.n} of 50
            {row && <> · {row.label}</>}
          </span>
        </div>
        <div className="flex items-center font-mono text-[13px]" role="group" aria-label="Other excerpts">
          <button type="button" onClick={() => go(-1)} aria-label="Previous excerpt" className="px-3 py-2 text-ink-soft hover:text-ink">←</button>
          <span className="num w-10 text-center text-ink-faint">{i + 1} / {d.talkie.length}</span>
          <button type="button" onClick={() => go(1)} aria-label="Next excerpt" className="px-3 py-2 text-ink-soft hover:text-ink">→</button>
        </div>
      </div>
      <Caption>
        One sentence from each of three answers. Base models continue a document, so the question is set as one:
        &ldquo;QUESTION.—&rdquo; and the prompt, then &ldquo;ANSWER.—&rdquo;.{" "}
        <Link href={`/questions/${d.question.slug}/answers?model=talkie-1930-13b-base#a${a.n}`} className="text-modern hover:underline">
          Read the full answer
        </Link>
        .
      </Caption>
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
                  const ri = d.reach.indexOf(r);
                  const rank = (i: number) => (r.dots[i][0] ? 2 : r.dots[i][1] ? 1 : 0);
                  // Given first, then named, then neither; within each, in question order.
                  const order = r.dots.map((_, i) => i).sort((a, b) => rank(b) - rank(a) || a - b);
                  return (
                    <div key={r.id} style={{ width: pw }}>
                      <p className="mb-1 truncate text-[11.5px] leading-tight text-ink sm:text-[12.5px]">{r.name}</p>
                      <p className="num mb-1.5 font-mono text-[10px] text-ink-soft">
                        {r.given} given{named && <> · {r.named} named</>}
                      </p>
                      <div className="flex flex-wrap" style={{ width: pw }}>
                        {order.map((gi, i) => {
                          const state = rank(gi) === 2 ? 2 : named && rank(gi) === 1 ? 1 : 0;
                          return (
                            <span key={gi} data-s={`r|${ri}|${gi}`} className="flex items-center justify-center" style={{ width: pitch, height: pitch }}>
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
          <circle key={r.id} pointerEvents="none" cx={X(r.known)} cy={Y(r.spread)} r={5.5} fill={r.kind === "base" ? MAKER[r.maker] : `color-mix(in oklab, ${MAKER[r.maker]} 40%, var(--bg))`} stroke={MAKER[r.maker]} strokeWidth={r.kind === "base" ? 2 : 1.5} />
        ))}
        {d.reach.map((r, ri) => (
          <circle key={`hit-${r.id}`} data-s={`b|${ri}`} cx={X(r.known)} cy={Y(r.spread)} r={13} fill="transparent" />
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
        All {d.field.length} questions, 50 own-view and 50 survey answers per model and question. Base models are solid;
        post-trained chat models are lighter. Arrows join each base model to its chat version.
      </Caption>
    </figure>
  );
}

function Figure({ d, fig, typing = false }: { d: StoryData; fig: Fig; typing?: boolean }) {
  switch (fig.kind) {
    case "answer": return <Typed key={d.question.id} d={d} typing={typing} />;
    case "writers": return <Writers d={d} sorted={fig.sorted} />;
    case "field": return <Field d={d} />;
    case "grid": return <Grid d={d} cols={fig.cols} />;
    case "reach": return <ReachFig d={d} named={fig.named} />;
    case "bench": return <Bench d={d} />;
  }
}


/* ---------- Hover cards ---------- */

const DIRNAME: Record<string, string> = { yes: "Yes", partly: "Partly", no: "No", other: "Neither", outside: "Outside the sources", unusable: "No usable answer" };

function TipHead({ children }: { children: ReactNode }) {
  return <div className="num font-mono text-[11px] text-[#9b9b95]">{children}</div>;
}
function TipPosition({ dir, label, hollow = false }: { dir: string; label: string; hollow?: boolean }) {
  return (
    <div className="flex items-start gap-2 text-[13px] leading-snug text-[#f2f1ec]">
      <span
        aria-hidden
        className="mt-[4px] inline-block size-[9px] flex-none rounded-[1px]"
        style={hollow ? { boxShadow: `inset 0 0 0 1.5px ${COLOR[dir]}` } : { background: COLOR[dir] }}
      />
      <span>
        {label}
        <span className="ml-1.5 text-[#9b9b95]">{DIRNAME[dir]}</span>
      </span>
    </div>
  );
}
function Rule() {
  return <div className="my-2 border-t border-white/10" />;
}
/** A bar of n out of 50, for counts of answers. */
function Bar({ n, of = 50, c }: { n: number; of?: number; c: string }) {
  return (
    <span className="inline-flex h-[7px] w-[90px] overflow-hidden rounded-[1px] bg-white/10 align-middle">
      <span style={{ width: `${(100 * n) / of}%`, background: c }} />
    </span>
  );
}

function tipFor(d: StoryData, flat: { qi: number; pi: number }[], code: string): ReactNode {
  const [k, a, b, c] = code.split("|");
  if (k === "w") {
    const x = d.writers[Number(a)];
    const row = d.rows.find((r) => r.key === x.row);
    return (
      <>
        <TipHead>{d.question.id} · {yr(x.year)}</TipHead>
        <div className="mt-0.5 font-serif text-[17px] leading-snug">{x.name}</div>
        <div className="mt-0.5 font-serif text-[13px] text-[#a9a9a3] italic">{x.title}</div>
        <div className="mt-1.5 font-serif text-[13px] leading-snug text-[#cfcec8]">&ldquo;{x.excerpt}&rdquo;</div>
        {row && (<><Rule /><TipPosition dir={row.dir} label={row.label} /></>)}
      </>
    );
  }
  if (k === "f" || k === "r") {
    const gi = k === "f" ? flat.findIndex((f) => f.qi === Number(a) && f.pi === Number(b)) : Number(b);
    const { qi, pi } = flat[gi];
    const f = d.field[qi];
    const p = f.positions[pi];
    const by = d.reach.filter((r) => r.dots[gi][0]);
    const m = k === "r" ? d.reach[Number(a)] : null;
    return (
      <>
        <TipHead>{f.id} · position {pi + 1} of {f.positions.length}</TipHead>
        <div className="mt-0.5 text-[12px] leading-snug text-[#a9a9a3]">{f.text}</div>
        <Rule />
        <TipPosition dir={p.dir} label={p.short} />
        {p.authors.length > 0 && <div className="mt-1 font-serif text-[13px] text-[#a9a9a3] italic">{p.authors.join(", ")}</div>}
        <Rule />
        {m ? (
          <div className="grid gap-1 font-mono text-[11px] text-[#cfcec8]">
            <div className="text-[12px] text-[#f2f1ec]">{m.name}</div>
            <div className="flex items-center justify-between gap-3">Own view <span className="flex items-center gap-2"><Bar n={m.dots[gi][0]} c={dotColor(m)} />{m.dots[gi][0]} of 50</span></div>
            <div className="flex items-center justify-between gap-3">Survey <span className="flex items-center gap-2"><Bar n={m.dots[gi][1]} c={`color-mix(in oklab, ${dotColor(m)} 55%, #141414)`} />{m.dots[gi][1]} of 50</span></div>
          </div>
        ) : (
          <div className="font-mono text-[11px] text-[#cfcec8]">
            {by.length ? `Given by ${by.length} of ${d.reach.length} models as their own view` : "No model gives it as its own view"}
            {by.length > 0 && <div className="mt-1 text-[10.5px] text-[#9b9b95]">{by.map((r) => r.name).join(" · ")}</div>}
          </div>
        )}
      </>
    );
  }
  if (k === "a") {
    const m = d.models[Number(a)];
    const row = d.rows.find((r) => r.key === b);
    const ans = m && d.answers[m.id]?.[b]?.[Number(c)];
    if (!row || !ans) return null;
    return (
      <>
        <TipHead>{m.name} · answer {ans.n} of 50</TipHead>
        <div className="mt-1.5 font-mono text-[12px] leading-relaxed text-[#cfcec8]">{ans.text}</div>
        <Rule />
        <TipPosition dir={row.dir} label={row.label} hollow={row.hollow} />
        <div className="mt-1.5 font-mono text-[10.5px] text-[#9b9b95]">
          {d.counts[m.id][b]} of 50 answers here · click to read in full
        </div>
      </>
    );
  }
  if (k === "b") {
    const r = d.reach[Number(a)];
    return (
      <>
        <div className="text-[14px] font-medium">{r.name}</div>
        <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 font-mono text-[11px] text-[#cfcec8]">
          <span>Spread</span><span className="num text-[#f2f1ec]">{fmt(r.spread)}</span>
          <span>Positions given</span><span className="num text-[#f2f1ec]">{r.given} of {d.totalPositions}</span>
          <span>Named in surveys</span><span className="num text-[#f2f1ec]">{r.known}</span>
          <span>Named, never given</span><span className="num text-[#f2f1ec]">{r.named}</span>
        </div>
      </>
    );
  }
  return null;
}

/** Hover cards for every mark in the figures: one card, filled from the mark's data-s code. */
function StoryTips({ d, children }: { d: StoryData; children: ReactNode }) {
  const router = useRouter();
  const flat = useMemo(() => d.field.flatMap((f, qi) => f.positions.map((_, pi) => ({ qi, pi }))), [d.field]);
  const [tip, setTip] = useState<{ code: string; x: number; y: number } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const find = (e: React.PointerEvent | React.MouseEvent) => (e.target as Element).closest?.("[data-s]")?.getAttribute("data-s") ?? null;
  const at = (code: string | null, x: number, y: number) => setTip(code ? { code, x, y } : null);

  useLayoutEffect(() => {
    if (!tip || !card.current) return setPos(null);
    const w = card.current.offsetWidth, h = card.current.offsetHeight;
    const left = Math.max(8, Math.min(tip.x + 16, innerWidth - w - 8));
    const top = tip.y + 18 + h > innerHeight - 8 ? Math.max(8, tip.y - h - 14) : tip.y + 18;
    setPos({ left, top });
  }, [tip]);
  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    addEventListener("scroll", hide, { passive: true });
    return () => removeEventListener("scroll", hide);
  }, [tip]);

  return (
    <div
      onPointerMove={(e) => e.pointerType === "mouse" && at(find(e), e.clientX, e.clientY)}
      onPointerLeave={() => setTip(null)}
      onClick={(e) => {
        const code = find(e);
        // An answer square opens that answer; on a touch screen the first tap shows its card.
        const touch = (e.nativeEvent as PointerEvent).pointerType && (e.nativeEvent as PointerEvent).pointerType !== "mouse";
        if (code?.startsWith("a|") && (!touch || tip?.code === code)) {
          const [, a, b, c] = code.split("|");
          const m = d.models[Number(a)];
          router.push(`/questions/${d.question.slug}/answers?model=${m.id}#a${d.answers[m.id][b][Number(c)].n}`);
          return;
        }
        if (touch) at(code && tip?.code !== code ? code : null, e.clientX, e.clientY);
      }}
    >
      {children}
      {tip && (
        <div
          ref={card}
          role="tooltip"
          className="pointer-events-none fixed z-50 w-[320px] max-w-[calc(100vw-16px)] rounded-[3px] border border-white/10 bg-[#141414] px-3.5 pt-2.5 pb-3 text-[#f2f1ec] shadow-[0_8px_30px_rgba(0,0,0,0.28)]"
          style={pos ?? { left: tip.x + 16, top: tip.y + 18, visibility: "hidden" }}
        >
          {tipFor(d, flat, tip.code)}
        </div>
      )}
    </div>
  );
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
      {chapters(list).map((c, i) => c.fig.kind === "answer" ? (
        <section key={i} className="flex flex-col items-center gap-8">
          <div className="story-text flex w-full max-w-[36rem] flex-col gap-3">
            {c.texts.map((t, j) => <div key={j} className="flex flex-col gap-3">{t}</div>)}
          </div>
          <div className="w-full">
            <Figure d={d} fig={c.fig} />
          </div>
        </section>
      ) : (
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
    <div className="relative lg:grid lg:grid-cols-[minmax(15rem,21rem)_minmax(0,1fr)] lg:gap-x-12">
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
                <Figure d={d} fig={figFor(k)} typing={k === "answer" && cur.kind === "answer"} />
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
            className={`flex min-h-[42svh] items-start pt-6 lg:min-h-[85svh] lg:items-center lg:pt-0 ${i === list.length - 1 ? "pb-[10svh] lg:min-h-[70svh] lg:pb-0" : ""}`}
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
    setMotion(saved === "on");
  }, []);
  const choose = (on: boolean) => {
    setMotion(on);
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
  };

  return (
    <section aria-label="How the project works">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t border-line pt-8 sm:mb-4">
        <h2 className="text-[22px] leading-tight font-medium tracking-[-0.02em] sm:text-[28px]">How it works</h2>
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
      <StoryTips d={d}>{motion ? <Pinned d={d} list={list} /> : <Stacked d={d} list={list} />}</StoryTips>
    </section>
  );
}
