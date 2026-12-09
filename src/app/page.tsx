import Link from "next/link";
import { PassageGrid, isGridOrder } from "@/components/PassageGrid";
import { Story } from "@/components/Story";
import { buildStory } from "@/lib/story";

const link = "underline underline-offset-4 hover:text-ink";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const grid = isGridOrder(params.grid) ? params.grid : "coverage";
  const story = buildStory();
  const stats = { questions: story.field.length, positions: story.totalPositions, models: story.models.length };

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

      <Story d={story} />

      <section className="mt-12 flex flex-col items-center sm:mt-16">
        <Link
          href="/results"
          className="group block w-full max-w-[40rem] rounded-[4px] border border-line bg-surface px-6 py-7 text-center transition-colors hover:border-ink-faint sm:px-10 sm:py-9"
        >
          <span className="label">{`${stats.questions} questions · ${stats.positions} positions · ${stats.models} models`}</span>
          <span className="mt-3 block text-[24px] leading-tight font-medium tracking-[-0.02em] sm:text-[30px]">
            See the full results{" "}
            <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
          </span>
          <span className="mx-auto mt-3 block max-w-[30rem] text-[15px] leading-relaxed text-ink-soft">
            Every question asked so far, by theme: how each model&rsquo;s answers divide, the kinds of reasons they
            give, and the positions no model took.
          </span>
        </Link>
        <nav aria-label="More" className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-[15px]">
          <Link href="/leaderboard" className="text-modern hover:underline hover:underline-offset-4">Leaderboard</Link>
          <Link href="/sources" className="text-modern hover:underline hover:underline-offset-4">Sources</Link>
          <Link href="/method" className="text-modern hover:underline hover:underline-offset-4">Method</Link>
          <Link href="/experiments/answer" className="text-modern hover:underline hover:underline-offset-4">Answer a question yourself</Link>
        </nav>
      </section>
    </div>
  );
}
