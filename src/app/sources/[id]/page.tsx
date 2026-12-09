import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaceToggle } from "@/components/FaceToggle";
import { Pager } from "@/components/Pager";
import { PassageView } from "@/components/PassageView";
import { Quote } from "@/components/Quote";
import { authorHref } from "@/lib/authors";
import { ReviewCheck } from "@/components/Row";
import {
  authorOfWork,
  centuryOf,
  formatYear,
  getQuestion,
  getTheme,
  getWork,
  host,
  kindLabel,
  passagesForWork,
  quoteFor,
  stancesForWork,
  translationLabel,
  workSorts,
  works,
} from "@/lib/data";

export const dynamicParams = false;

export function generateStaticParams() {
  return works.map((w) => ({ id: w.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/sources/[id]">): Promise<Metadata> {
  const w = getWork((await params).id);
  return w ? { title: `${w.authorShort}, ${w.title}` } : {};
}

function Section({
  title,
  first = false,
  children,
}: {
  title: string;
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      data-nav-item
      className={`border-t border-rule pt-5 ${first ? "" : "mt-16"}`}
    >
      <h2 className="mb-8 font-pixel text-[24px] leading-none">
        <FaceToggle>{title}</FaceToggle>
      </h2>
      {children}
    </section>
  );
}

const byYear = [...works].sort(workSorts.year);

// A link out to an online copy, with the edition beneath when known.
function OutLink({ href, note }: { href: string; note?: string }) {
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="text-modern hover:underline"
      >
        {host(href)} ↗
      </a>
      {note && (
        <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-soft">
          {note}
        </span>
      )}
    </>
  );
}

// One block of the sidebar: a ledger label under a black rule.
function SideBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-rule pt-2.5 pb-7">
      <h2 className="label text-ink">{title}</h2>
      {children}
    </section>
  );
}

const yr = (y: number | null) =>
  y === null ? "" : y <= 0 ? `${-y} BC` : `${y}`;

// A round portrait in colour; the author's initial when Commons has none.
function Portrait({
  src,
  initial,
  className,
}: {
  src: string | null;
  initial: string;
  className: string;
}) {
  const box = `${className} shrink-0 rounded-full bg-surface ring-1 ring-line`;
  if (!src)
    return (
      <span
        aria-hidden
        className={`${box} flex items-center justify-center font-serif text-ink-faint`}
      >
        {initial}
      </span>
    );
  return (
    // Commons thumbnails are already small.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`${box} object-cover object-top`} />
  );
}

