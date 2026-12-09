import authorsFile from "@data/authors.json";
import excerpts from "@data/excerpts.json";
import snippets from "@data/model-snippets.json";
import { authors as allAuthors, getQuestion, type Person } from "@/lib/data";
import { authorHrefByName, workHrefFor } from "@/lib/authors";
import { authorInfo } from "@/lib/experiments";
import { asked, resultModels, resultQuestionIds, resultsFor, type Dir } from "@/lib/results";

// Data for "Answer it yourself": each question's positions, the writers who state them, and where each
// model's own-view answers fell. The visitor's answer is sorted by Jev in /api/where.

export type WhereAuthor = { id: string; name: string; image: string | null; years: string | null; born: number | null; href: string | null };
export type WherePosition = {
  id: string; dir: Dir; short: string; claim: string; reason: string; authors: string[];
  /** The broad group the position belongs to. */
  group: string | null;
  /** The first work quoted for each writer in this position, with its source page when it is in the canon. */
  works: Record<string, { title: string; year: number | string; href: string | null }>;
  /** A sentence or two from that writer's passage, verbatim (chosen by Opus 5.5 subagents, checked by script). */
  quotes: Record<string, string>;
};
const EXCERPTS = excerpts as Record<string, Record<string, string[]>>;
/** One sentence per model per position, group or "outside" (scripts/build-model-snippets.py). */
const SNIPPETS = snippets as Record<string, Record<string, Record<string, string>>>;
// Plainer names for this page: "web" meant trained on modern web text.
const SHOWN: Record<string, string> = { "talkie-web-13b-base": "Talkie (modern) base" };

export type WhereModel = {
  id: string; name: string; head: string; sub: string; group: string; n: number; counts: Record<string, number>;
  /** A sentence from its own-view answers, by position id, group id or "outside". */
  snippets: Record<string, string>;
};
/** A broad group with period passages whose reason fits the group but none of its positions. */
export type WhereGroup = { id: string; label: string; authors: string[]; works: WherePosition["works"]; quotes: WherePosition["quotes"] };
export type WhereQuestion = { id: string; slug: string; text: string; positions: WherePosition[]; groups: WhereGroup[]; models: WhereModel[] };

const bare = (s: string) => s.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
const people = new Map((authorsFile.people as Person[]).map((p) => [p.id, p]));
const personOf = authorsFile.byAuthor as Record<string, string>;
const byName = new Map(allAuthors.flatMap((a) => [[a.name, a], [bare(a.name), a], [a.short, a]] as const));

function resolve(name: string): WhereAuthor {
  const person = people.get(personOf[name] ?? personOf[bare(name)] ?? "");
  const shown = person ? bare(person.name) : bare(name);
  const info = authorInfo(name) ?? authorInfo(shown);
  const a = person ?? byName.get(name) ?? byName.get(shown);
  const born = info?.born ?? a?.born ?? null, died = info?.died ?? a?.died ?? null;
  const y = (v: number) => (v <= 0 ? `${-v} BC` : `${v}`);
  return {
    id: shown,
    name: shown,
    image: info?.image ?? a?.image ?? null,
    born,
    href: authorHrefByName(name),
    years: born !== null || died !== null ? `${born === null ? "" : y(born)}–${died === null ? "" : y(died)}` : null,
  };
}

export function whereData() {
  const authors: Record<string, WhereAuthor> = {};
  const questions: WhereQuestion[] = resultQuestionIds.flatMap((id) => {
    const r = resultsFor(id)!, q = getQuestion(id);
    if (!q) return [];
    // The writers of a position's or group's passages, with the first work and excerpt of each.
    const writers = (k: string, passages: { author: string; title: string; year: number | string }[]) => {
      const works: WherePosition["works"] = {};
      const quotes: WherePosition["quotes"] = {};
      const ids = [...new Set(passages.map((x, i) => {
        const a = resolve(x.author);
        authors[a.id] ??= a;
        works[a.id] ??= { title: x.title, year: x.year, href: workHrefFor(x.author, x.title) };
        const ex = EXCERPTS[id]?.[k]?.[i];
        if (ex) quotes[a.id] ??= ex;
        return a.id;
      }))];
      return { authors: ids, works, quotes };
    };
    const positions = r.positions.map((p) => (
      { id: p.id, dir: p.dir, short: p.short, claim: p.claim, reason: p.reason, ...writers(p.id, p.passages), group: r.groups.find((g) => g.label === p.group)?.id ?? null }
    ));
    const groups = r.groups.filter((g) => g.passages?.length).map((g) => ({ id: g.id, label: g.label, ...writers(g.id, g.passages!) }));
    const models = asked(r).map((m) => ({ id: m.id, name: SHOWN[m.id] ?? m.name, head: m.head, sub: m.sub, group: m.group, n: r.modes.defend[m.id]?.n ?? 0, counts: r.modes.defend[m.id]?.counts ?? {}, snippets: SNIPPETS[id]?.[m.id] ?? {} }));
    return [{ id, slug: q.slug, text: q.question, positions, groups, models }];
  });
  return { questions, authors, models: resultModels.map((m) => m.id) };
}

/** What the server sends Jev for one question: claims and reasons only. */
export function positionsFor(id: string) {
  const r = resultsFor(id), q = getQuestion(id);
  if (!r || !q) return null;
  return { text: q.question, positions: r.positions.map((p) => ({ id: p.id, claim: p.claim, reason: p.reason })) };
}
