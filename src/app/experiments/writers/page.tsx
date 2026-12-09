import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { AuthorName } from "@/components/Names";
import { PageTitle } from "@/components/PageTitle";
import { getQuestion } from "@/lib/data";
import { authorInfo, experimentModels, experimentQuestions, matchesFor, type AuthorInfo } from "@/lib/experiments";

export const metadata: Metadata = { title: "Which writer does each model answer like?" };

const life = (a: AuthorInfo) => (a.born || a.died ? `${a.born ?? ""}–${a.died ?? ""}` : null);

function Portrait({ a, size = "size-12" }: { a: AuthorInfo; size?: string }) {
  const box = `${size} shrink-0 rounded-full ring-1 ring-line`;
  if (!a.image)
    return <span aria-hidden className={`${box} flex items-center justify-center bg-surface font-serif text-ink-faint`}>{a.name.charAt(0)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={a.image} alt="" loading="lazy" className={`${box} bg-surface object-cover object-top`} />;
}

function QuestionLinks({ ids }: { ids: string[] }) {
  return (
    <>
      {ids.map((id, i) => {
        const q = getQuestion(id);
        return (
          <span key={id}>
            {i > 0 && ", "}
            {q ? <Link href={`/questions/${q.slug}`} className="num font-mono hover:text-ink hover:underline" data-tip={q.question}>{id}</Link> : id}
          </span>
        );
      })}
    </>
  );
}

export default async function WritersPage({ searchParams }: PageProps<"/experiments/writers">) {
  const sp = await searchParams;
  const pick = Array.isArray(sp.model) ? sp.model[0] : sp.model;
  const model = experimentModels.find((m) => m.id === pick) ?? experimentModels.find((m) => m.id === "claude-opus-5-5")!;
  const mine = matchesFor(model.id);
  const top = mine.closest[0]?.n ?? 1;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Writers</span>
      </nav>
      <PageTitle title="Kindred writers">
        <p>
          Every position in a question’s position key (the list of distinct answers, each with its reason, found
          in writing from 1600 to 1950) is backed by quoted passages, and each passage has an author. Counting the
          authors behind the positions a model takes shows which writers it agrees with most often, across{" "}
          {experimentQuestions} questions and 50 answers to each.{" "}
          <Info lines={[
            <>An answer counts for every author quoted for its position. An answer that fits only a broad group of positions, falls outside the key, or does not answer the question counts for no one.</>,
            <>Writers who appear in more questions have more chances to be agreed with, so the ranking favours them.</>,
            <>Agreeing with a writer’s position on one question is not agreeing with the writer in general. This is a game with the counts, not a finding.</>,
          ]} />
        </p>
      </PageTitle>

      <h2 className="label mb-3">Closest writer for each model</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {experimentModels.map((m) => {
          const best = matchesFor(m.id).closest[0];
          const a = best && authorInfo(best.author);
          const on = m.id === model.id;
          return (
            <Link
              key={m.id}
              href={`/experiments/writers?model=${m.id}`}
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={`flex items-center gap-3 rounded-[3px] border p-3 ${on ? "border-ink" : "border-line hover:border-ink-faint"}`}
            >
              {a && <Portrait a={a} />}
              <span className="min-w-0">
                <span className="block text-[13px] text-ink-faint">{m.name}</span>
                <span className="block truncate font-medium">{a ? a.name : "—"}</span>
                {best && <span className="num block font-mono text-[12px] text-ink-soft">{best.n} answers</span>}
              </span>
            </Link>
          );
        })}
      </div>

      <section id="closest" className="mt-12 max-w-4xl scroll-mt-6">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">{model.name}</h2>
        <p className="mt-2 text-[15px] text-ink-soft">
          Of its {mine.answers.toLocaleString("en")} answers, {mine.usable.toLocaleString("en")} took a position or a
          broad group in a key. The writers it agreed with most:
        </p>
        <ol className="mt-5 space-y-3">
          {mine.closest.map((r, i) => {
            const a = authorInfo(r.author);
            return (
              <li key={r.author} className="flex items-center gap-3 border-b border-line pb-3">
                <span className="num w-5 shrink-0 font-mono text-xs text-ink-faint">{i + 1}</span>
                <Portrait a={a} size="size-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <AuthorName name={r.author} className="font-medium">{a.name}</AuthorName>
                    {life(a) && <span className="num font-mono text-[12px] text-ink-faint">{life(a)}</span>}
                  </div>
                  <div className="text-[13px] text-ink-faint">
                    On <QuestionLinks ids={r.questions} />
                    {r.of.length > r.questions.length && <> (of {r.of.length} questions where this writer has a position)</>}
                  </div>
                </div>
                <span className="relative hidden h-[7px] w-32 shrink-0 rounded-full bg-surface sm:block">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-ink-soft" style={{ width: `${(100 * r.n) / top}%` }} />
                </span>
                <span className="num w-10 shrink-0 text-right font-mono text-[13px]">{r.n}</span>
              </li>
            );
          })}
        </ol>

        <h3 id="never" className="mt-10 scroll-mt-6 font-semibold">Never agreed with</h3>
        <p className="mt-1 text-[15px] text-ink-soft">
          {mine.never.length} writers stated positions that {model.name} never took in any of its answers. Those
          with the most positions:
        </p>
        <ul className="mt-4 grid gap-x-8 gap-y-2 text-[15px] sm:grid-cols-2">
          {mine.never.slice(0, 16).map((r) => {
            const a = authorInfo(r.author);
            return (
              <li key={r.author} className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
                <span>
                  <AuthorName name={r.author}>{a.name}</AuthorName>
                  {life(a) && <span className="num ml-2 font-mono text-[12px] text-ink-faint">{life(a)}</span>}
                </span>
                <span className="shrink-0 text-[13px] text-ink-faint">
                  <QuestionLinks ids={r.of} />
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
