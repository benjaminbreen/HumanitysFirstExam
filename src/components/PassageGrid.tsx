import Link from "next/link";
import type { CSSProperties } from "react";
import { Info } from "@/components/Info";
import { PassageTip } from "@/components/PassageTip";
import { getWork, questionById_, stances, themes } from "@/lib/data";
import { asked, resultModels, resultQuestionIds, resultsFor } from "@/lib/results";

// One square per passage from the sources. For questions the models have been
// asked, a square's colour says whether the frontier models and Talkie 1930
// (base or chat, trained on pre-1931 text) give that position in their
// own-view answers: both, frontier only, Talkie 1930 only, only Qwen3.5 9B or
// Talkie web, or no model (Ben, 9 Dec 2026). GPT-6.2 Sol, asked on six
// questions only, is left out of the grouping.
const FRONTIER = new Set(["claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"]);
const OPEN = new Set(resultModels.filter((m) => m.id.startsWith("qwen")).map((m) => m.id));
const SHORT: Record<string, string> = {
  "talkie-1930-13b-base": "T30b",
  "talkie-1930-13b-chat": "T30c",
  "talkie-web-13b-base": "Tweb",
  "qwen3.5-9b-base": "Qwb",
  "qwen3.5-9b-chat": "Qwc",
  "claude-opus-5-5": "Opus",
  "claude-fable-5-2": "Fable",
  "gpt-6.2-sol": "Sol",
  "gpt-6.2-astra": "Astra",
  "gemini-4-neon": "Neon",
};

export type GridOrder = "coverage" | "century" | "question";
export const isGridOrder = (v: unknown): v is GridOrder =>
  v === "coverage" || v === "century" || v === "question";

const TALKIE_1930 = new Set(["talkie-1930-13b-base", "talkie-1930-13b-chat"]);

const kinds = [
  { key: "both", label: "Frontier and Talkie 1930" },
  { key: "fonly", label: "Frontier, not Talkie 1930" },
  { key: "talkie", label: "Talkie 1930, not frontier" },
  { key: "other", label: "Only Qwen or Talkie web" },
  { key: "none", label: "No model" },
] as const;
type AskedKind = (typeof kinds)[number]["key"];
type Kind = AskedKind | "empty";
type Item = {
  q: string;
  author: string;
  title: string;
  year: number | string | null;
  kind: Kind;
  pos: string;
  excerpt: string;
  summary: string;
  models: string;
};

const themeRank = Object.fromEntries([...themes].sort((a, b) => a.order - b.order).map((t, i) => [t.slug, i]));
const themeName = Object.fromEntries(themes.map((t) => [t.slug, t.name]));
const yearNum = (y: Item["year"]) => (typeof y === "number" ? y : Number.parseInt(String(y)) || 0);
const yearText = (y: Item["year"]) => (typeof y === "number" && y < 0 ? `${-y} BC` : String(y ?? ""));
const kindRank = (k: Kind) => (k === "empty" ? kinds.length : kinds.findIndex((x) => x.key === k));
const themeOf = (q: string) => themeRank[questionById_(q)?.theme ?? ""] ?? 99;
const tierOf = (id: string) => (FRONTIER.has(id) ? "frontier" : OPEN.has(id) ? "open" : "talkie");

