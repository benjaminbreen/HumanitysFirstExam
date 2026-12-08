import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { guessItems } from "@/lib/play";
import { Game } from "./Game";

export const metadata: Metadata = { title: "Person or machine?" };

export default function GuessPage() {
  const n = (k: string) => guessItems.filter((i) => i.kind === k).length;
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Person or machine?</span>
      </nav>
      <PageTitle title="Person or machine?">
        <p>
          Each excerpt was written by one of three kinds of author: a person writing between 1600 and 1950; Talkie
          1930, a language model trained only on text published before 1931; or a present-day chat model. Read it
          and say which.{" "}
          <Info lines={[
            <>The pool holds {n("period")} excerpts from the period passages quoted on this site, {n("talkie")} from Talkie 1930’s answers and {n("modern")} from the answers of Claude Opus 5.5, Claude Fable 5.2, GPT-6.2 Astra, Gemini 4 Neon and Qwen3.5 9B chat. Each game draws four of each at random.</>,
            <>An excerpt is a run of whole sentences, 35 to 65 words long, unedited. Period passages are used only if they were written in English. Model excerpts come from answers giving the model’s own view, skip the opening sentence where they can, and leave out any with markdown, which would give the author away.</>,
            <>Your score stays in this browser tab and is not recorded.</>,
          ]} />
        </p>
      </PageTitle>
      <Game items={guessItems} />
    </>
  );
}
