import file from "@data/experiments.json";
import type { ResultModel } from "@/lib/results";

// Playful summaries of the sorted own-view answers. Built by scripts/build-experiments.py.

export type TraitId = "open" | "careful" | "decisive" | "agreeable" | "anxious";
export type TraitRow = { model: string; n: number; unusable: number } & Record<TraitId, number>;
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