export default async function SourcePage({
  params,
}: PageProps<"/sources/[id]">) {
  const w = getWork((await params).id);
  if (!w) notFound();
  const stances = stancesForWork(w.id);
  const passages = passagesForWork(w.id);
  const i = byYear.findIndex((x) => x.id === w.id);
  const prev = byYear[(i - 1 + byYear.length) % byYear.length];
  const next = byYear[(i + 1) % byYear.length];
  const english = w.translation.kind === "english";
  const person = authorOfWork(w);
  const otherWorks = person?.works.filter((x) => x.id !== w.id) ?? [];
  // Wikipedia descriptions often end with the life dates, shown separately here.
  const about = person?.description?.replace(
    /\s*\([^)]*\d{3,4}[^)]*\)\s*$/,
    "",
  );
  const life =
    person && (person.born !== null || person.died !== null)
      ? `${yr(person.born)}–${yr(person.died)}`
      : null;
  const form = kindLabel(w.kind);
  // Each tag opens the works list filtered to that value.
  const tags: [string, string][] = [
    [w.language, `/sources?lang=${encodeURIComponent(w.language)}`],
    [form, `/sources?form=${encodeURIComponent(form)}`],
    [
      w.earlier ? "Earlier work, influential in the period" : centuryOf(w),
      `/sources?century=${encodeURIComponent(centuryOf(w))}`,
    ],
  ];

  const record: [string, React.ReactNode][] = [
    [
      "Published",
      <span key="y" className="num">
        {formatYear(w.year)}
      </span>,
    ],
    [
      english ? "Text" : `${w.language} text`,
      w.textUrl ? (
        <OutLink key="t" href={w.textUrl} />
      ) : (
        <span key="t" className="text-ink-soft">
          {w.text === "copyright"
            ? "In copyright; no free copy online"
            : "No online copy found yet"}
        </span>
      ),
    ],
    [
      "Original title",
      w.originalTitle && w.originalTitle !== w.title ? (
        <span className="font-serif italic">{w.originalTitle}</span>
      ) : null,
    ],
    ["Also listed as", w.otherTitles.length ? w.otherTitles.join("; ") : null],
    [
      "English",
      english ? null : w.translation.url ? (
        <OutLink
          key="e"
          href={w.translation.url}
          note={w.translation.note
            ?.replace(/\s*\(?Gutenberg #\d+\)?\s*/, " ")
            .trim()
            .replace(/^\((.*)\)$/, "$1")}
        />
      ) : (
        <span key="e">
          {w.translation.kind === "none" && w.translation.note ? (
            w.translation.note
          ) : (
            <>
              {translationLabel[w.translation.kind]}
              {w.translation.note && (
                <span className="text-ink-soft"> · {w.translation.note}</span>
              )}
            </>
          )}
        </span>
      ),
    ],
    [
      "Wikidata",
      w.wikidata ? (
        <a
          href={`https://www.wikidata.org/wiki/${w.wikidata}`}
          className="font-mono text-[13px] text-modern hover:underline"
        >
          {w.wikidata}
        </a>
      ) : null,
    ],
  ];

  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[15px] text-ink-soft"
        >
          <Link href="/sources" className="hover:text-ink">
            Sources
          </Link>
          <span className="text-ink-faint">/</span>
          <span>{w.authorShort}</span>
        </nav>
        <Pager
          noun="work"
          prev={{
            href: `/sources/${prev.id}`,
            title: `${prev.authorShort}, ${prev.title}`,
          }}
          next={{
            href: `/sources/${next.id}`,
            title: `${next.authorShort}, ${next.title}`,
          }}
        />
      </div>

      <header className="mt-3 sm:mt-5">
        <p className="text-[1.2rem] text-ink-soft">
          <span>
            {person && authorHref(person) ? (
              <Link
                href={authorHref(person)!}
                className="hover:text-ink hover:underline hover:underline-offset-4"
              >
                {w.author}
              </Link>
            ) : (
              w.author
            )}{" "}
            <span className="num font-mono text-[15px] text-ink-faint">
              · {formatYear(w.year)}
            </span>
          </span>
        </p>
        <h1 className="mt-2 max-w-4xl font-serif text-[2rem] leading-[1.05] tracking-[-0.02em] italic sm:text-[3.6rem]">
          {w.title}
        </h1>
        <ul className="mt-5 flex flex-wrap gap-2">
          {tags.map(([label, href]) => (
            <li key={label}>
              <Link
                href={href}
                className="block border border-line px-2 py-1 font-mono text-[11px] leading-none tracking-[0.08em] text-ink-soft uppercase hover:border-ink hover:text-ink"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <aside className="text-[15px] lg:col-span-3">
          {person && (
            <SideBlock title="Author">
              <div className="mt-3 flex items-start gap-3">
                <Portrait
                  src={person.image}
                  initial={person.short.charAt(0)}
                  className="size-14 text-[1.3rem]"
                />
                <div className="min-w-0">
                  <Link href={authorHref(person) ?? "#"} className="leading-snug font-medium hover:underline hover:underline-offset-4">{person.name}</Link>
                  {life && (
                    <p className="num mt-0.5 font-mono text-[12.5px] text-ink-soft">
                      {life}
                    </p>
                  )}
                </div>
              </div>
              {about && (
                <p className="mt-3 text-[14px] leading-snug text-ink-soft">
                  {about.charAt(0).toUpperCase() + about.slice(1)}.
                </p>
              )}
              {(person.url || person.wikidata) && (
                <p className="mt-2 flex gap-4 text-[14px]">
                  {person.url && (
                    <a
                      href={person.url}
                      className="text-modern hover:underline"
                    >
                      Wikipedia ↗
                    </a>
                  )}
                  {person.wikidata && (
                    <a
                      href={`https://www.wikidata.org/wiki/${person.wikidata}`}
                      className="text-modern hover:underline"
                    >
                      Wikidata ↗
                    </a>
                  )}
                </p>
              )}
            </SideBlock>
          )}

          <SideBlock title="The work">
            <dl className="mt-1">
              {record
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div
                    key={k}
                    className="border-t border-line py-2 first:border-t-0"
                  >
                    <dt className="text-[13px] text-ink-faint">{k}</dt>
                    <dd className="mt-0.5 leading-snug break-words">{v}</dd>
                  </div>
                ))}
            </dl>
          </SideBlock>

          {otherWorks.length > 0 && (
            <SideBlock title={`Also by ${w.authorShort}`}>
              <ul className="mt-2 space-y-2">
                {otherWorks.map((x) => (
                  <li
                    key={x.id}
                    className="grid grid-cols-[2.75rem_minmax(0,1fr)] leading-snug"
                  >
                    <span className="num pt-[2px] font-mono text-[12px] text-ink-faint">
                      {formatYear(x.year)}
                    </span>
                    <Link
                      href={`/sources/${x.id}`}
                      className="font-serif italic hover:underline hover:underline-offset-4"
                    >
                      {x.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </SideBlock>
          )}

          {/* Only the list of answers stays in view, so a tall sidebar never traps the page. */}
          <div className="lg:sticky lg:top-6">
            <SideBlock title="In this work">
              <ul className="mt-2">
                {stances.map((s) => {
                  const q = getQuestion(s.question);
                  const theme = q && getTheme(q.theme);
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.question.toLowerCase()}`}
                        className="grid grid-cols-[2.75rem_auto_minmax(0,1fr)] items-baseline gap-x-3 border-t border-line py-1.5 first:border-t-0 hover:bg-surface"
                      >
                        <span className="num font-mono text-[12px] text-ink-faint">
                          {s.question}
                        </span>
                        <span className="text-[14px] leading-snug">
                          {theme?.name.charAt(0)}
                          {theme?.name.slice(1).toLowerCase()}
                        </span>
                        <span className="text-right text-[13px] leading-snug text-ink-soft">
                          {s.sideLabel}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </SideBlock>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <Section title="Answers" first>
            <ul>
              {stances.map((s) => {
                const q = getQuestion(s.question);
                const theme = q && getTheme(q.theme);
                return (
                  <li
                    key={s.id}
                    id={s.question.toLowerCase()}
                    data-nav-item
                    className="grid scroll-mt-6 grid-cols-[3rem_minmax(0,1fr)] border-t border-line py-6 first:border-t-0 first:pt-0"
                  >
                    <span className="num pt-[3px] font-mono text-[12px] text-ink-faint">
                      {s.question}
                    </span>
                    <div>
                      {theme && (
                        <p className="theme-name text-[16px] leading-none">
                          {theme.name}
                        </p>
                      )}
                      <Link
                        href={`/questions/${s.question.toLowerCase()}`}
                        className="mt-1 block text-[1.2rem] leading-snug font-semibold tracking-[-0.01em] hover:underline hover:underline-offset-4"
                      >
                        {q?.question}
                      </Link>
                      {
                        <>
                          <p className="mt-2 text-[15.5px] leading-relaxed">
                            <span className="font-semibold">
                              {s.sideLabel}.
                            </span>{" "}
                            {s.sideGloss && (
                              <span className="text-ink-soft italic">
                                {s.sideGloss.charAt(0).toUpperCase() + s.sideGloss.slice(1)}.{" "}
                              </span>
                            )}
                            {s.argument}
                          </p>
                          <ReviewCheck check={s.reviewCheck} />
                          {quoteFor(s) && (
                            <div className="mt-3">
                              <Quote p={quoteFor(s)!} />
                            </div>
                          )}
                          {s.where && (
                            <p className="mt-2 text-[13px] leading-snug text-ink-faint">
                              {s.where}
                            </p>
                          )}
                        </>
                      }
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>

          {passages.length > 0 && (
            <Section title="Passages">
              {passages.map((p) => (
                <PassageView key={p.id} p={p} />
              ))}
            </Section>
          )}
        </div>
      </div>

      <nav className="mt-12 grid grid-cols-2 gap-6 border-t sm:mt-20 sm:gap-10 border-rule pt-4">
        <Link href={`/sources/${prev.id}`} className="group">
          <span className="label">← Earlier</span>
          <span className="mt-3 block text-[15px] leading-snug">
            <span className="num mr-2 font-mono text-[12px] text-ink-faint">
              {formatYear(prev.year)}
            </span>
            {prev.authorShort},{" "}
            <span className="font-serif italic group-hover:underline group-hover:underline-offset-4">
              {prev.title}
            </span>
          </span>
        </Link>
        <Link href={`/sources/${next.id}`} className="group text-right">
          <span className="label">Later →</span>
          <span className="mt-3 block text-[15px] leading-snug">
            <span className="num mr-2 font-mono text-[12px] text-ink-faint">
              {formatYear(next.year)}
            </span>
            {next.authorShort},{" "}
            <span className="font-serif italic group-hover:underline group-hover:underline-offset-4">
              {next.title}
            </span>
          </span>
        </Link>
      </nav>
    </article>
  );
}
