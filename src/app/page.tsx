import Link from "next/link";
import { PassageGrid, isGridOrder } from "@/components/PassageGrid";
import { Story } from "@/components/Story";
import { buildStory } from "@/lib/story";

const link = "underline underline-offset-4 hover:text-ink";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const grid = isGridOrder(params.grid) ? params.grid : "coverage";

  return (
    <div className="flex flex-col">
      <div className="contents lg:mb-20 lg:grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_27rem] lg:items-start">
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
          <PassageGrid order={grid} />
        </div>
      </div>

      <Story d={buildStory()} />

      <section className="mt-16 border-t border-rule pt-8 sm:mt-24 sm:pt-10">
        <Link href="/results" className="group block max-w-[44rem]">
          <span className="font-pixel text-[26px] leading-none group-hover:underline group-hover:underline-offset-8 sm:text-[40px]">Results →</span>
          <span className="mt-3 block text-[15px] leading-relaxed text-ink-soft sm:text-[1.05rem]">
            Every question asked so far, by theme: how each model&rsquo;s answers divide, the kinds of reasons they give,
            and the positions no model took.
          </span>
        </Link>
        <ul className="mt-8 grid gap-x-10 gap-y-5 text-[15px] sm:grid-cols-3">
          <li>
            <Link href="/leaderboard" className="text-modern hover:underline hover:underline-offset-4">Leaderboard →</Link>
            <span className="mt-1 block text-[13.5px] leading-snug text-ink-soft">Models ranked by the spread of their answers.</span>
          </li>
          <li>
            <Link href="/sources" className="text-modern hover:underline hover:underline-offset-4">Sources →</Link>
            <span className="mt-1 block text-[13.5px] leading-snug text-ink-soft">The works and passages the positions come from.</span>
          </li>
          <li>
            <Link href="/method" className="text-modern hover:underline hover:underline-offset-4">Method →</Link>
            <span className="mt-1 block text-[13.5px] leading-snug text-ink-soft">How questions, positions and answers were made and sorted.</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
