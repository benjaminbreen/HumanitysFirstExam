import resultsFile from "@data/results.json";

// Model answers for the pilot questions, sorted into each question's position key.
// Built by scripts/build-results.py.

/** "partly": yes in some respects, cases or times and no in others. "other": neither (Ben, 7 Dec 2026). */
export type Dir = "yes" | "partly" | "no" | "other";
export type Mode = "defend" | "survey";
export type Part = Dir | "outside" | "unusable";

export type ResultModel = { id: string; name: string; head: string; sub: string; group: string; note: string };
export type Position = {
  id: string;
  dir: Dir;
  short: string;
  claim: string;
  reason: string;
  group: string;
  passages: { author: string; title: string; year: number | string; text: string }[];
};
export type OutsideGroup = { key: string; label: string; argument: string; relation: string; position: string | null; examples: string[] };
export type Example = { n: number; text: string; gist: string | null };
export type ModelResult = { n: number; counts: Record<string, number>; /** Own-view answers by side: see scripts/build-results.py. */ sides?: Partial<Record<Dir, number>>; examples: Record<string, Example[]> };
export type QuestionResult = {
  labels: Record<Dir, string>;
  /** A draft key (5–6 Dec 2026); only some models have been asked. */
  draft: boolean;
  /** Broad groups of positions. An own-view answer that fits a group but none of its positions is counted under the group id. */
  groups: { id: string; label: string; dir: Dir; /** Period passages whose reason fits the group but none of its positions. */ passages?: Position["passages"] }[];
  positions: Position[];
  outsideGroups: OutsideGroup[];
  modes: Record<Mode, Record<string, ModelResult>>;
};

const file = resultsFile as unknown as { sorter: string; clusterer: string; models: ResultModel[]; questions: Record<string, QuestionResult> };

export const resultModels = file.models;
export const sorter = file.sorter;
export const clusterer = file.clusterer;
export const resultsFor = (id: string): QuestionResult | undefined => file.questions[id];
export const resultQuestionIds = Object.keys(file.questions);

/** The models that have answers to this question. */
export const asked = (q: QuestionResult) => resultModels.filter((m) => q.modes.defend[m.id]?.n || q.modes.survey[m.id]?.n);

export const PARTS: Part[] = ["yes", "partly", "no", "other", "outside", "unusable"];
export const partColor: Record<Part, string> = {
  yes: "var(--ans-yes)",
  partly: "var(--ans-partly)",
  no: "var(--ans-no)",
  other: "var(--ans-other)",
  outside: "var(--ans-outside)",
  unusable: "var(--ans-unusable)",
};

/** Own-view answers of one model, split by answer (yes, partly, no, neither) and outside or unusable. */
export function split(q: QuestionResult, m: string) {
  const r = q.modes.defend[m];
  const parts: Record<Part, number> = { yes: 0, partly: 0, no: 0, other: 0, outside: r?.counts.outside ?? 0, unusable: r?.counts.unusable ?? 0 };
  for (const d of ["yes", "partly", "no", "other"] as Dir[]) parts[d] = r?.sides?.[d] ?? 0;
  const used = q.positions.filter((p) => r?.counts[p.id]);
  const top = [...used].sort((a, b) => r.counts[b.id] - r.counts[a.id])[0];
  return { n: r?.n ?? 0, parts, used: used.length, of: q.positions.length, top: top ? { short: top.short, n: r.counts[top.id] } : null };
}

/** Groups that some model answered into without giving any of their positions' reasons. */
export const groupRows = (q: QuestionResult, d: Dir) =>
  q.groups.filter((g) => g.dir === d && (g.passages?.length || resultModels.some((m) => q.modes.defend[m.id]?.counts[g.id])));

/** The label of the row an answer counts in. */
export function rowLabel(q: QuestionResult, k: string) {
  if (k === "outside") return "Outside the sources";
  if (k === "unusable") return "No usable answer";
  const g = q.groups.find((x) => x.id === k);
  return g ? `Reason not in the sources: ${g.label}` : (q.positions.find((p) => p.id === k)?.short ?? k);
}

/** Outside groups big enough to show as rows: at least `min` answers across all models in this mode. */
export function shownGroups(q: QuestionResult, mode: Mode, min = 3) {
  return q.outsideGroups.filter((g) => resultModels.reduce((s, m) => s + (q.modes[mode][m.id]?.counts[g.key] ?? 0), 0) >= min);
}

export function relationText(q: QuestionResult, g: OutsideGroup) {
  if (/^miscellaneous/i.test(g.label)) return "";
  if (g.relation === "new") return "new";
  const p = q.positions.find((x) => x.id === g.position);
  return p ? `${g.relation === "near" ? "close to" : "a variant of"} “${p.short}”` : g.relation;
}
