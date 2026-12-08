import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { experimentQuestions } from "@/lib/experiments";

export const metadata: Metadata = { title: "Experiments" };

const pages = [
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
];

export default function ExperimentsPage() {
  return (
    <>
      <PageTitle title="Experiments">
        <p>
          Playful ways of reading the same answers the rest of the site reports: 50 answers from each of nine
          models to each of {experimentQuestions} questions, in which the model gives its own view. They are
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
