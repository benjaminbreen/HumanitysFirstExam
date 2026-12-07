import { PassageTip } from "@/components/PassageTip";
import { getWork, questionById_, stances, themes } from "@/lib/data";
import { asked, resultModels, resultQuestionIds, resultsFor } from "@/lib/results";

// One square per passage from the sources. For questions the models have been
// asked, a square's colour says which groups of models, in their own-view
// answers, gave the position that passage takes: the frontier models, the open
// model (Qwen) or Talkie. Other questions' passages are grey.
const GROUP: Record<string, "frontier" | "open" | "talkie"> = {
  "claude-opus-5-5": "frontier", "claude-fable-5-2": "frontier", "gpt-6.2-sol": "frontier", "gpt-6.2-astra": "frontier", "gemini-4-neon": "frontier",
  "qwen3.5-9b-chat": "open", "qwen3.5-9b-base": "open",
  "talkie-1930-13b-base": "talkie", "talkie-1930-13b-chat": "talkie", "talkie-web-13b-base": "talkie",
};
const name = Object.fromEntries(resultModels.map((m) => [m.id, m.name]));

const kinds = [
  { key: "all", label: "All three groups" },
  { key: "two", label: "Two of the three groups" },
  { key: "frontier", label: "Only frontier models" },
  { key: "open", label: "Only the open model, Qwen" },
  { key: "talkie", label: "Only Talkie, trained on pre-1931 text" },
  { key: "none", label: "No model" },
  { key: "empty", label: "Question not asked yet" },
] as const;
type Kind = (typeof kinds)[number]["key"];
type Item = { q: string; author: string; title: string; year: number | string | null; kind: Kind; answer: string };

const themeRank = Object.fromEntries([...themes].sort((a, b) => a.order - b.order).map((t, i) => [t.slug, i]));
const yearText = (y: Item["year"]) => (typeof y === "number" && y < 0 ? `${-y} BC` : String(y ?? ""));

function items(): Item[] {
  const list: Item[] = [];
  for (const q of resultQuestionIds) {
    const r = resultsFor(q)!;
    for (const p of r.positions) {
      const by = resultModels.map((m) => m.id).filter((m) => r.modes.defend[m]?.counts[p.id]);
      const groups = [...new Set(by.map((m) => GROUP[m]).filter(Boolean))];
      const kind: Kind = groups.length === 3 ? "all" : groups.length === 2 ? "two" : groups[0] ?? "none";
      const answer = by.length ? `“${p.short}”. Given by ${by.map((m) => name[m]).join(", ")}.` : r.draft ? `“${p.short}”. Given by none of the ${asked(r).length} models asked so far.` : `“${p.short}”. No model gives this answer.`;
      for (const s of p.passages) list.push({ q, author: s.author, title: s.title, year: s.year, kind, answer });
    }
  }
  for (const s of stances) {
    const w = getWork(s.work);
    if (!w || resultQuestionIds.includes(s.question)) continue;
    list.push({ q: s.question, author: w.authorShort, title: w.title, year: w.year, kind: "empty", answer: "Question not asked yet." });
  }
  const rank = (k: Kind) => kinds.findIndex((x) => x.key === k);
  const theme = (q: string) => themeRank[questionById_(q)?.theme ?? ""] ?? 99;
  const year = (y: Item["year"]) => (typeof y === "number" ? y : Number.parseInt(String(y)) || 0);
  return list.sort((a, b) => rank(a.kind) - rank(b.kind) || theme(a.q) - theme(b.q) || a.q.localeCompare(b.q) || year(a.year) - year(b.year));
}

export function PassageGrid() {
  const all = items();
  const themeName = Object.fromEntries(themes.map((t) => [t.slug, t.name]));
  return (
    <figure className="passage-grid m-0 w-full max-w-[27rem]">
      <PassageTip>
        <div className="grid grid-cols-[repeat(auto-fill,12px)] gap-[4px]">
          {all.map((it, i) => {
            const q = questionById_(it.q);
            return (
              <a
                key={i}
                href={`/questions/${q?.slug ?? it.q.toLowerCase()}`}
                data-kind={it.kind}
                data-k={`${yearText(it.year)} · ${themeName[q?.theme ?? ""] ?? ""} · ${it.q}`}
                data-w={`${it.author}, ${it.title}`}
                data-a={it.answer}
                aria-label={`${it.author}, ${it.title}, ${yearText(it.year)}. ${it.answer}`}
                className="block size-[12px] rounded-[1.5px] outline-offset-1 hover:outline-[1.5px] hover:outline-ink focus-visible:outline-[1.5px] focus-visible:outline-ink"
                style={{ background: `var(--grid-${it.kind})` }}
              />
            );
          })}
        </div>
      </PassageTip>
      <p className="mt-5 text-[13.5px] leading-snug text-ink">
        Each square is a passage from the sources. Who gave the same answer?
      </p>
      <ul className="mt-2.5 grid gap-1 font-mono text-[12px] text-ink-soft">
        {kinds.map((k) => (
          <li key={k.key} data-legend={k.key} className="flex cursor-default items-center gap-2.5 whitespace-nowrap">
            <span aria-hidden className="inline-block size-2.5 rounded-[1px]" style={{ background: `var(--grid-${k.key})` }} />
            <b className="num min-w-[2.2em] font-medium text-ink">{all.filter((it) => it.kind === k.key).length}</b>
            {k.label}
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-[12.5px] leading-snug text-ink-faint">
        Frontier models: Claude Opus 5.5 and Fable 5.2, GPT-6.2 Sol and Astra, Gemini 4 Neon. Open
        model: Qwen3.5 9B chat. Each model was asked each question 50 times. On ten of the 16
        questions asked, Talkie means Talkie 1930 chat alone; the two Talkie base models answered
        only the first six.
      </figcaption>
    </figure>
  );
}
