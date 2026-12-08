import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { whereData } from "@/lib/where";
import { Answer } from "./Answer";

const pick = (n: number) => Math.floor(Math.random() * n);

export const metadata: Metadata = { title: "Answer it yourself" };

export default async function AnswerPage() {
  // Each visit starts on a random question, chosen per request so the page never flashes question 1 first.
  await connection();
  const { questions, authors } = whereData();
  const first = pick(questions.length);
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Answer it yourself</span>
      </nav>
      <PageTitle title="Answer it yourself">
        <p>
          Answer one of the questions the models were asked, in the words they were given.{" "}
          <a href="https://docs.typesafe.ai/introduction" className="text-modern hover:underline">Jev</a>, an inexpensive decision
          model, sorts your answer into the positions found in writing from 1600 to 1950. The writers who took your
          position rise to meet you, followed by the model that takes it most often.{" "}
          <Info lines={[
            <>Jev is made by TypeSafe and reached through OpenRouter. For each position it judges whether your answer gives the same answer for the same main reason, and returns a probability. A position counts as yours at 50% or more. It also judges which positions are nearest in spirit, and whether your answer gives a reason, is a joke, or is abusive.</>,
            <>The models’ own answers were sorted by Claude Opus 5.5, so your answer and theirs were sorted by different programs. Each model answered each question 50 times.</>,
            <>Your text is sent to OpenRouter and TypeSafe to be sorted. This site does not store it.</>,
          ]} />
        </p>
      </PageTitle>
      <Answer questions={questions} authors={authors} first={first} />
    </>
  );
}
