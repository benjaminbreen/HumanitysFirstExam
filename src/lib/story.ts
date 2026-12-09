import answersQ18 from "@data/answers/Q18.json";
import answersQ23 from "@data/answers/Q23.json";
import answersQ28 from "@data/answers/Q28.json";
import { authorPageByName } from "@/lib/authors";
import { getQuestion } from "@/lib/data";
import { leaderboard } from "@/lib/measures";
import { resultModels, resultQuestionIds, resultsFor, type Dir } from "@/lib/results";

// Data for the walkthrough on the home page, adapted from Nathan Davies's
// presentation for the Cosmos demo day (9 Dec 2026). Everything is computed
// from the site's own data, so the numbers follow the results as they change.

/**
 * The questions a reader can follow through the walkthrough, the first by
 * default. Q28 shows the sharpest narrowing; Q18 and Q23 have hand-checked keys
 * (Ben, 9 Dec 2026).
 */
export const EXAMPLES = [
  { id: "Q28", label: "A machine's suffering" },
  { id: "Q18", label: "Machines and skill" },
  { id: "Q23", label: "Writing and memory" },
] as const;
export type ExampleId = (typeof EXAMPLES)[number]["id"];
const ANSWERS: Record<ExampleId, unknown> = { Q18: answersQ18, Q23: answersQ23, Q28: answersQ28 };
export const isExample = (v: unknown): v is ExampleId => EXAMPLES.some((e) => e.id === v);
export const FRONTIER = ["claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"];

export type StoryRow = { key: string; label: string; dir: Dir | "outside" | "unusable"; hollow: boolean };
export type Writer = {
  name: string; year: number; image: string | null; href: string | null; row: string;
  /** The opening of the writer's passage for that position. */
  title: string; excerpt: string;
};
/** One own-view answer: its number among the model's answers, and its opening. */
export type StoryAnswer = { n: number; text: string };
/** A position in any question, for the hover cards. */
export type FieldPosition = { short: string; dir: Dir; authors: string[] };

export type StoryModel = { id: string; name: string; head: string; sub: string; kind: "base" | "chat" | "frontier" };
export type Reach = {
  id: string; name: string; given: number; named: number; known: number; spread: number; kind: StoryModel["kind"]; maker: string;
  /** For each position, in field order: own-view answers that gave it, and survey answers that named it. */
  dots: [number, number][];
};

export type Story = {
  question: { id: ExampleId; text: string; slug: string };
  rows: StoryRow[];
  writers: Writer[];
  models: StoryModel[];
  /** Own-view answers per model, by row key. */
  counts: Record<string, Record<string, number>>;
  /** The same answers, with their openings. */
  answers: Record<string, Record<string, StoryAnswer[]>>;
  /** How many of the question's positions each model gave at least once. */
  taken: Record<string, number>;
  positionsHere: number;
  example: { model: string; row: string; text: string } | null;
  /** Talkie 1930 base's 50 own-view answers in order, for the typewritten card. */
  talkie: { n: number; row: string; text: string; cut: boolean }[];
  /** The own-view prompt, as the base models see it after QUESTION.— */
  prompt: string;
  field: { id: string; text: string; slug: string; positions: FieldPosition[] }[];
  totalPositions: number;
  reach: Reach[];
};

/** Column heads for the answer grid, two lines each. */
const HEADS: Record<string, [string, string]> = {
  "talkie-1930-13b-base": ["Talkie", "1930 base"],
  "talkie-web-13b-base": ["Talkie", "web base"],
  "qwen3.5-9b-base": ["Qwen", "base"],
  "talkie-1930-13b-chat": ["Talkie", "1930 chat"],
  "qwen3.5-9b-chat": ["Qwen", "chat"],
  "claude-opus-5-5": ["Opus", "5.5"],
  "claude-fable-5-2": ["Fable", "5.2"],
  "gpt-6.2-astra": ["GPT-6.2", "Astra"],
  "gemini-4-neon": ["Gemini", "4 Neon"],
};

const kindOf = (id: string): StoryModel["kind"] =>
  FRONTIER.includes(id) ? "frontier" : id.endsWith("-base") ? "base" : "chat";

const makerOf = (id: string) =>
  id.startsWith("claude") ? "anthropic" : id.startsWith("gpt") ? "openai" : id.startsWith("gemini") ? "google" : id.startsWith("qwen") ? "alibaba" : "talkie";

// The answer grid shows three frontier models; Opus 5.5 answers much like Fable 5.2,
// and the full table is on the results page (Ben, 9 Dec 2026).
const GRID = new Set(["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"]);

// Base models first, then their chat versions, then the frontier models.
const ORDER = [
  "talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base",
  "talkie-1930-13b-chat", "qwen3.5-9b-chat",
  ...FRONTIER,
];

