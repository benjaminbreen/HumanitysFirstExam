import Link from "next/link";
import { FaceToggle } from "@/components/FaceToggle";
import { QuestionList } from "@/components/QuestionList";
import { PassageGrid, isGridOrder } from "@/components/PassageGrid";
import { ThemeCards, ThemeControls, type View } from "@/components/ThemeIndex";
import { isThemeSort, questions, themeSorts, themes } from "@/lib/data";
import { resultQuestionIds } from "@/lib/results";

const link = "underline underline-offset-4 hover:text-ink";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const view: View = params.view === "cards" ? "cards" : "list";
  const sort = view === "cards" && isThemeSort(params.sort) ? params.sort : "order";
  const grid = isGridOrder(params.grid) ? params.grid : "coverage";
  const sorted = [...themes].sort(themeSorts[sort].compare);

  return (
    <div className="flex flex-col">
      <div className="contents lg:mb-16 lg:grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_27rem] lg:items-start">
        <div className="mb-12 max-w-[38rem] lg:mb-0">
          <h1 className="mb-6 text-balance text-[28px] leading-[1.12] font-medium tracking-[-0.02em] sm:text-[34px]">
            How can we measure the epistemological range of AI against humanity&rsquo;s past?
          </h1>
          <p className="text-[1.05rem] leading-relaxed sm:text-[1.15rem]">
            When you ask a language model questions about human autonomy, how
            many of the positions that actual humans have historically taken do
            its answers cover? In part because of the incentivization of the
            &ldquo;helpful chatbot&rdquo; persona (and due to the pervasive
            influence of late 20th and early 21st century patterns of thought in
            training data) language models tend to be significantly more
            &ldquo;epistemologically narrow&rdquo; than the human historical
            record. This site collects the perspectives of humans who lived
            between the years 1600 and 1950 on a set of questions relating to
            humans and machines, then uses them to test contemporary language
            models.
          </p>
          <p className="mt-5 text-[13px] leading-relaxed text-ink-soft">
            This is a prototype created by{" "}
            <a href="https://benjaminpbreen.com" className={link}>Benjamin Breen</a> and{" "}
            <a href="https://www.linkedin.com/in/nathan-cl-davies" className={link}>Nathan Davies</a>.
            It was funded by a 2026{" "}
            <a href="https://blog.cosmos-institute.org/p/announcing-80-new-cosmos-grantees" className={link}>
              Cosmos Institute grant
            </a>{" "}
            for AI research.{" "}
            <Link href="/about" className="text-modern hover:underline hover:underline-offset-4">
              Why this project →
            </Link>
          </p>
        </div>
        <div className="mb-16 lg:mb-0">
          <PassageGrid order={grid} view={view} sort={sort} />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="font-pixel text-[32px] leading-none sm:text-[40px]">
          <FaceToggle>Themes</FaceToggle>
        </h2>
        <ThemeControls view={view} sort={sort} />
      </div>

      {view === "list" ? (
        <>
          <p className="mb-8 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            Each pie shows how one model&rsquo;s answers divide when it is asked for its own view: yes,
            partly, no or neither. The number under it is how many of the positions in the sources the
            model took. {`${resultQuestionIds.length} of the ${questions.length} questions have been asked so far. `} AI models sorted the answers into positions and read each answer&rsquo;s verdict;
            Ben Breen checked 47 sortings and 42 verdicts by hand.
          </p>
          <QuestionList themes={sorted} />
          <p className="mt-6 max-w-[44rem] text-[13px] leading-relaxed text-ink-soft">
            † An earlier run of 20 answers per question; see{" "}
            <Link href="/models" className="underline underline-offset-4 hover:text-ink">Models</Link>. Sources gives the
            number of positions in a question&rsquo;s key; for questions without a key yet, the number of works
            found so far and which way each answers.
          </p>
        </>
      ) : (
        <ThemeCards themes={sorted} />
      )}
    </div>
  );
}
