import Link from "next/link";
import { Info } from "@/components/Info";
import { FaceToggle } from "@/components/FaceToggle";
import { QuestionList } from "@/components/QuestionList";
import { PassageGrid, isGridOrder } from "@/components/PassageGrid";
import { KindsGrid, Untaken, untakenCount } from "@/components/KindsGrid";
import { TalkieCompare } from "@/components/Compare";
import { ThemeControls, type View } from "@/components/ThemeIndex";
import { themes } from "@/lib/data";

const link = "underline underline-offset-4 hover:text-ink";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const view: View = params.view === "talkie" ? "talkie" : "list";
  const grid = isGridOrder(params.grid) ? params.grid : "coverage";
  const sorted = [...themes].sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col">
      <div className="contents lg:mb-10 lg:grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_27rem] lg:items-start">
        <div className="mb-10 max-w-[38rem] sm:mb-12 lg:mb-0">
          <h1 className="intro mb-4 text-balance text-[24px] sm:mb-6 leading-[1.12] font-medium tracking-[-0.02em] sm:text-[34px]">
            How can we measure the epistemological range of AI against humanity&rsquo;s past?
          </h1>
          <p className="intro text-[0.98rem] leading-[1.6] sm:text-[1.15rem] sm:leading-relaxed [--d:90ms]">
            When you ask an AI model questions about human autonomy, how many of
            the positions that <em>actual</em>{" "}humans have historically taken do
            its answers cover? In part because of the incentivization of the
            &ldquo;helpful chatbot&rdquo; persona (and due to late 20th and early
            21st century patterns of thought in training data) language models
            tend to be significantly more &ldquo;epistemologically narrow&rdquo;
            than the human historical record. This site collects the perspectives
            of humans who lived between the years 1600 and 1950 on a set of
            questions relating to humans and machines, then uses them to test
            contemporary AI models.
          </p>
          <p className="intro mt-6 text-[15px] leading-snug font-medium text-ink [--d:180ms]">
            By{" "}
            <a href="https://www.linkedin.com/in/nathan-cl-davies" className={link}>Nathan Davies</a>{" "}
            <span className="font-normal text-ink-soft">(University of Oxford)</span> and{" "}
            <a href="https://benjaminpbreen.com" className={link}>Benjamin Breen</a>{" "}
            <span className="font-normal text-ink-soft">(UC Santa Cruz)</span>
          </p>
          <p className="intro mt-2 text-[12.5px] leading-relaxed text-ink-soft [--d:220ms]">
            Supported by a 2026{" "}
            <a href="https://blog.cosmos-institute.org/p/announcing-80-new-cosmos-grantees" className={link}>
              Cosmos Institute grant
            </a>{" "}
            and by compute from Anthropic’s AI for Science program.
          </p>
          <p className="intro mt-6 text-[15px] [--d:260ms]">
            <Link href="/experiments/answer" className="text-modern hover:underline hover:underline-offset-4">
              Answer a question yourself<span className="hidden sm:inline"> and see who agrees with you</span> →
            </Link>
          </p>
        </div>
        <div className="mb-10 sm:mb-16 lg:mb-0">
          <PassageGrid order={grid} view={view} />
        </div>
      </div>

      {/* Below the opening: fades in as one block during the intro. */}
      <div className="intro-soft flex flex-col [--d:500ms]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="font-pixel text-[26px] leading-none sm:text-[40px]">
          <FaceToggle>Themes</FaceToggle>
        </h2>
        <ThemeControls view={view} />
      </div>

      {view === "list" ? (
        <>
          <p className="mb-8 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            Each pie shows how one model&rsquo;s answers divide when it is asked for its own view: yes,
            partly, no or neither. The number under it is how many of the positions in the sources the
            model took.
          </p>
          <QuestionList themes={sorted} />
          <p className="mt-6 max-w-[44rem] text-[13px] leading-relaxed text-ink-soft">
            Sources gives the number of positions found for a question. For questions not yet asked, it gives
            the number of works found so far and which way each answers.
          </p>

          <h2 className="mt-12 mb-4 font-pixel text-[22px] sm:mt-20 leading-none sm:text-[32px]">Kinds of reasons</h2>
          <p className="mb-6 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            Each square is one position from the sources, placed by the kind of reason it gives. A filled
            square was taken by at least one of the four current assistants. The chart beside each set
            shows how often Talkie 1930 base and the current assistants give a reason of each kind.{" "}
            <Info lines={[
              <>The four current assistants are Claude Opus 5.5, Claude Fable 5.2, GPT-6.2 Astra and Gemini 4 Neon. A model took a position if at least one of its 50 own-view answers to that question was sorted into it.</>,
              <>Claude Haiku 5.5 read each position and each answer&rsquo;s reason and tagged its kind. A position can have more than one kind, and many have none of these, so the rows do not add up to all the positions.</>,
              <>In the chart, the share is of all a model&rsquo;s usable answers, across the questions asked so far. Talkie 1930 base was trained on text from before 1931 and continues a text; the current assistants are tuned to chat. The two differ in both ways.</>,
              <>When the tagging was repeated on 280 reasons, the two passes agreed on about seven or eight in ten of the reasons that either gave a kind.</>,
            ]} />
          </p>
          <KindsGrid />

          <h2 className="mt-10 mb-4 font-pixel text-[26px] leading-none sm:text-[32px]">Positions no model took</h2>
          <p className="mb-6 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            {`${untakenCount()} positions from the sources were not taken by any model as its own view. `}
            Hover over one to read it and a passage that states it.
          </p>
          <Untaken />
        </>
      ) : (
        <>
          <p className="mb-8 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            Talkie 1930 and Talkie web are the same model trained on different text: one on writing
            published before 1931, the other on the modern web. Each pie shows how a model&rsquo;s 50
            answers to a question divide. The arrow runs from where Talkie 1930 stands between no and
            yes to where Talkie web stands. The largest differences come first.{" "}
            <Info lines={[
              <>A model&rsquo;s place on the line is its share of yes answers minus its share of no answers, counting only the answers that say yes, partly or no.</>,
              <>An arrow is coloured when the gap is too large to be likely by chance, and paler when it is probable but less certain. A grey arrow is too close to call: only some of each model&rsquo;s 50 answers take a side, so small gaps arise by chance.</>,
              <>Both are base models: they continue a text and were not tuned to chat.</>,
              <>On two questions, the one about divine purpose and the one about adopting another society&rsquo;s machinery, the difference changed when the models were given a different opening text to continue. Treat those two with care.</>,
            ]} />
          </p>
          <TalkieCompare themes={sorted} />
        </>
      )}
      </div>
    </div>
  );
}
