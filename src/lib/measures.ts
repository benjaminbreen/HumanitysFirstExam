import allOpusFile from "@data/measures-all-opus.json";
import allSolFile from "@data/measures-all-sol.json";
import opusFile from "@data/measures-opus.json";
import solFile from "@data/measures-sol.json";
import tenOpusFile from "@data/measures-ten-opus.json";
import tenSolFile from "@data/measures-ten-sol.json";

// The measures of docs/method.md, Step 5, as computed by scripts/measures.py:
// one file per sorter (the AI model that sorted the answers into positions).

export type Wording = "stance" | "defend";
export type SorterId = "sol" | "opus";
type Ranged = { value: number; low: number; high: number } | null;
export type QuestionMeasure = {
  model: string; wording: Wording; question: string; n: number; positions_in_key: number;
  range: number; top: number; spread: Ranged; group_spread: Ranged;
};
export type ModelMeasure = {
  model: string; wording: Wording; questions: number; n: number;
  listed: number; group_only: number; outside: number; unusable: number;
  range: number; positions_in_key: number;
  mean_spread: number; mean_group_spread: number; mean_top: number;
  known: number; known_not_used: number;
  /** Share of answers that say yes or no, and the 95% range of the mean spread. */
  side: Ranged; spread_range: Ranged;
};
type File = { rows: QuestionMeasure[]; summary: ModelMeasure[] };

/** Which questions a table covers: all those asked so far (20 for Opus, 16 for Sol), or the six pilot questions. Older models were asked only the six. */
export type QuestionSet = "all" | "pilot";
const sets: Record<QuestionSet, Record<SorterId, File>> = {
  pilot: { sol: solFile as unknown as File, opus: opusFile as unknown as File },
  all: { sol: allSolFile as unknown as File, opus: allOpusFile as unknown as File },
};

// Ten further questions (keys drafted 5 Dec 2026). A model with answers to only some of them is left out.
const tenFiles: Record<SorterId, File> = { sol: tenSolFile as unknown as File, opus: tenOpusFile as unknown as File };
export const tenFurther = (sorter: SorterId) => ({
  rows: tenFiles[sorter].summary.filter((s) => s.wording === "stance" && s.questions === 10).sort((a, b) => b.mean_spread - a.mean_spread),
  byQuestion: tenFiles[sorter].rows.filter((r) => r.wording === "stance"),
});

/** Shown with the older models, on the first six questions only (Ben, 7 Dec 2026). */
const OLDER = new Set(["gpt-6.2-sol"]);

export const sorters: Record<SorterId, string> = { opus: "Claude Opus 5.5", sol: "GPT-6.2 Sol" };
export const wordings: Record<Wording, string> = { stance: "Current", defend: "First" };

/** One row per model for this wording, widest spread first. */
export const leaderboard = (sorter: SorterId, wording: Wording, set: QuestionSet = "pilot") => {
  const rows = sets[set][sorter].summary.filter((s) => s.wording === wording && !(set === "all" && OLDER.has(s.model)));
  // A run still in progress has answers for only some questions; it is left out until it has them all.
  const full = Math.max(...rows.map((s) => s.questions));
  return rows.filter((s) => s.questions === full).sort((a, b) => b.mean_spread - a.mean_spread);
};

export const byQuestion = (sorter: SorterId, wording: Wording, model: string, set: QuestionSet = "pilot") =>
  sets[set][sorter].rows.filter((r) => r.wording === wording && r.model === model);

/** Positions in each question's key, in question order. */
export const keySizes = (sorter: SorterId, set: QuestionSet = "pilot") => {
  const sizes = new Map<string, number>();
  for (const r of sets[set][sorter].rows) sizes.set(r.question, r.positions_in_key);
  return [...sizes].sort(([a], [b]) => a.localeCompare(b));
};
