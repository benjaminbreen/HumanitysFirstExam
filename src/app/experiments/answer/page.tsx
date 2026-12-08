import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Info } from "@/components/Info";
import { FaceToggle } from "@/components/FaceToggle";
import { ForceDark } from "@/components/ForceDark";
import { whereData } from "@/lib/where";
import { Answer } from "./Answer";

const pick = (n: number) => Math.floor(Math.random() * n);

export const metadata: Metadata = { title: "Answer it yourself" };

export default async function AnswerPage({ searchParams }: PageProps<"/experiments/answer">) {
  // Each visit starts on a random question, chosen per request so the page never flashes question 1 first.
  await connection();
  const { questions, authors } = whereData();
  // ?q= (a question's slug or id, as linked from its question page) opens that question; otherwise pick one.
  const q = (await searchParams).q;
  const asked = questions.findIndex((x) => x.slug === q || x.id === q);
  const first = asked >= 0 ? asked : pick(questions.length);
  return (
    <>
      <ForceDark />
      <header className="mx-auto max-w-2xl text-center sm:-mt-8">
        <nav aria-label="Breadcrumb" className="text-[12px] text-ink-faint">
          <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        </nav>
        <h1 className="mt-1 font-pixel text-[24px] leading-none sm:text-[32px]">
          <FaceToggle>Answer it yourself</FaceToggle>
        </h1>
        <p className="mt-2 text-[14px] leading-snug text-ink-soft">
          <Link href="/" className="text-modern hover:underline">Humanity’s First Exam</Link> asks AI models
          {questions.length} questions about human autonomy and the human-machine relationship, then compares their answers with human
          thinkers between 1600 and 1950. Now you can answer yourself. Type your answer to the question below. A sorting
          model (<a href="https://docs.typesafe.ai/introduction" className="text-modern hover:underline">Jev</a>) will
          match it to the closest human and AI-authored positions in our corpus.{" "}
          <Info align="right" lines={[
            <>Jev is made by TypeSafe and reached through OpenRouter. For each position it judges whether your answer gives the same answer for the same main reason, and returns a probability. A position counts as yours at 50% or more. It also judges which positions are nearest in spirit, and whether your answer gives a reason, is a joke, or is abusive.</>,
            <>The models’ own answers were sorted by Claude Opus 5.5, so your answer and theirs were sorted by different programs. Each model answered each question 50 times.</>,
            <>Your text is sent to OpenRouter and TypeSafe to be sorted. This site does not store it.</>,
          ]} />
        </p>
      </header>
      <div className="mt-5">
        <Answer questions={questions} authors={authors} first={first} />
      </div>
    </>
  );
}
