import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { experimentQuestions } from "@/lib/experiments";

export const metadata: Metadata = { title: "Experiments" };

const pages = [
  {
    href: "/experiments/answer",
    title: "Answer it yourself",
    text: "Write your own answer to one of the questions. It is sorted into the positions in the sources; the writers who held yours rise to meet you, followed by the model that takes it most often.",
  },
  {
    href: "/experiments/traits",
    title: "Personality profiles",
    text: "Five measures of how each model answers, each given the name of one of the Big Five personality traits: openness, conscientiousness, extraversion, agreeableness and neuroticism.",
  },
  {
    href: "/experiments/writers",
    title: "Which writer does each model answer like?",
    text: "Each position a model takes was stated by writers between 1600 and 1950. Counting those writers ranks the ones each model agrees with most, and lists the ones it never agrees with.",
  },
  {
    href: "/experiments/strange",
    title: "The strangest sentences",
    text: "The oddest single sentences in 18,000 answers, picked and ranked by Claude Fable 5.2 reading without model names. Five hundred asphyxiated cats come first.",
  },
  {
    href: "/experiments/guess",
    title: "Person or machine?",
    text: "A guessing game. Read an excerpt and say who wrote it: a person between 1600 and 1950, a model trained only on text from before 1931, or a present-day chat model.",
  },
  {
    href: "/experiments/words",
    title: "Old words, new words",
    text: "Two clouds of words: the ones period writers used and present-day models do not, and the ones the models use and the writers did not. Then each model’s own favourite words.",
  },
];

export default function ExperimentsPage() {
  return (
    <>
      <PageTitle title="Experiments">
        <p>
          Playful ways of reading the same answers the rest of the site reports: 50 answers from each of nine
          models to each of {experimentQuestions} questions. They are
          not tests of personality, and nothing on these pages is a finding.
        </p>
      </PageTitle>
      <div className="grid max-w-4xl gap-4 sm:grid-cols-2">
        {pages.map((p) => (
          <Link key={p.href} href={p.href} className="group block rounded-[3px] border border-line p-5 hover:border-ink-faint">
            <h2 className="text-[1.2rem] font-semibold tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">{p.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{p.text}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
