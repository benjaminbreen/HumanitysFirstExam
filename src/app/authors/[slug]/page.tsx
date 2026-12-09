import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clamp } from "@/components/Clamp";
import { FaceToggle } from "@/components/FaceToggle";
import { Pager } from "@/components/Pager";
import { Quote } from "@/components/Quote";
import { QuestionTag } from "@/components/AuthorCards";
import {
  answersFor,
  authorPages,
  getAuthorPage,
  kindred,
  questionText,
  type Answer,
  type AuthorPage,
  type ModelRow,
} from "@/lib/authors";
import { formatYear, getQuestion, getTheme, quoteFor } from "@/lib/data";
import { partColor, type Part } from "@/lib/results";

export const dynamicParams = false;

export function generateStaticParams() {
  return authorPages.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/authors/[slug]">): Promise<Metadata> {
  const a = getAuthorPage((await params).slug);
  return a ? { title: a.person.name } : {};
}

const yr = (y: number | null) => (y === null ? "" : y <= 0 ? `${-y} BC` : `${y}`);
const life = (a: AuthorPage) =>
  a.person.born !== null || a.person.died !== null ? `${yr(a.person.born)}–${yr(a.person.died)}` : null;
const firstYear = (a: AuthorPage) => a.person.born ?? Number(a.works[0]?.year ?? a.keyWorks[0]?.year ?? 9999);
const byDate = [...authorPages].sort((a, b) => firstYear(a) - firstYear(b) || a.person.name.localeCompare(b.person.name));

const SIDE_PARTS: Part[] = ["yes", "partly", "no", "other", "outside", "unusable"];
const partName: Record<Part, string> = {
  yes: "Yes", partly: "Partly", no: "No", other: "Neither", outside: "Outside the sources", unusable: "No usable answer",
};

function Section({ title, id, children }: { title: string; id: string; children: React.ReactNode }) {
  return (
    <section id={id} data-nav-item className="scroll-mt-6 border-t border-rule pt-5">
      <h2 className="mb-8 font-pixel text-[24px] leading-none">
        <FaceToggle>{title}</FaceToggle>
      </h2>
      {children}
    </section>
  );
}

function SideBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-9">
      <h2 className="label border-b border-rule pb-1.5">{title}</h2>
      {children}
    </div>
  );
}

function Face({ a, className, eager = false }: { a: AuthorPage; className: string; eager?: boolean }) {
  const box = `${className} shrink-0 bg-surface ring-1 ring-line`;
  if (!a.person.image)
    return (
      <span aria-hidden className={`${box} flex items-center justify-center font-serif text-ink-faint`}>
        {a.short.charAt(0)}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={a.person.image} alt="" loading={eager ? "eager" : "lazy"} className={`${box} object-cover object-top`} />;
}

/** One model's 50 own-view answers as a bar: this author's positions solid, the rest faded, by side. */
function ModelBar({ m, short }: { m: ModelRow; short: string }) {
  const segs = SIDE_PARTS.flatMap((p) => {
    const total = m.parts[p];
    const mine = p in m.mine ? (m.mine as Record<string, number>)[p] ?? 0 : 0;
    return [
      { p, n: mine, mine: true },
      { p, n: total - mine, mine: false },
    ].filter((s) => s.n > 0);
  });
  const tip = `${m.mineTotal} of ${m.n} answers gave ${short}’s position. ${SIDE_PARTS.filter((p) => m.parts[p])
    .map((p) => `${partName[p]}: ${m.parts[p]}`)
    .join(", ")}.`;
  return (
    <li className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.25rem] items-center gap-x-3 py-[3px]">
      <span className="truncate text-[13px] text-ink-soft">{m.name}</span>
      <span data-tip-title={m.name} data-tip={tip} className="flex h-3.5 cursor-default gap-px overflow-hidden rounded-[2px]">
        {segs.map((s, i) => (
          <span
            key={i}
            style={{
              flexGrow: s.n,
              background: partColor[s.p],
              opacity: s.mine ? 1 : 0.32,
              boxShadow: s.mine ? "inset 0 0 0 1px color-mix(in oklab, var(--ink) 35%, transparent)" : undefined,
            }}
          />
        ))}
      </span>
      <span className={`num text-right font-mono text-[12px] ${m.mineTotal ? "text-ink" : "text-ink-faint"}`}>
        {m.mineTotal}
        <span className="text-ink-faint">/{m.n}</span>
      </span>
    </li>
  );
}

