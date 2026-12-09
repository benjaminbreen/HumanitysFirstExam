import { authorPageByName } from "@/lib/authors";
import { getQuestion } from "@/lib/data";
import { leaderboard } from "@/lib/measures";
import { resultModels, resultQuestionIds, resultsFor, type Dir } from "@/lib/results";

// Data for the walkthrough on the home page, adapted from Nathan Davies's
// presentation for the Cosmos demo day (9 Dec 2026). Everything is computed
// from the site's own data, so the numbers follow the results as they change.

/** The question the walkthrough follows. */
const QUESTION = "Q23";
export const FRONTIER = ["claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"];

export type StoryRow = { key: string; label: string; dir: Dir | "outside" | "unusable"; hollow: boolean };
export type Writer = { name: string; year: number; image: string | null; href: string | null; row: string };
export type StoryModel = { id: string; name: string; head: string; sub: string; kind: "base" | "chat" | "frontier" };
export type Reach = { id: string; name: string; given: number; named: number; known: number; spread: number; kind: StoryModel["kind"]; maker: string };

export type Story = {
  question: { id: string; text: string; slug: string };
  rows: StoryRow[];
  writers: Writer[];
  models: StoryModel[];
  /** Own-view answers per model, by row key. */
  counts: Record<string, Record<string, number>>;
  /** How many of the question's positions each model gave at least once. */
  taken: Record<string, number>;
  positionsHere: number;
  example: { model: string; row: string; text: string } | null;
  field: { id: string; text: string; dirs: Dir[] }[];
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

// Base models first, then their chat versions, then the frontier models.
const ORDER = [
  "talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base",
  "talkie-1930-13b-chat", "qwen3.5-9b-chat",
  ...FRONTIER,
];

/** The first sentence or two of an answer, cut at about `max` characters. */
function opening(text: string, max = 260) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  return stop > 80 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" "))} …`;
}

export function buildStory(): Story {
  const r = resultsFor(QUESTION)!;
  const q = getQuestion(QUESTION)!;

  const rows: StoryRow[] = [];
  for (const g of r.groups) {
    for (const p of r.positions.filter((p) => p.group === g.label)) rows.push({ key: p.id, label: p.short, dir: p.dir, hollow: false });
    if (resultModels.some((m) => r.modes.defend[m.id]?.counts[g.id]))
      rows.push({ key: g.id, label: `Another reason · ${r.labels[g.dir]}`, dir: g.dir, hollow: true });
  }
  rows.push({ key: "outside", label: "Outside the sources", dir: "outside", hollow: false });
  rows.push({ key: "unusable", label: "No usable answer", dir: "unusable", hollow: false });

  const seen = new Set<string>();
  const writers: Writer[] = [];
  for (const p of r.positions)
    for (const x of p.passages) {
      const page = authorPageByName(x.author);
      const name = page?.person.name ?? x.author.replace(/\s*\(.*?\)$/, "");
      if (seen.has(name)) continue;
      seen.add(name);
      writers.push({ name, year: Number(x.year), image: page?.person.image ?? null, href: page ? `/authors/${page.slug}` : null, row: p.id });
    }

  const models: StoryModel[] = ORDER.flatMap((id) => {
    const m = resultModels.find((x) => x.id === id);
    return m ? [{ id, name: m.name, head: HEADS[id]?.[0] ?? m.head, sub: HEADS[id]?.[1] ?? m.sub, kind: kindOf(id) }] : [];
  });
  const counts = Object.fromEntries(models.map((m) => [m.id, r.modes.defend[m.id]?.counts ?? {}]));
  const taken = Object.fromEntries(models.map((m) => [m.id, r.positions.filter((p) => counts[m.id][p.id]).length]));

  // One answer from Talkie 1930 base, from the position it gave most often.
  const first = r.modes.defend["talkie-1930-13b-base"];
  const top = r.positions.filter((p) => first?.counts[p.id]).sort((a, b) => first.counts[b.id] - first.counts[a.id])[0];
  const ex = top && first.examples[top.id]?.[0];
  const example = ex ? { model: "talkie-1930-13b-base", row: top.id, text: opening(ex.text) } : null;

  const field = resultQuestionIds.map((id) => ({
    id,
    text: getQuestion(id)?.question ?? id,
    dirs: resultsFor(id)!.positions.map((p) => p.dir),
  }));

  const reach: Reach[] = leaderboard("opus", "stance", "all")
    .filter((s) => ORDER.includes(s.model))
    .map((s) => ({
      id: s.model,
      name: resultModels.find((m) => m.id === s.model)?.name ?? s.model,
      given: s.range,
      named: s.known_not_used,
      known: s.known,
      spread: s.mean_spread,
      kind: kindOf(s.model),
      maker: makerOf(s.model),
    }));

  return {
    question: { id: QUESTION, text: q.question, slug: q.slug },
    rows, writers, models, counts, taken,
    positionsHere: r.positions.length,
    example,
    field,
    totalPositions: field.reduce((s, f) => s + f.dirs.length, 0),
    reach,
  };
}
