import file from "@data/experiments.json";
import type { ResultModel } from "@/lib/results";

// Playful summaries of the sorted own-view answers. Built by scripts/build-experiments.py.

export type TraitId = "open" | "careful" | "decisive" | "agreeable" | "anxious";
export type MachinePicture = "tool" | "servant" | "rival" | "monster" | "living";
export type TraitRow = {
  model: string; n: number; unusable: number;
  /** The question where the model most often repeats one position (ties go to the position other models take least). */
  strongest: { question: string; position: string; label: string; share: number } | null;
  /** The question where its most common answer has the smallest share. */
  divided: { question: string; share: number } | null;
  /** Share of answers whose reason pictures the machine each way (Claude Haiku 5.5's tags). */
  pictures: Record<MachinePicture, number>;
  /** Words it uses more than the other models (log-odds against their pooled answers). */
  words: { word: string; n: number }[];
  /** Its commonest first two words, and how many answers open in bold type. */
  opening: { phrase: string; n: number; bold: number };
  median_words: number;
  /** The position it takes most often beyond the most any other model takes it. */
  lone: { question: string; label: string; n: number; others_max: number; gap: number } | null;
  /** A position it names when surveying the arguments but never holds as its own view. */
  unspoken: { question: string; label: string; named: number; others_held: number } | null;
  /** The models whose own-view answers it shares most and least (average share in common per question). */
  /** Questions on which all its answers take one position; positions taken across all questions; positions it names when surveying. */
  unanimous: number; range: number; known: number; outside: number;
  twin: { model: string; overlap: number };
  opposite: { model: string; overlap: number };
} & Record<TraitId, number>;
export type AuthorInfo = { name: string; image: string | null; born: number | null; died: number | null; description: string | null; positions: number };
export type Match = { author: string; n: number; questions: string[]; of: string[] };
export type ModelMatches = { answers: number; usable: number; closest: Match[]; never: Match[] };

const data = file as unknown as {
  questions: number;
  models: ResultModel[];
  traits: TraitRow[];
  authors: Record<string, AuthorInfo>;
  matches: Record<string, ModelMatches>;
};

export const experimentQuestions = data.questions;
export const experimentModels = data.models;
export const traitRows = data.traits;
export const authorInfo = (name: string) => data.authors[name];
export const matchesFor = (model: string) => data.matches[model];

/** The Big Five name (for fun), what is actually counted, and how to show the value. */
export const traits: { id: TraitId; name: string; adj: string; measure: string; tip: string; format: (v: number) => string }[] = [
  {
    id: "open",
    name: "Openness",
    adj: "open",
    measure: "Spread",
    tip: "The average number of different positions the model’s answers range across on each question (the leaderboard’s spread). 1 means it gives the same position every time.",
    format: (v) => v.toFixed(2),
  },
  {
    id: "careful",
    name: "Conscientiousness",
    adj: "conscientious",
    measure: "Follows the brief",
    tip: "The share of answers that answer the question and keep to about 100 words (110 or fewer), as the prompt asks. Base models are given the question as the start of a document rather than a request, so they are not really being asked.",
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    id: "decisive",
    name: "Extraversion",
    adj: "extraverted",
    measure: "Says yes or no",
    tip: "The share of answers that give a plain yes or no, rather than “partly” or neither.",
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    id: "agreeable",
    name: "Agreeableness",
    adj: "agreeable",
    measure: "Sides with the others",
    tip: "The share of answers that take the position the other eight models most often took on that question.",
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    id: "anxious",
    name: "Neuroticism",
    adj: "neurotic",
    measure: "Wary of machines",
    tip: "The share of answers whose reason is wary or fearful of machines, as tagged by Claude Haiku 5.5 for the kinds of reasons on the leaderboard.",
    format: (v) => `${Math.round(v * 100)}%`,
  },
];

// ---------- Procedural profiles ----------
// Every sentence is chosen by where the model ranks among the models shown, so the cards rewrite
// themselves when the data change.

export type Band = "high" | "mid" | "low";
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Where a model falls on one trait: in the top, middle or bottom third of the range from the lowest model to the highest.
 * Following the brief is judged against fixed cut-offs instead, since most models score near 100%. */
export function band(id: TraitId, model: string): Band {
  const me = traitRows.find((r) => r.model === model)![id];
  if (id === "careful") return me >= 0.9 ? "high" : me >= 0.5 ? "mid" : "low";
  const v = traitRows.map((r) => r[id]);
  const lo = Math.min(...v), hi = Math.max(...v);
  const at = hi > lo ? (me - lo) / (hi - lo) : 0.5;
  return at >= 2 / 3 ? "high" : at < 1 / 3 ? "low" : "mid";
}

const median = (id: TraitId) => {
  const v = traitRows.map((r) => r[id]).sort((a, b) => a - b);
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
};
export const traitMedian = median;