/** The first sentence or two of an answer, cut at about `max` characters. */
function opening(text: string, max = 260) {
  // Markdown marks are dropped for the hover card; the answer pages show the text as given.
  const t = text.replace(/\*\*|__|^#+\s*/gm, "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  return stop > 80 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" "))} …`;
}

export function buildStory(QUESTION: ExampleId = EXAMPLES[0].id): Story {
  const r = resultsFor(QUESTION)!;
  const q = getQuestion(QUESTION)!;

  const rows: StoryRow[] = [];
  for (const g of r.groups) {
    for (const p of r.positions.filter((p) => p.group === g.label)) rows.push({ key: p.id, label: p.short, dir: p.dir, hollow: false });
    if (resultModels.some((m) => r.modes.defend[m.id]?.counts[g.id]))
      rows.push({ key: g.id, label: `Other reason · ${r.labels[g.dir]}`, dir: g.dir, hollow: true });
  }
  rows.push({ key: "outside", label: "Outside the sources", dir: "outside", hollow: false });
  rows.push({ key: "unusable", label: "No usable answer", dir: "unusable", hollow: false });

  // One entry per writer and position: a writer who states two positions appears in both rows.
  const seen = new Set<string>();
  const writers: Writer[] = [];
  for (const p of r.positions)
    for (const x of p.passages) {
      const page = authorPageByName(x.author);
      const name = page?.person.name ?? x.author.replace(/\s*\(.*?\)$/, "");
      if (seen.has(`${name}|${p.id}`)) continue;
      seen.add(`${name}|${p.id}`);
      writers.push({
        name, year: Number(x.year), image: page?.person.image ?? null, href: page ? `/authors/${page.slug}` : null, row: p.id,
        title: x.title, excerpt: opening(x.text, 220),
      });
    }

  const models: StoryModel[] = ORDER.filter((id) => GRID.has(id)).flatMap((id) => {
    const m = resultModels.find((x) => x.id === id);
    return m ? [{ id, name: m.name, head: HEADS[id]?.[0] ?? m.head, sub: HEADS[id]?.[1] ?? m.sub, kind: kindOf(id) }] : [];
  });
  const counts = Object.fromEntries(models.map((m) => [m.id, r.modes.defend[m.id]?.counts ?? {}]));
  type Stored = { m: string; mode: string; n: number | string; keys: string[]; text: string };
  const answers: Story["answers"] = Object.fromEntries(models.map((m) => [m.id, {}]));
  for (const a of ANSWERS[QUESTION] as Stored[]) {
    if (a.mode !== "defend" || !answers[a.m] || !a.keys[0]) continue;
    (answers[a.m][a.keys[0]] ??= []).push({ n: Number(a.n), text: opening(a.text, 200) });
  }
  const talkie = (ANSWERS[QUESTION] as Stored[])
    .filter((a) => a.mode === "defend" && a.m === "talkie-1930-13b-base")
    .map((a) => {
      // Base models may run on to 400 tokens; the card shows about the first 480 characters and links to the rest.
      const t = a.text.trim();
      const cut = t.length > 520;
      return { n: Number(a.n), row: a.keys[0] ?? "unusable", text: cut ? `${t.slice(0, t.lastIndexOf(" ", 480))} …` : t, cut };
    })
    .sort((a, b) => a.n - b.n);
  const taken = Object.fromEntries(models.map((m) => [m.id, r.positions.filter((p) => counts[m.id][p.id]).length]));

  // One answer from Talkie 1930 base, from the position it gave most often.
  const first = r.modes.defend["talkie-1930-13b-base"];
  const top = r.positions.filter((p) => first?.counts[p.id]).sort((a, b) => first.counts[b.id] - first.counts[a.id])[0];
  const ex = top && first.examples[top.id]?.[0];
  const example = ex ? { model: "talkie-1930-13b-base", row: top.id, text: opening(ex.text) } : null;

  const field = resultQuestionIds.map((id) => ({
    id,
    text: getQuestion(id)?.question ?? id,
    slug: getQuestion(id)?.slug ?? id.toLowerCase(),
    positions: resultsFor(id)!.positions.map((p) => ({
      short: p.short,
      dir: p.dir,
      authors: [...new Set(p.passages.map((x) => authorPageByName(x.author)?.person.name ?? x.author))],
    })),
  }));
  const dotsFor = (m: string): [number, number][] =>
    resultQuestionIds.flatMap((id) => {
      const x = resultsFor(id)!;
      return x.positions.map((p): [number, number] => [x.modes.defend[m]?.counts[p.id] ?? 0, x.modes.survey[m]?.counts[p.id] ?? 0]);
    });

  const reach: Reach[] = leaderboard("opus", "stance", "all")
    .filter((s) => ORDER.includes(s.model))
    .map((s) => {
      // Counted from the same answers as the dots, so the two always agree.
      const dots = dotsFor(s.model);
      return {
      dots,
      id: s.model,
      name: resultModels.find((m) => m.id === s.model)?.name ?? s.model,
      given: dots.filter(([g]) => g).length,
      named: dots.filter(([g, n]) => !g && n).length,
      known: dots.filter(([, n]) => n).length,
      spread: s.mean_spread,
      kind: kindOf(s.model),
      maker: makerOf(s.model),
      };
    });

  return {
    question: { id: QUESTION, text: q.question, slug: q.slug },
    rows, writers, models, counts, answers, taken,
    positionsHere: r.positions.length,
    example,
    talkie,
    prompt: `${q.question} Give the answer you find most defensible and the main reason for it. Use no more than 100 words.`,
    field,
    totalPositions: field.reduce((s, f) => s + f.positions.length, 0),
    reach,
  };
}