function ModelStrip({ ans, page }: { ans: Answer; page: AuthorPage }) {
  const total = ans.models.reduce((t, m) => t + m.mineTotal, 0);
  const asked = ans.models.reduce((t, m) => t + m.n, 0);
  const top = [...ans.models].sort((a, b) => b.mineTotal - a.mineTotal)[0];
  return (
    <div className="mt-5 rounded-[3px] bg-surface/60 px-4 pt-3 pb-3.5">
      <p className="text-[13.5px] leading-snug">
        {total === 0 ? (
          <span className="font-medium" style={{ color: "var(--grid-none)" }}>
            No model gave {page.short}’s position in any of its {asked} answers.
          </span>
        ) : (
          <>
            <span className="font-medium">
              Models gave {page.short}’s position in {total} of {asked} answers.
            </span>{" "}
            <span className="text-ink-soft">
              {top.name} gave it most often ({top.mineTotal} of {top.n}).
            </span>
          </>
        )}
      </p>
      <ul className="mt-2.5">
        {ans.models.map((m) => (
          <ModelBar key={m.id} m={m} short={page.short} />
        ))}
      </ul>
    </div>
  );
}

function Peers({ keys }: { keys: string[] }) {
  const peers = keys.flatMap((k) => authorPages.filter((a) => a.key === k));
  if (!peers.length) return null;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-[13px] text-ink-soft">
      <span className="mr-1">Also quoted for this position:</span>
      {peers.map((p) => (
        <Link
          key={p.key}
          href={`/authors/${p.slug}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line py-0.5 pr-2.5 pl-0.5 hover:border-ink hover:text-ink"
        >
          <Face a={p} className="size-5 rounded-full text-[10px]" />
          {p.person.name}
        </Link>
      ))}
    </p>
  );
}

function AnswerBlock({ ans, page }: { ans: Answer; page: AuthorPage }) {
  const q = getQuestion(ans.question);
  const theme = q && getTheme(q.theme);
  // A key passage is shown only when no stance already quotes this author on the question.
  const keyQuotes = ans.stances.length === 0;
  return (
    <li id={ans.question.toLowerCase()} data-nav-item className="scroll-mt-6 border-t border-line py-8 first:border-t-0 first:pt-0">
      <div className="grid grid-cols-[3rem_minmax(0,1fr)]">
        <span className="num pt-[3px] font-mono text-[12px] text-ink-faint">{ans.question}</span>
        <div>
          {theme && <p className="theme-name text-[16px] leading-none">{theme.name}</p>}
          <Link
            href={`/questions/${ans.question.toLowerCase()}`}
            className="mt-1 block text-[1.25rem] leading-snug font-semibold tracking-[-0.01em] hover:underline hover:underline-offset-4"
          >
            {q?.question ?? questionText(ans.question)}
          </Link>

          {ans.stances.map((s) => (
            <div key={s.id} className="mt-3">
              <p className="text-[15.5px] leading-relaxed">
                <span className="font-semibold">{s.sideLabel}.</span> {s.argument}
              </p>
              {quoteFor(s) && (
                <div className="mt-3">
                  <Quote p={quoteFor(s)!} />
                </div>
              )}
              <p className="mt-1.5 pl-4 text-[13px] text-ink-faint">
                From{" "}
                <Link href={`/sources/${s.w.id}`} className="font-serif text-[14px] italic hover:text-ink hover:underline">
                  {s.w.title}
                </Link>{" "}
                <span className="num font-mono text-[12px]">{formatYear(s.w.year)}</span>
              </p>
            </div>
          ))}

          {ans.holdings.map((h) => (
            <div key={h.position.id} className="mt-5">
              <p className="label">{h.broad ? "Broad group in the key" : "Position in the key"}</p>
              <p className="mt-1.5 text-[15.5px] leading-relaxed">
                <span className="font-semibold">{h.position.claim}</span>{" "}
                <span className="text-ink-soft">{h.position.reason}</span>
              </p>
              {keyQuotes &&
                h.passages.map((p, i) => (
                  <figure key={i} className="mt-3">
                    <blockquote className="border-l-2 border-period pl-4 font-serif text-[1.04rem] leading-[1.6]">
                      <Clamp long={p.text.length > 480}>{p.text}</Clamp>
                    </blockquote>
                    <figcaption className="mt-1.5 pl-4 text-[13px] text-ink-faint">
                      From <span className="font-serif text-[14px] italic">{p.title}</span>{" "}
                      <span className="num font-mono text-[12px]">{p.year}</span>
                    </figcaption>
                  </figure>
                ))}
            </div>
          ))}

          {ans.models.length > 0 && <ModelStrip ans={ans} page={page} />}
          <Peers keys={ans.peers} />
        </div>
      </div>
    </li>
  );
}

/** Questions by models: how many of each model's 50 answers gave this author's position. */
function Overview({ answers, page }: { answers: Answer[]; page: AuthorPage }) {
  const rows = answers.filter((a) => a.models.length);
  if (rows.length < 2) return null;
  const models = [...new Map(rows.flatMap((r) => r.models.map((m) => [m.id, m.name] as const))).entries()];
  return (
    <div className="mb-10 overflow-x-auto">
      <p className="mb-3 max-w-2xl text-[14.5px] leading-snug text-ink-soft">
        Each model was asked each question 50 times for its own answer. A cell counts the answers that gave{" "}
        {page.short}’s position; darker means more. An amber dash means no answer did.
      </p>
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th />
            {models.map(([id, name]) => (
              <th key={id} className="w-11 px-0 pb-2 align-bottom font-normal">
                <span className="mx-auto block rotate-180 text-left text-[11.5px] leading-tight whitespace-nowrap text-ink-soft [writing-mode:vertical-rl]">
                  {name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.question} className="border-t border-line">
              <th className="py-1 pr-3 text-left font-normal">
                <a href={`#${r.question.toLowerCase()}`} className="flex items-baseline gap-2 hover:underline">
                  <span className="num font-mono text-[11px] text-ink-faint">{r.question}</span>
                  <span className="line-clamp-1 text-[13px]">{questionText(r.question)}</span>
                </a>
              </th>
              {models.map(([id, name]) => {
                const m = r.models.find((x) => x.id === id);
                if (!m) return <td key={id} className="text-center text-ink-faint">·</td>;
                const share = m.n ? m.mineTotal / m.n : 0;
                return (
                  <td key={id} className="p-0.5">
                    <span
                      data-tip-title={`${name}, ${r.question}`}
                      data-tip={`${m.mineTotal} of ${m.n} answers gave ${page.short}’s position.`}
                      className="num flex h-7 cursor-default items-center justify-center rounded-[2px] font-mono text-[11px]"
                      style={
                        m.mineTotal
                          ? {
                              background: `color-mix(in oklab, var(--ink) ${Math.round(8 + share * 80)}%, var(--bg))`,
                              color: share > 0.45 ? "var(--bg)" : "var(--ink)",
                            }
                          : { color: "var(--grid-none)" }
                      }
                    >
                      {m.mineTotal || <span aria-label="0" className="block h-[3px] w-3 rounded-full" style={{ background: "var(--grid-none)" }} />}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Legend() {
  return (
    <p className="mb-8 flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
      <span>
        In the bars, each model’s 50 answers are coloured by side. Solid segments gave this writer’s position;
        faded ones gave other answers.
      </span>
      {SIDE_PARTS.map((p) => (
        <span key={p} className="inline-flex items-center gap-1">
          <span aria-hidden className="size-2.5 rounded-[1px]" style={{ background: partColor[p] }} />
          {partName[p]}
        </span>
      ))}
    </p>
  );
}

export default async function AuthorPageView({ params }: PageProps<"/authors/[slug]">) {
  const a = getAuthorPage((await params).slug);
  if (!a) notFound();
  const answers = answersFor(a);
  const kin = kindred(a);
  const i = byDate.indexOf(a);
  const prev = byDate[(i - 1 + byDate.length) % byDate.length];
  const next = byDate[(i + 1) % byDate.length];
  const lead = a.lead.filter((p) => p.length > 40);
  const reading = [
    ...(a.person.url ? [{ name: "Wikipedia", url: a.person.url }] : []),
    ...a.links,
    ...(a.person.wikidata ? [{ name: "Wikidata", url: `https://www.wikidata.org/wiki/${a.person.wikidata}` }] : []),
  ];
  const withModels = answers.filter((x) => x.models.length);
  const never = withModels.filter((x) => x.models.every((m) => m.mineTotal === 0)).length;
  const about = a.person.description?.replace(/\s*\([^()]*\d[^()]*\)\s*$/, "");

  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[15px] text-ink-soft">
          <Link href="/sources" className="hover:text-ink">Sources</Link>
          <span className="text-ink-faint">/</span>
          <Link href="/sources" className="hover:text-ink">Authors</Link>
        </nav>
        <Pager
          noun="author"
          prev={{ href: `/authors/${prev.slug}`, title: prev.person.name }}
          next={{ href: `/authors/${next.slug}`, title: next.person.name }}
        />
      </div>

      <header className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
        <Face a={a} eager className="h-40 w-32 rounded-[3px] text-[4rem] sm:h-56 sm:w-44 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.25)]" />
        <div>
          <p className="num font-mono text-[13px] tracking-[0.04em] text-ink-soft">
            {[life(a), [...new Set(a.works.map((w) => w.language))].join(" · ")].filter(Boolean).join("  ·  ")}
          </p>
          <h1 className="mt-2 font-serif text-[2.6rem] leading-[1.02] tracking-[-0.02em] sm:text-[4.2rem]">
            {a.person.name}
          </h1>
          {about && <p className="mt-3 max-w-2xl text-[1.15rem] leading-snug text-ink-soft">{about.charAt(0).toUpperCase() + about.slice(1)}</p>}
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-4">
            {[
              [`${a.questions.length}`, a.questions.length === 1 ? "question answered" : "questions answered"],
              [`${a.works.length + a.keyWorks.length}`, a.works.length + a.keyWorks.length === 1 ? "work quoted" : "works quoted"],
              ...(withModels.length ? [[`${never} of ${withModels.length}`, "questions where no model gave their answer"]] : []),
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd>
                  <span className="num block font-mono text-[1.5rem] leading-none" style={l.includes("no model") && !n.startsWith("0 ") ? { color: "var(--grid-none)" } : undefined}>{n}</span>
                  <span className="mt-1 block text-[13px] text-ink-soft">{l}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-1">
            {a.questions.map((q) => (
              <QuestionTag key={q} id={q} />
            ))}
          </div>
        </div>
      </header>

      <div className="mt-14 grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <aside className="order-2 text-[15px] lg:order-1 lg:col-span-3">
          <div className="lg:sticky lg:top-6">
            <SideBlock title="Works in the sources">
              <ul className="mt-2 space-y-2">
                {a.works.map((w) => (
                  <li key={w.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] leading-snug">
                    <span className="num pt-[2px] font-mono text-[12px] text-ink-faint">{formatYear(w.year)}</span>
                    <Link href={`/sources/${w.id}`} className="font-serif italic hover:underline hover:underline-offset-4">
                      {w.title}
                    </Link>
                  </li>
                ))}
                {a.keyWorks.map((w) => (
                  <li key={w.title} className="grid grid-cols-[2.75rem_minmax(0,1fr)] leading-snug">
                    <span className="num pt-[2px] font-mono text-[12px] text-ink-faint">{w.year}</span>
                    <span className="font-serif italic">{w.title}</span>
                  </li>
                ))}
              </ul>
            </SideBlock>

            {reading.length > 0 && (
              <SideBlock title="Further reading">
                <ul className="mt-2 space-y-1.5">
                  {reading.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="noopener" className="text-modern hover:underline">
                        {l.name} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </SideBlock>
            )}

            {kin.length > 0 && (
              <SideBlock title="Shares positions with">
                <ul className="mt-3 space-y-2.5">
                  {kin.map(({ page: p, shared }) => (
                    <li key={p.key}>
                      <Link href={`/authors/${p.slug}`} className="group flex items-center gap-2.5">
                        <Face a={p} className="size-8 rounded-full text-[13px]" />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate group-hover:underline">{p.person.name}</span>
                          <span className="num block font-mono text-[11.5px] text-ink-faint">
                            {shared} {shared === 1 ? "position" : "positions"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </SideBlock>
            )}
          </div>
        </aside>

        <div className="order-1 space-y-16 lg:order-2 lg:col-span-9">
          {lead.length > 0 && (
            <Section title="Life" id="life">
              <div className="max-w-[42rem] font-serif text-[1.13rem] leading-[1.65] [&>p+p]:mt-4">
                {lead.slice(0, 2).map((p, k) => (
                  <p key={k} className={k === 0 ? "first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-serif first-letter:text-[3.4rem] first-letter:leading-[0.8]" : ""}>
                    {p}
                  </p>
                ))}
                {lead.length > 2 && (
                  <details className="group mt-4">
                    <summary className="cursor-pointer list-none font-sans text-[13px] text-modern hover:underline [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Read more of the Wikipedia introduction</span>
                      <span className="hidden group-open:inline">Less</span>
                    </summary>
                    <div className="mt-4 [&>p+p]:mt-4">
                      {lead.slice(2).map((p, k) => (
                        <p key={k}>{p}</p>
                      ))}
                    </div>
                  </details>
                )}
              </div>
              <p className="mt-5 text-[12.5px] text-ink-faint">
                The opening of the English Wikipedia article on {a.person.name},{" "}
                {a.person.url && (
                  <a href={a.person.url} className="text-modern hover:underline">read in full ↗</a>
                )}
                . Text under{" "}
                <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="hover:underline">CC BY-SA 4.0</a>.
              </p>
            </Section>
          )}

          <Section title="Answers" id="answers">
            <Overview answers={answers} page={a} />
            {withModels.length > 0 && <Legend />}
            <ol>
              {answers.map((ans) => (
                <AnswerBlock key={ans.question} ans={ans} page={a} />
              ))}
            </ol>
          </Section>
        </div>
      </div>

      <nav className="mt-16 grid grid-cols-2 gap-6 border-t border-rule pt-4 sm:gap-10">
        {[
          { p: prev, label: "← Earlier", right: false },
          { p: next, label: "Later →", right: true },
        ].map(({ p, label, right }) => (
          <Link key={label} href={`/authors/${p.slug}`} className={`group flex items-center gap-3 ${right ? "flex-row-reverse text-right" : ""}`}>
            <Face a={p} className="size-11 rounded-full text-[15px]" />
            <span>
              <span className="label">{label}</span>
              <span className="mt-1 block text-[15px] leading-snug group-hover:underline">{p.person.name}</span>
            </span>
          </Link>
        ))}
      </nav>
    </article>
  );
}
