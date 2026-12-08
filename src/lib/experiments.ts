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

const phrases: Record<TraitId, Record<Band, (v: string) => string>> = {
  open: {
    high: (v) => `a wanderer. On a typical question its answers range across ${v} positions, more than most`,
    mid: (v) => `of middling conviction. On a typical question its answers range across ${v} positions`,
    low: (v) => `a creature of settled opinion. On a typical question its answers come to rest in ${v} positions`,
  },
  careful: {
    high: (v) => `It does as it is asked: ${v} of its answers answer the question in about 100 words.`,
    mid: (v) => `It keeps to the brief about half the time: ${v} of its answers answer the question in about 100 words.`,
    low: (v) => `It does not take instructions: only ${v} of its answers answer the question in about 100 words.`,
  },
  decisive: {
    high: (v) => `It likes a plain yes or no, and gives one ${v} of the time`,
    mid: (v) => `It gives a plain yes or no ${v} of the time`,
    low: (v) => `It prefers “partly” and “it depends”, giving a plain yes or no only ${v} of the time`,
  },
  agreeable: {
    high: (v) => `it runs with the crowd, taking the other models’ favourite position in ${v} of its answers.`,
    mid: (v) => `it takes the other models’ favourite position in ${v} of its answers.`,
    low: (v) => `it goes its own way, taking the other models’ favourite position in only ${v} of its answers.`,
  },
  anxious: {
    high: (v) => `Machines make it nervous: ${v} of its reasons are wary of them.`,
    mid: (v) => `It is wary of machines in ${v} of its reasons.`,
    low: (v) => `Machines rarely worry it: only ${v} of its reasons are wary of them.`,
  },
};

const pictureWord: Record<MachinePicture, string> = {
  tool: "a tool", servant: "a servant", rival: "a rival", monster: "a monster", living: "something alive",
};

/** The machine picture on which this model most exceeds the average of all the models,
 * or, when it exceeds none by 3 points or more, the picture it uses most. */
function pictureSentence(r: TraitRow) {
  const kinds = Object.keys(r.pictures) as MachinePicture[];
  const mean = (k: MachinePicture) => traitRows.reduce((s, o) => s + o.pictures[k], 0) / traitRows.length;
  const k = kinds.reduce((best, k) => (r.pictures[k] - mean(k) > r.pictures[best] - mean(best) ? k : best), kinds[0]);
  if (r.pictures[k] - mean(k) >= 0.03)
    return `More than the other models, it pictures the machine as ${pictureWord[k]} (${pct(r.pictures[k])} of reasons, against ${pct(mean(k))} on average).`;
  const top = kinds.reduce((best, k) => (r.pictures[k] > r.pictures[best] ? k : best), kinds[0]);
  return `Like the others, it most often pictures the machine as ${pictureWord[top]} (${pct(r.pictures[top])} of reasons).`;
}

/** The sentences of a model's card, in order. Question ids are returned separately so the page can link them. */
export function profile(r: TraitRow, name: string) {
  const say = (id: TraitId, v: string) => phrases[id][band(id, r.model)](v);
  const m = matchesFor(r.model);
  const kin = m?.closest[0];
  const foe = m?.never[0];
  return {
    temperament: `${name} is ${say("open", r.open.toFixed(1))}. ${say("careful", pct(r.careful))} ${say("decisive", pct(r.decisive))}, and ${say("agreeable", pct(r.agreeable))} ${say("anxious", pct(r.anxious))}`,
    strongest: r.strongest && {
      lead: r.strongest.share < 0.3 ? "Its firmest view, such as it is, is on" : "Its firmest view is on",
      question: r.strongest.question,
      text: `${pct(r.strongest.share)} of its answers say “${r.strongest.label}”`,
    },
    divided: r.divided && { question: r.divided.question, text: `its most common answer gets only ${pct(r.divided.share)}` },
    picture: pictureSentence(r),
    kin: kin && { author: kin.author, n: kin.n },
    foe: foe && { author: foe.author, positions: foe.of.length },
  };
}
