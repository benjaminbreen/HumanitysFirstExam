import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaceToggle } from "@/components/FaceToggle";
import { Info } from "@/components/Info";
import { ModelAnswers } from "@/components/ModelAnswers";
import { Pager } from "@/components/Pager";
import { PassageView } from "@/components/PassageView";
import { Sides } from "@/components/Sides";
import {
  getQuestion,
  getTheme,
  passagesForQuestion,
  questionStats,
  questions,
  sidesForQuestion,
  span,
  models,
} from "@/lib/data";
import { asked, resultModels, resultsFor, sorter, type Mode } from "@/lib/results";

export const dynamicParams = false;

export function generateStaticParams() {
  return questions.map((q) => ({ slug: q.slug }));
}

export async function generateMetadata({ params }: PageProps<"/questions/[slug]">): Promise<Metadata> {
  const q = getQuestion((await params).slug);
  return q ? { title: `${q.id}: ${q.question}` } : {};
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section data-nav-item className="mt-12 border-t border-rule pt-4 sm:mt-20 sm:pt-5">
      <h2 className="mb-5 font-pixel text-[20px] sm:mb-8 sm:text-[24px] leading-none">
        <FaceToggle>{title}</FaceToggle>
      </h2>
      {children}
    </section>
  );
}

const modelName = (id: string) => models.find((m) => m.id === id)?.name.replace(/ \(.*\)$/, "") ?? id;

function aboutAnswers(q: NonNullable<ReturnType<typeof resultsFor>>) {
  const missing = resultModels.filter((m) => !asked(q).some((a) => a.id === m.id));
  return [
    <>
      {missing.length ? `${asked(q).length} of ${resultModels.length}` : `All ${resultModels.length}`} models have answered
      {missing.length ? `; not yet ${missing.map((m) => m.name).join(" or ")}` : ""}. With 50 answers per model, a share can move about 14 points either way by chance.
    </>,
    <>
      {modelName(sorter)} sorted each answer into a position. The <Link href="/leaderboard">leaderboard</Link> checks this against a second AI sorter and a sample sorted by hand.
    </>,
  ];
}

// One fact in the header strip: a ledger label above its value.
function Fact({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <dt className="label text-ink-faint">{label}</dt>
      <dd className="mt-1.5 text-[15px] leading-snug text-ink">{children}</dd>
    </div>
  );
}

export default async function QuestionPage({ params, searchParams }: PageProps<"/questions/[slug]">) {
  const q = getQuestion((await params).slug);
  if (!q) notFound();
  const results = resultsFor(q.id);
  const mode: Mode = (await searchParams).prompt === "survey" ? "survey" : "defend";
  const theme = getTheme(q.theme);
  const s = questionStats(q);
  const passages = passagesForQuestion(q.id);
  const i = questions.findIndex((x) => x.id === q.id);
  const prev = questions[(i - 1 + questions.length) % questions.length];
  const next = questions[(i + 1) % questions.length];

  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[15px] text-ink-soft">
          <Link href="/results" className="hover:text-ink">Results</Link>
          <span className="text-ink-faint">/</span>
          <span className="num font-mono text-[13px]">{q.id}</span>
        </nav>
        <Pager noun="question"
          prev={{ href: `/questions/${prev.slug}`, title: `${prev.id}: ${prev.question}` }}
          next={{ href: `/questions/${next.slug}`, title: `${next.id}: ${next.question}` }} />
      </div>

      <header className="mt-3 sm:mt-5">
        {theme && (
          <Link href={`/themes/${theme.slug}`} className="theme-name text-[16px] hover:underline hover:underline-offset-4">
            {theme.name}
          </Link>
        )}
        <h1 className="mt-2 max-w-5xl text-[1.85rem] leading-[1.06] sm:mt-3 font-semibold tracking-[-0.035em] sm:text-[3.5rem]">
          {q.question}
        </h1>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t sm:mt-10 sm:gap-x-8 sm:gap-y-5 border-rule pt-3 sm:grid-cols-4 lg:grid-cols-12">
          <Fact label="Question" className="hidden sm:block lg:col-span-2"><span className="num font-mono">{q.id}</span></Fact>
          <Fact label="Span" className="lg:col-span-2"><span className="num">{span(s)}</span></Fact>
          <Fact label="Works" className="lg:col-span-2"><span className="num">{s.workCount}</span></Fact>
          <Fact label="Languages" className="lg:col-span-6">
            {s.languages.join(", ")}{" "}
            <Info align="right" lines={[
              !results && <>No model has been asked this question yet.</>,
              results && !results.draft && <>One of the first six questions, whose positions were checked by hand.</>,
              ...(results ? aboutAnswers(results) : []),
            ]} />
          </Fact>
        </dl>
        {results && (
          <p className="mt-6 text-[15px]">
            <Link href={`/experiments/answer?q=${q.slug}`} className="text-modern hover:underline hover:underline-offset-4">
              Answer this question yourself →
            </Link>
          </p>
        )}
      </header>

      {results && (
        <Section title="Model answers">
          <ModelAnswers q={results} mode={mode} href={(m) => (m === "survey" ? `/questions/${q.slug}?prompt=survey` : `/questions/${q.slug}`)}
            all={(row) => `/questions/${q.slug}/answers?${new URLSearchParams({ ...(mode === "survey" ? { prompt: "survey" } : {}), ...(row ? { row } : {}) })}`.replace(/\?$/, "")} />
        </Section>
      )}

      <Section title={results ? "Answers in the sources" : "Answers"}>
        <Sides sides={sidesForQuestion(q.id)} />
      </Section>

      {passages.length > 0 && (
        <Section title="Passages">
          {passages.map((p) => (
            <PassageView key={p.id} p={p} showWork />
          ))}
        </Section>
      )}

      <p className="mt-12 text-[15px]">
        <Link href={`/search?q=${encodeURIComponent(q.question)}`} className="text-modern hover:underline hover:underline-offset-4">
          Search the corpora for this question →
        </Link>
      </p>

      <nav className="mt-12 grid grid-cols-2 gap-6 border-t sm:mt-20 sm:gap-10 border-rule pt-4">
        <Link href={`/questions/${prev.slug}`} className="group">
          <span className="label">← {prev.id}</span>
          <span className="mt-3 block text-[1.05rem] leading-snug font-medium group-hover:underline group-hover:underline-offset-4">{prev.question}</span>
        </Link>
        <Link href={`/questions/${next.slug}`} className="group text-right">
          <span className="label">{next.id} →</span>
          <span className="mt-3 block text-[1.05rem] leading-snug font-medium group-hover:underline group-hover:underline-offset-4">{next.question}</span>
        </Link>
      </nav>
    </article>
  );
}