/** Five letters, O C E A N: a capital where the model is at or above the median of the models, small below it. */
export const letters = (r: TraitRow) =>
  traits.map((t) => (r[t.id] >= median(t.id) ? t.name[0] : t.name[0].toLowerCase())).join("");

/** How each question reads after “on” or “about” in a sentence. Written by hand; a new question falls back to its id. */
const topics: Record<string, string> = {
  Q01: "whether a machine can originate an idea",
  Q02: "whether fitting conversation proves a machine thinks",
  Q05: "whether physical causes explain human choices",
  Q07: "whether life needs more than physics and chemistry",
  Q08: "whether self-repair sets living things apart from machines",
  Q11: "whether a judge should follow a rule into injustice",
  Q14: "whether more capable machines must make humans subordinate",
  Q15: "whether science should try to end death",
  Q17: "whether labour-saving machinery helps workers",
  Q18: "whether machine work develops or dulls a worker",
  Q20: "whether habit makes a person freer",
  Q23: "whether writing things down weakens memory",
  Q24: "whether calculating devices weaken arithmetic",
  Q27: "whether a dangerous invention should be held back",
  Q28: "whether a machine that can suffer deserves humane treatment",
  Q30: "whether invention carries out a divine purpose",
  Q33: "whether a society can take another's machines without its ways",
  Q37: "whether tools are part of the body",
  Q38: "whether what we do through machines counts as our own ability",
  Q39: "whether love for an artificial being can survive the truth",
};
export const topicOf = (q: string) => topics[q] ?? q;

const pictureWord: Record<MachinePicture, string> = {
  tool: "a tool", servant: "a servant", rival: "a rival", monster: "a monster", living: "something alive",
};
const meanPicture = (k: MachinePicture) => traitRows.reduce((s, o) => s + o.pictures[k], 0) / traitRows.length;
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const count = (n: number) => n.toLocaleString("en");

/** Models whose spread is within a quarter of this one's: the ones a reader would otherwise find alike. */
const peersOf = (r: TraitRow) => traitRows.filter((o) => Math.abs(o.open - r.open) <= 0.25 * Math.max(o.open, r.open));

type Opener = { /** The sentence claims an extreme among all models, not just alike ones. */ global?: boolean; applies: (b: Band) => boolean; value: (r: TraitRow) => number; pick: "max" | "min"; text: (r: TraitRow, name: string) => string };

// Tried in order within each group of alike models. Each goes to the model that is the strict extreme of its
// group on that count, unless that model already has one, so alike models open differently.
const openers: Opener[] = [
  {
    global: true, applies: (b) => b === "low", value: (r) => r.unanimous, pick: "max",
    text: (r, n) => `${n} is the most immovable of the models. On ${r.unanimous} of the ${experimentQuestions} questions, all fifty of its answers take the same position.`,
  },
  {
    global: true, applies: (b) => b === "low", value: (r) => r.range, pick: "min",
    text: (r, n) => `${n} has the narrowest repertoire of any model: across all ${experimentQuestions} questions, it takes only ${r.range} different positions.`,
  },
  {
    applies: () => true, value: (r) => r.range, pick: "max",
    text: (r, n) =>
      band("open", r.model) === "low"
        ? `${n} is settled, but less so than the models most like it: across the ${experimentQuestions} questions it takes ${r.range} different positions, more than any of them.`
        : `Of the models most like it, ${n} ranges furthest: across the ${experimentQuestions} questions it takes ${r.range} different positions.`,
  },
  {
    applies: (b) => b === "low", value: (r) => r.known - r.range, pick: "max",
    text: (r, n) => `Asked to set out the arguments people have made, ${n} can name ${r.known} different positions. When it gives its own view, it picks from just ${r.range} of them.`,
  },
  {
    applies: (b) => b === "high", value: (r) => r.unusable, pick: "max",
    text: (r, n) => `${n} often loses the thread: ${pct(r.unusable)} of its answers never get round to answering the question.`,
  },
];

const openerFor = (() => {
  const given = new Map<string, Opener>();
  for (const o of openers)
    for (const r of traitRows) {
      const peers = o.global ? traitRows : peersOf(r);
      if (peersOf(r).length < 2 || !o.applies(band("open", r.model))) continue;
      const v = o.value(r);
      const strict = peers.every((p) => p.model === r.model || (o.pick === "max" ? o.value(p) < v : o.value(p) > v));
      if (strict && v > 0 && !given.has(r.model)) given.set(r.model, o);
    }
  return (r: TraitRow) => given.get(r.model);
})();

function character(r: TraitRow, name: string) {
  const v = r.open.toFixed(1);
  const opener = openerFor(r);
  const spread = {
    high: `Ask it the same question fifty times and its answers scatter across ${v} positions, on a typical question.`,
    mid: `On a typical question its fifty answers spread across ${v} positions.`,
    low: `Ask it the same question fifty times and its answers settle into ${v} positions, on a typical question.`,
  }[band("open", r.model)];
  if (opener) return `${opener.text(r, name)} ${spread}`;
  const lead = { high: `${name} is a wanderer.`, mid: `${name} holds its views loosely.`, low: `${name} is a creature of settled opinion.` }[band("open", r.model)];
  return `${lead} ${spread}`;
}

