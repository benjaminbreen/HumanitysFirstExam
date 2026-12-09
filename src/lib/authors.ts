import authorsFile from "@data/authors.json";
import biosFile from "@data/author-bios.json";
import {
  authors as canonAuthors,
  getQuestion,
  stancesForWork,
  type Author,
  type Person,
  type Stance,
  type Work,
} from "@/lib/data";
import { resultModels, resultQuestionIds, resultsFor, split, type Dir, type Part, type Position } from "@/lib/results";

// Author pages: every person with a work in the canon or a passage in a position key.

export type RefLink = { name: string; url: string };
type Bio = { lead: string[]; links: RefLink[] };
const bios = (biosFile as { bios: Record<string, Bio> }).bios;

const people = authorsFile.people as Person[];
const personOf = authorsFile.byAuthor as Record<string, string>;
const personKey = (name: string) => personOf[name] ?? `x-${name}`;

const fold = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A key passage this person wrote, in the position it supports. */
export type KeyPassage = { title: string; year: number | string; text: string };
/** `broad`: the passage fits a broad group of positions but none of its positions; `position` then stands for the group. */
export type KeyHolding = { position: Position; passages: KeyPassage[]; broad?: boolean };

export type ModelRow = {
  id: string; name: string; group: string; n: number;
  /** Answers by side and outside or unusable, as on the question pages. */
  parts: Record<Part, number>;
  /** Answers that gave one of this author's positions, by side. */
  mine: Partial<Record<Dir, number>>;
  mineTotal: number;
};

export type Answer = {
  question: string;
  stances: (Stance & { w: Work })[];
  holdings: KeyHolding[];
  models: ModelRow[];
  /** Other writers quoted for the same positions. */
  peers: string[];
};

export type AuthorPage = {
  key: string; slug: string; person: Person; short: string;
  works: Work[];
  /** Works quoted in a key that are not in the canon list. */
  keyWorks: { title: string; year: number | string }[];
  questions: string[];
  lead: string[];
  links: RefLink[];
};

const canonByKey = new Map(canonAuthors.map((a) => [a.id, a]));

// Key passages grouped by person, then question, then position.
const holdingsByKey = new Map<string, Map<string, KeyHolding[]>>();
for (const qid of resultQuestionIds) {
  const r = resultsFor(qid)!;
  const broad = r.groups.filter((g) => g.passages?.length).map((g): Position => (
    { id: g.id, dir: g.dir, short: g.label, claim: g.label, reason: "For a reason that none of the group's positions gives.", group: g.label, passages: g.passages! }
  ));
  for (const pos of [...r.positions, ...broad]) {
    const byPerson = new Map<string, KeyPassage[]>();
    for (const x of pos.passages) {
      const k = personKey(x.author);
      byPerson.set(k, [...(byPerson.get(k) ?? []), { title: x.title, year: x.year, text: x.text }]);
    }
    for (const [k, passages] of byPerson) {
      const qs = holdingsByKey.get(k) ?? new Map<string, KeyHolding[]>();
      qs.set(qid, [...(qs.get(qid) ?? []), { position: pos, passages, ...(broad.includes(pos) && { broad: true }) }]);
      holdingsByKey.set(k, qs);
    }
  }
}

const bare = (n: string) => n.replace(/\s*\(.*?\)$/, "");

export const authorPages: AuthorPage[] = (() => {
  const keys = new Set([...canonByKey.keys(), ...holdingsByKey.keys()]);
  const used = new Set<string>();
  const out: AuthorPage[] = [];
  for (const key of keys) {
    const canon: Author | undefined = canonByKey.get(key);
    const person: Person = canon ?? people.find((p) => p.id === key) ?? {
      id: key, name: key.replace(/^x-/, ""), wikidata: null, description: null, url: null, image: null, born: null, died: null,
    };
    const name = bare(person.name);
    let slug = fold(name) || fold(key);
    if (used.has(slug)) slug = `${slug}-${fold(key)}`;
    used.add(slug);
    const held = holdingsByKey.get(key);
    const canonTitles = new Set((canon?.works ?? []).map((w) => fold(w.title)));
    const keyWorks = new Map<string, { title: string; year: number | string }>();
    for (const hs of held?.values() ?? [])
      for (const h of hs) for (const p of h.passages) if (![...canonTitles].some((t) => fold(p.title).startsWith(t) || t.startsWith(fold(p.title)))) keyWorks.set(fold(p.title), { title: p.title, year: p.year });
    const bio = bios[key];
    out.push({
      key, slug, person: { ...person, name },
      // The surname as the canon gives it, unless that is not part of the name shown ("King" for Ada Lovelace).
      short: canon && name.includes(canon.short) ? canon.short : name.split(" ").at(-1)!,
      works: canon?.works ?? [],
      keyWorks: [...keyWorks.values()].sort((a, b) => Number(a.year) - Number(b.year)),
      questions: [...new Set([...(canon?.questions ?? []), ...(held?.keys() ?? [])])].sort(),
      lead: bio?.lead ?? [],
      links: bio?.links ?? [],
    });
  }
  return out;
})();