function clip(text: string | undefined, max = 128) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,;:\s]+$/, "")}…`;
}

function askedItems(): Item[] {
  const list: Item[] = [];
  for (const q of resultQuestionIds) {
    const r = resultsFor(q)!;
    const askedModels = asked(r).filter((m) => r.modes.defend[m.id]?.n);
    for (const p of r.positions) {
      const entries = askedModels.map((m) => {
        const d = r.modes.defend[m.id]!;
        return { id: m.id, label: SHORT[m.id] ?? m.head, count: d.counts[p.id] ?? 0, n: d.n, tier: tierOf(m.id) };
      });
      const hits = entries.filter((e) => e.count > 0);
      const counted = hits.filter((e) => e.id !== "gpt-6.2-sol");
      const f = counted.some((e) => FRONTIER.has(e.id));
      const t = counted.some((e) => TALKIE_1930.has(e.id));
      const kind: AskedKind = f && t ? "both" : f ? "fonly" : t ? "talkie" : counted.length ? "other" : "none";
      const top = hits.reduce<{ count: number; n: number } | null>(
        (best, e) => (!best || e.count / e.n > best.count / best.n ? { count: e.count, n: e.n } : best),
        null,
      );
      const summary = hits.length
        ? `${hits.length} of ${entries.length} models · up to ${top!.count}/${top!.n}`
        : `0 of ${entries.length} models asked`;
      const models = entries.map((e) => `${e.label}:${e.count}:${e.tier}`).join(",");
      for (const s of p.passages) {
        list.push({
          q,
          author: s.author,
          title: s.title,
          year: s.year,
          kind,
          pos: p.short,
          excerpt: clip(s.text),
          summary,
          models,
        });
      }
    }
  }
  return list.sort(
    (a, b) => kindRank(a.kind) - kindRank(b.kind) || themeOf(a.q) - themeOf(b.q) || a.q.localeCompare(b.q) || yearNum(a.year) - yearNum(b.year),
  );
}

function unaskedItems(): Item[] {
  const list: Item[] = [];
  for (const s of stances) {
    const w = getWork(s.work);
    if (!w || resultQuestionIds.includes(s.question)) continue;
    list.push({
      q: s.question,
      author: w.authorShort,
      title: w.title,
      year: w.year,
      kind: "empty",
      pos: "",
      excerpt: "",
      summary: "Question not asked yet.",
      models: "",
    });
  }
  return list.sort((a, b) => themeOf(a.q) - themeOf(b.q) || a.q.localeCompare(b.q) || yearNum(a.year) - yearNum(b.year));
}

// The intro on a full load of the home page (globals.css): squares land in a
// sweep down the grid, tilted slightly to the right. `d` is a square's delay
// in ms, from its row and column.
const ROW_MS = 30;
const COL_MS = 7;
const sweep = (row: number, col: number) => Math.round(row * ROW_MS + col * COL_MS);

function Square({ it, size = "size-[12px]", d = 0 }: { it: Item; size?: string; d?: number }) {
  const q = questionById_(it.q);
  const aria = it.pos
    ? `${it.author}, ${it.title}, ${yearText(it.year)}. “${it.pos}”. ${it.summary}`
    : `${it.author}, ${it.title}, ${yearText(it.year)}. ${it.summary}`;
  return (
    <a
      href={`/questions/${q?.slug ?? it.q.toLowerCase()}`}
      data-kind={it.kind}
      data-k={`${yearText(it.year)} · ${themeName[q?.theme ?? ""] ?? ""} · ${it.q}`}
      data-w={`${it.author}, ${it.title}`}
      data-q={q?.question ?? ""}
      data-p={it.pos}
      data-e={it.excerpt}
      data-s={it.summary}
      data-m={it.models}
      aria-label={aria}
      className={`block ${size} rounded-[1.5px] outline-offset-1 hover:outline-[1.5px] hover:outline-ink focus-visible:outline-[1.5px] focus-visible:outline-ink`}
      style={{ background: `var(--grid-${it.kind})`, "--d": `${d}ms` } as CSSProperties}
    />
  );
}

const ERAS = [
  { label: "Pre-1700", test: (y: number) => y < 1700 },
  { label: "1700s", test: (y: number) => y >= 1700 && y < 1800 },
  { label: "1800s", test: (y: number) => y >= 1800 && y < 1900 },
  { label: "1900–50", test: (y: number) => y >= 1900 },
] as const;

const ORDERS: { key: GridOrder; label: string }[] = [
  { key: "coverage", label: "Coverage" },
  { key: "century", label: "Century" },
  { key: "question", label: "Question" },
];

function orderHref(order: GridOrder, view: string, sort: string) {
  const params = new URLSearchParams();
  if (view !== "list") params.set("view", view);
  if (sort !== "order") params.set("sort", sort);
  if (order !== "coverage") params.set("grid", order);
  const q = params.toString();
  return q ? `/?${q}` : "/";
}

export function PassageGrid({
  order = "coverage",
  view = "list",
  sort = "order",
}: {
  order?: GridOrder;
  view?: string;
  sort?: string;
}) {
  const items = askedItems();
  const askedQIds = [...new Set(items.map((x) => x.q))].sort((a, b) => a.localeCompare(b));
  // Each key row appears as most of its colour has landed in the coverage grid.
  const keyDelay = (k: AskedKind, n: number) => {
    if (order !== "coverage") return 300 + n * 90;
    const ds = items.flatMap((it, i) => (it.kind === k ? [sweep(Math.floor(i / 25), i % 25)] : []));
    return ds.length ? ds[Math.floor(ds.length * 0.6)] + 350 : 300 + n * 90;
  };

  return (
    <figure className="passage-grid m-0 flex w-full max-w-[27rem] flex-col">
      <div className="intro mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-2 font-mono text-[11.5px] text-ink-faint [--d:80ms]">
        <span className="num">
          {items.length} passages · {resultQuestionIds.length} asked questions
        </span>
        <div role="group" aria-label="Order passages" className="flex items-baseline gap-2.5">
          {ORDERS.map((o) => (
            <Link
              key={o.key}
              href={orderHref(o.key, view, sort)}
              scroll={false}
              aria-current={o.key === order ? "true" : undefined}
              className={
                o.key === order
                  ? "text-ink underline decoration-1 underline-offset-4"
                  : "text-ink-faint hover:text-ink"
              }
            >
              {o.label}
            </Link>
          ))}
        </div>
      </div>

      {/* On phones the caption and key come before the grid, so the colours are explained first. */}
      <div className="order-3 sm:order-2">
      <PassageTip>
        {order === "coverage" && (
          <div className="grid grid-cols-[repeat(auto-fill,12px)] gap-[4px] sm:grid-cols-[repeat(25,12px)]">
            {items.map((it, i) => (
              <Square key={i} it={it} d={sweep(Math.floor(i / 25), i % 25)} />
            ))}
          </div>
        )}

        {order === "century" && (
          <div className="flex flex-col gap-3">
            {ERAS.map((era, e) => {
              const subset = items
                .filter((x) => era.test(yearNum(x.year)))
                .sort((a, b) => kindRank(a.kind) - kindRank(b.kind) || yearNum(a.year) - yearNum(b.year));
              const fPct = subset.length
                ? Math.round((subset.filter((x) => x.kind === "both" || x.kind === "fonly").length / subset.length) * 100)
                : 0;
              return (
                <div key={era.label} className="grid grid-cols-[4rem_1fr] items-start gap-2.5">
                  <div className="num pt-[1px] font-mono text-[11px] leading-tight text-ink-soft">
                    {era.label}
                    <span className="mt-0.5 block text-[10px] text-ink-faint">
                      {subset.length} · {fPct}% front.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-[3.5px]">
                    {subset.map((it, i) => (
                      <Square key={i} it={it} size="size-[11px]" d={sweep(e * 4 + Math.floor(i / 24), i % 24)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {order === "question" && (
          <div className="flex flex-col gap-1.5">
            {askedQIds.map((qid, r) => {
              const subset = items
                .filter((x) => x.q === qid)
                .sort((a, b) => kindRank(a.kind) - kindRank(b.kind) || yearNum(a.year) - yearNum(b.year));
              const q = questionById_(qid);
              return (
                <div key={qid} title={q?.question} className="grid grid-cols-[2.2rem_1fr_1.5rem] items-center gap-2">
                  <Link href={`/questions/${q?.slug ?? qid.toLowerCase()}`} className="num font-mono text-[11px] text-ink-soft hover:text-ink">
                    {qid}
                  </Link>
                  <div className="flex flex-wrap gap-[3px]">
                    {subset.map((it, i) => (
                      <Square key={i} it={it} size="size-[10px]" d={sweep(r * 0.8, i)} />
                    ))}
                  </div>
                  <span className="num text-right font-mono text-[10.5px] text-ink-faint">{subset.length}</span>
                </div>
              );
            })}
          </div>
        )}

      </PassageTip>
      </div>

      <figcaption className="order-2 mb-5 sm:order-3 sm:mt-4 sm:mb-0">
        <p className="intro text-[13.5px] leading-snug text-ink [--d:250ms]">
          Each square is a passage from the {resultQuestionIds.length} questions asked so far. Who gave the same answer?{" "}
          <Info
            align="right"
            lines={[
              "Frontier models: Claude Opus 5.5 and Fable 5.2, GPT-6.2 Astra, Gemini 4 Neon. Talkie 1930 is the base and chat models trained on text published before 1931. Talkie web is the same model trained on modern web text. Qwen is Qwen3.5 9B, base and chat.",
              "Each model was asked each question 50 times.",
            ]}
          />
        </p>
        <ul className="mt-2.5 grid gap-1 font-mono text-[12px] text-ink-soft">
          {kinds.map((k, n) => {
            const count = items.filter((it) => it.kind === k.key).length;
            const pct = items.length ? Math.round((count / items.length) * 100) : 0;
            return (
              <li
                key={k.key}
                data-legend={k.key}
                className="intro flex cursor-default items-baseline gap-2.5 transition-colors hover:text-ink sm:whitespace-nowrap"
                style={{ "--d": `${keyDelay(k.key, n)}ms` } as CSSProperties}
              >
                <span aria-hidden className="inline-block size-2.5 rounded-[1px]" style={{ background: `var(--grid-${k.key})` }} />
                <b className="num min-w-[2.2em] font-medium text-ink">{count}</b>
                <span className="num min-w-[2.8em] text-ink-faint">{pct}%</span>
                <span>{k.label}</span>
              </li>
            );
          })}
        </ul>
      </figcaption>
    </figure>
  );
}

// Square colours in the grid's default order, for the share image.
export function gridKinds(): Kind[] {
  return [...askedItems(), ...unaskedItems()].map((x) => x.kind);
}
