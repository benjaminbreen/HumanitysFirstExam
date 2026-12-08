import guessFile from "@data/guess.json";
import strangeFile from "@data/strange.json";
import wordsFile from "@data/words.json";

// Data for the guessing game and the word clouds. Built by scripts/build-play.py.

export type GuessKind = "period" | "talkie" | "modern";
export type GuessItem = { id: number; kind: GuessKind; text: string; question: string; who: string; detail: string; href: string };
export const guessItems = (guessFile as unknown as { items: GuessItem[] }).items;

export type CloudWord = { word: string; size: number; sources: number; talkie: number; modern: number; example: string };
export type OwnWord = { word: string; n: number; size: number; example: string };
export const words = wordsFile as unknown as {
  counts: { passages: number; authors: number; sources: number; talkie: number; modern: number };
  modern: string[];
  old: CloudWord[];
  new: CloudWord[];
  models: { id: string; name: string; words: OwnWord[] }[];
};

/** Whether Talkie 1930 uses a word at a rate nearer the period sources' than the modern models' (on a log scale). */
export const talkieWithSources = (w: CloudWord) => {
  const l = (x: number) => Math.log(x + 0.5);
  return Math.abs(l(w.talkie) - l(w.sources)) <= Math.abs(l(w.talkie) - l(w.modern));
};

// The strangest sentences. Built by scripts/build-strange.py from the scores of three Claude Fable 5.2 readers.

export type StrangeKind = "image" | "wrong" | "swerve" | "specific" | "poem" | "aside" | "calm";
export type Strange = { rank: number; model: string; q: string; mode: "defend" | "survey"; n: number; text: string; score: number; kind: StrangeKind };
export const strange = strangeFile as unknown as { candidates: number; models: { id: string; name: string }[]; sentences: Strange[] };
export const strangeKinds: { id: StrangeKind; label: string }[] = [
  { id: "image", label: "Strange picture" },
  { id: "wrong", label: "Confidently wrong" },
  { id: "swerve", label: "Change of subject" },
  { id: "specific", label: "Oddly exact" },
  { id: "calm", label: "Calmly alarming" },
  { id: "aside", label: "Aside" },
  { id: "poem", label: "Accidental poetry" },
];