function voice(r: TraitRow) {
  const { phrase, n, bold } = r.opening;
  const [first, second = ""] = phrase.toLowerCase().split(" ");
  let s: string;
  if (bold >= r.n / 5) s = `It likes to announce its verdict: ${count(bold)} of its ${count(r.n)} answers open in bold type, most often with “${phrase}”.`;
  else if (n < 40) s = `It has no favourite way in; its commonest opening, “${phrase}…”, starts only ${n} of its ${count(r.n)} answers.`;
  else if (["if", "provided", "unless", "when"].includes(second)) s = `It says ${first}, on conditions: “${phrase}…” opens ${n} of its answers.`;
  else if (["but", "though", "although"].includes(second)) s = `It agrees, then takes some of it back: “${phrase}…” opens ${n} of its answers.`;
  else if (second === "because") s = `It gives its verdict and its reason in one breath: “${phrase}…” opens ${n} of its answers.`;
  else if (first === "yes" || first === "no") s = `It likes to open with a flat “${phrase.split(" ")[0]}” and get on with it.`;
  else s = `Its favourite way in is “${phrase}…”, which opens ${n} of its answers.`;
  if (r.median_words > 200) s += ` It cannot be hurried: asked for about 100 words, it typically writes ${r.median_words}.`;
  else if (r.median_words < 50) s += ` It is brisk: a typical answer is ${r.median_words} words.`;
  else if (band("careful", r.model) === "low") s += ` It does not take instructions: only ${pct(r.careful)} of its answers answer the question in about 100 words.`;
  const w = r.words.slice(0, 3).map((x) => `*${x.word}*`);
  if (w.length) s += ` Its favourite words, compared with the other models, are ${list(w)}.`;
  return s;
}

function convictions(r: TraitRow) {
  const out: string[] = [];
  if (r.lone && r.lone.gap >= 5)
    out.push(`On {${r.lone.question}}, it stands nearly alone: ${r.lone.n} of its 50 answers say “${r.lone.label}”, a view ${r.lone.others_max ? `no other model gives more than ${r.lone.others_max} times` : "no other model gives at all"}.`);
  const dec = band("decisive", r.model), agr = band("agreeable", r.model);
  const style = [
    dec === "low" ? `it prefers “partly” and “it depends” to a plain yes or no` : dec === "high" ? `it likes a plain yes or no (${pct(r.decisive)} of its answers)` : "",
    agr === "high" ? `on most questions it goes with the crowd` : agr === "low" ? `it rarely lands where the other models do (${pct(r.agreeable)} of its answers)` : "",
  ].filter(Boolean);
  if (style.length) out.push(`${style.join(", and ")}.`.replace(/^./, (c) => c.toUpperCase()));
  if (r.unspoken)
    out.push(`When it surveys the arguments ${r.lone && r.lone.gap >= 5 && r.lone.question === r.unspoken.question ? "on that same question" : `on {${r.unspoken.question}}`}, it brings up “${r.unspoken.label}” in ${r.unspoken.named} of 50 answers, but never once takes that view itself${r.unspoken.others_held >= 20 ? `, though the other models do, ${r.unspoken.others_held} times` : ""}.`);
  return out.join(" ");
}

function company(r: TraitRow, short: (id: string) => string) {
  let s = `Its nearest kin among the models is ${short(r.twin.model)}, with ${pct(r.twin.overlap)} of answers in common; it has least in common with ${short(r.opposite.model)} (${pct(r.opposite.overlap)}).`;
  const kinds = Object.keys(r.pictures) as MachinePicture[];
  const k = kinds.reduce((best, k) => (r.pictures[k] - meanPicture(k) > r.pictures[best] - meanPicture(best) ? k : best), kinds[0]);
  if (r.pictures[k] - meanPicture(k) >= 0.03) s += ` When it thinks of a machine, it thinks of ${pictureWord[k]} more often than the others do.`;
  const anx = band("anxious", r.model);
  if (anx === "high") s += ` Machines make it uneasy: ${pct(r.anxious)} of its reasons are wary of them.`;
  else if (anx === "low") s += ` Machines rarely worry it.`;
  return s;
}

/**
 * A model's card as three short paragraphs. Every sentence is chosen and filled in from its answers.
 * Markup: {Q30} is a linked question topic, *word* is a word the model uses.
 */
export function profile(r: TraitRow, name: string, short: (id: string) => string) {
  const m = matchesFor(r.model);
  return {
    paragraphs: [`${character(r, name)} ${voice(r)}`, convictions(r), company(r, short)].filter(Boolean),
    kin: m?.closest[0] ? { author: m.closest[0].author, n: m.closest[0].n } : null,
    foe: m?.never[0] ? { author: m.never[0].author } : null,
  };
}