const bySlug = new Map(authorPages.map((a) => [a.slug, a]));
const byKey = new Map(authorPages.map((a) => [a.key, a]));
export const getAuthorPage = (slug: string) => bySlug.get(slug);
/** The author page for an author string as it appears in works or key passages. */
export const authorPageByName = (name: string) => byKey.get(personKey(name));
export const authorPageFor = (a: { id: string }) => byKey.get(a.id);
export const authorHref = (a: { id: string }) => {
  const p = byKey.get(a.id);
  return p ? `/authors/${p.slug}` : null;
};

const DIRS: Dir[] = ["yes", "partly", "no", "other"];

/** Everything the page shows under each question the author answers. */
export function answersFor(page: AuthorPage): Answer[] {
  const held = holdingsByKey.get(page.key);
  return page.questions.map((qid) => {
    const stances = page.works.flatMap((w) => stancesForWork(w.id).filter((s) => s.question === qid).map((s) => ({ ...s, w })));
    const holdings = held?.get(qid) ?? [];
    const r = resultsFor(qid);
    const models: ModelRow[] =
      r && holdings.length
        ? resultModels
            .filter((m) => r.modes.defend[m.id]?.n)
            .map((m) => {
              const counts = r.modes.defend[m.id].counts;
              const mine: Partial<Record<Dir, number>> = {};
              for (const h of holdings) mine[h.position.dir] = (mine[h.position.dir] ?? 0) + (counts[h.position.id] ?? 0);
              const s = split(r, m.id);
              return { id: m.id, name: m.name, group: m.group, n: s.n, parts: s.parts, mine, mineTotal: DIRS.reduce((t, d) => t + (mine[d] ?? 0), 0) };
            })
        : [];
    const peers = [
      ...new Set(holdings.flatMap((h) => h.position.passages.map((x) => personKey(x.author)).filter((k) => k !== page.key))),
    ];
    return { question: qid, stances, holdings, models, peers };
  });
}

/** Writers who share the most key positions with this author. */
export function kindred(page: AuthorPage, limit = 6) {
  const held = holdingsByKey.get(page.key);
  if (!held) return [];
  const ids = (qs: Map<string, KeyHolding[]>) => [...qs].flatMap(([q, hs]) => hs.map((h) => `${q}:${h.position.id}`));
  const mine = new Set(ids(held));
  const score = new Map<string, number>();
  for (const [k, qs] of holdingsByKey) {
    if (k === page.key) continue;
    const n = ids(qs).filter((x) => mine.has(x)).length;
    if (n) score.set(k, n);
  }
  return [...score]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .flatMap(([k, n]) => (byKey.get(k) ? [{ page: byKey.get(k)!, shared: n }] : []));
}

/** The author page for an author string as it appears in works or key passages. */
export function authorHrefByName(name: string) {
  const p = byKey.get(personKey(name));
  return p ? `/authors/${p.slug}` : null;
}

/** The work page for a quoted title, when that work is in the canon. */
export function workHrefFor(name: string, title: string) {
  const t = fold(title);
  const w = byKey
    .get(personKey(name))
    ?.works.find((w) => [w.title, w.originalTitle].some((x) => x && (fold(x) === t || t.startsWith(fold(x)) || fold(x).startsWith(t))));
  return w ? `/sources/${w.id}` : null;
}

export const questionText = (id: string) => getQuestion(id)?.question ?? id;
