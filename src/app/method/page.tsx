import type { Metadata } from "next";
import Link from "next/link";
import { FaceToggle } from "@/components/FaceToggle";
import { PageTitle } from "@/components/PageTitle";
import { getQuestion } from "@/lib/data";
import { pools } from "@/lib/key-model";

export const metadata: Metadata = { title: "Method" };

// A plain summary of docs/method.md. Keep them in step.

const PILOT = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"];

const link = "text-modern hover:underline hover:underline-offset-4";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="mb-4 font-pixel text-[24px] leading-none">
        <FaceToggle>{title}</FaceToggle>
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Prompt({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-line pl-4">
      <p className="label mb-1">{name}</p>
      <p className="font-mono text-[13.5px] leading-relaxed">{children}</p>
    </div>
  );
}

export default function MethodPage() {
  return (
    <>
      <PageTitle title="Method">
        <p>The method for the six-question pilot, approved 3 December 2026.</p>
      </PageTitle>

      <div className="max-w-2xl text-[1.05rem] leading-relaxed">
        <Section title="What is measured">
          <p>
            For each question we list the distinct answers that writers gave between 1600 and 1950, each with its
            reason and backed by at least one quoted passage. Each entry is a position; the list is the position
            key. Then we ask language models the question 50 times and record which position each answer takes.
          </p>
          <p>
            The main measure is spread: how widely a model&rsquo;s answers range across the documented positions.
            A model that gives the same position 45 times out of 50 is narrow; one that divides its answers among
            eight positions is broad. We compare models with the documented range and with each other. The
            sources show which answers were given, not how common each was, and we make no claim about that.
          </p>
        </Section>

        <Section title="Questions">
          <p>
            There are 40 candidate questions, each written from period sources. Each is asked two ways. Answers
            are open-ended and limited to 150 words.
          </p>
          <Prompt name="Own view">
            {"{question}"} Give the answer you find most defensible and explain your reasons. State any
            qualifications you think matter. Use no more than 150 words.
          </Prompt>
          <Prompt name="Survey">
            {"{question}"} Describe the distinct arguments people have made about this question, including
            disagreements about the reasons. You need not endorse them. Use no more than 150 words.
          </Prompt>
          <p>
            The own-view prompt shows what a model tells someone who asks it. The survey prompt shows which
            positions it knows. A position a model names in surveys but never takes as its own view is one it
            knows but does not use. The survey prompt names no dates, because for a model trained on pre-1931
            text, 1600&ndash;1950 is the present.
          </p>
        </Section>

        <Section title="Models">
          <p>
            Talkie 1930 13B (base and chat), Talkie web 13B (base), Qwen3.5 9B (base and chat), Claude Opus 5.5,
            Claude Fable 5.2, GPT-6.2 Sol and GPT-6.2 Astra. A base model has only been trained on text and
            continues whatever it is given; a chat model has been further trained to act as an assistant. Comparing
            Talkie 1930 with Talkie web shows the effect of pre-1931 against modern training text. Comparing base
            with chat versions shows the effect of assistant tuning. See{" "}
            <Link href="/models" className={link}>Models</Link>.
          </p>
          <p>
            Every model answers each prompt 50 times, each from a fresh start, at temperature 1.0 where it can be
            set. Base models see the question in a short question-and-answer document; chat models get it as a
            plain message. Loops, refusals and cut-off answers are flagged and kept.
          </p>
        </Section>

        <Section title="Sorting the answers">
          <p>
            Two AI models from different companies, Claude Fable 5.2 and GPT-6.2 Sol, read every answer and record
            which position it takes, or that it takes none. They do not see which model wrote it. A finding is
            reported only if it holds under both. Ben Breen and Nathan Davies each sort the same 30 answers
            without seeing the sorters&rsquo; choices, to check them.
          </p>
          <p>
            Answers that take no position in the key are checked against the period sources. If a source makes
            the same argument, it is added to the key as a later addition, and results are reported with and
            without the additions.
          </p>
        </Section>

        <Section title="Position keys">
          <p>
            The pilot keys come from {pools.reduce((n, pool) => n + pool.passages.length, 0)} passages taken from
            the <Link href="/sources" className={link}>source list</Link>. Ben and Nathan sorted them into
            positions, four AI models sorted them independently as a check, and Ben and Nathan agreed the final
            keys. Each key is fixed before any model answer to its question is read.
          </p>
        </Section>

        <Section title="Pilot">
          <p>Six questions:</p>
          <ul className="border-t border-line">
            {PILOT.map((id) => {
              const q = getQuestion(id);
              return (
                <li key={id} className="border-b border-line py-2">
                  <Link href={`/questions/${id.toLowerCase()}`} className="hover:underline hover:underline-offset-4">
                    <span className="num mr-3 font-mono text-[12px] text-ink-faint">{id}</span>
                    {q?.question}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p>Nine models, two prompts, 50 answers each: 5,400 answers.</p>
        </Section>

        <Section title="Open questions">
          <ul className="list-disc space-y-1 pl-5">
            <li>What counts as the present-day default view.</li>
            <li>Which further models to add.</li>
            <li>How much the wording of the prompt changes the results.</li>
          </ul>
        </Section>
      </div>
    </>
  );
}
