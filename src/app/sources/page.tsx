import type { Metadata } from "next";
import Link from "next/link";
import { countBy, Facets, type Facet } from "@/components/Facets";
import { WorkSearch } from "@/components/WorkSearch";
import { AuthorName } from "@/components/Names";
import { PageTitle } from "@/components/PageTitle";
import { SourceViewControls, ThemeCards } from "@/components/ThemeIndex";
import { AuthorCards, AuthorList, Avatar } from "@/components/AuthorCards";
import { Chevron, summaryClass, TextFlag } from "@/components/Row";
import {
  authorOfWork,
  authors,
  authorSorts,
  centuryOf,
  isAuthorSort,
  formatYear,
  getQuestion,
  isThemeSort,
  isWorkSort,
  kindLabel,
  stancesForWork,
  textLabel,
  themeSorts,
  themes,
  translationLabel,
  workSorts,
  works,
  type Work,
  type WorkSort,
} from "@/lib/data";

export const metadata: Metadata = { title: "Sources" };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
// Lower case without accents, so "cesaire" finds Césaire.
const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const filters = {
  lang: (w: Work) => w.language,
  form: (w: Work) => kindLabel(w.kind),
  text: (w: Work) => textLabel[w.text],
  century: (w: Work) => centuryOf(w),
} as const;
type FilterKey = keyof typeof filters;

// Works that answer the most questions come first.
const DEFAULT_SORT: WorkSort = "questions";

const cols =
  "grid grid-cols-[5rem_1fr_1rem] items-center gap-x-4 sm:grid-cols-[5rem_10rem_1fr_2.5rem_1rem] lg:grid-cols-[5rem_11rem_1fr_6.5rem_6rem_2.5rem_5.5rem_1rem]";

export default async function SourcesPage({
  searchParams,
}: PageProps<"/sources">) {
  const p = await searchParams;
  const active = Object.fromEntries(
    (Object.keys(filters) as FilterKey[]).map((k) => [k, str(p[k])]),
  ) as Record<FilterKey, string | undefined>;
  // Authors, as a list sorted by the number of questions answered, is the default view.
  // Links that set a filter (language, form, date, text) open the works list.
  const filtered = (Object.keys(filters) as FilterKey[]).some((k) => active[k]);
  const view = str(p.view) === "themes" ? "themes" : str(p.view) === "works" || filtered ? "works" : "authors";
  const themeSort = view === "themes" && isThemeSort(str(p.sort)) ? (str(p.sort) as keyof typeof themeSorts) : "order";
  const authorSort = view === "authors" && isAuthorSort(str(p.sort)) ? (str(p.sort) as keyof typeof authorSorts) : "questions";
  const layout = str(p.layout) === "cards" ? "cards" : "list";
  const sort: WorkSort = isWorkSort(str(p.sort))
    ? (str(p.sort) as WorkSort)
    : DEFAULT_SORT;

  // Each facet counts the works that pass every other active filter.
  const passes = (w: Work, except?: FilterKey) =>
    (Object.keys(filters) as FilterKey[]).every(
      (k) => k === except || !active[k] || filters[k](w) === active[k],
    );
  const q = fold(str(p.q) ?? "");
  const matches = (w: Work) =>
    !q || [w.title, w.originalTitle, w.author, w.authorShort].some((t) => t && fold(t).includes(q));
  const shown = works.filter((w) => passes(w) && matches(w)).sort(workSorts[sort]);
  const shownAuthors = authors.filter((a) => !q || fold(a.name).includes(q) || a.works.some(matches));

  const centuries = [...new Set(works.map(centuryOf))].sort((a, b) =>
    a === "Before 1600" ? -1 : b === "Before 1600" ? 1 : a.localeCompare(b),
  );
  const facets: Facet[] = [
    {
      key: "lang",
      label: "Language",
      options: countBy(
        works.filter((w) => passes(w, "lang")),
        filters.lang,
      ),
    },
    {
      key: "form",
      label: "Form",
      options: countBy(
        works.filter((w) => passes(w, "form")),
        filters.form,
      ),
    },
    {
      key: "century",
      label: "Date",
      options: countBy(
        works.filter((w) => passes(w, "century")),
        filters.century,
        centuries,
      ),
    },
    {
      key: "text",
      label: "Text",
      options: countBy(
        works.filter((w) => passes(w, "text")),
        filters.text,
        Object.values(textLabel),
      ),
    },
  ];
  const params = { view: "works", ...active, q: str(p.q), sort: sort === DEFAULT_SORT ? undefined : sort };

  const sortHref = (key: WorkSort) => {
    const s = new URLSearchParams({ view: "works" });
    for (const [k, v] of Object.entries(active)) if (v) s.set(k, v);
    if (str(p.q)) s.set("q", str(p.q)!);
    if (key !== DEFAULT_SORT) s.set("sort", key);
    return `/sources?${s}`;
  };
  return (
    <>
      <PageTitle title="Sources" tight>
        <p>
          {works.length} works published between 1600 and 1950, or read in that period, that answer
          one of the {new Set(works.flatMap((w) => w.questions)).size} questions, by {authors.length}{" "}
          authors. They include treatises, sermons, textbooks, pamphlets and magazine pieces. Open
          an author to read their answers, a short life, and where the models fall on the same
          questions.
        </p>
      </PageTitle>

      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <SourceViewControls view={view} sort={view === "authors" ? authorSort : themeSort} layout={layout} />
        {view !== "themes" && <WorkSearch />}
      </div>
      {view === "themes" ? (
        <ThemeCards themes={[...themes].sort(themeSorts[themeSort].compare)} />
      ) : view === "authors" ? (
        layout === "list" ? (
          <AuthorList authors={shownAuthors.sort(authorSorts[authorSort].compare)} />
        ) : (
          <AuthorCards authors={shownAuthors.sort(authorSorts[authorSort].compare)} />
        )
      ) : (
        <WorksList facets={facets} params={params} shown={shown} sort={sort} sortHref={sortHref} />
      )}
    </>
  );
}

function WorksList({ facets, params, shown, sort, sortHref }: {
  facets: Facet[]; params: Record<string, string | undefined>; shown: Work[]; sort: WorkSort; sortHref: (key: WorkSort) => string;
}) {
  return (
    <>
      <FilterPanel facets={facets} params={params} />

      {shown.length < works.length && (
        <p className="mb-2 text-[13.5px] text-ink-soft">
          {shown.length} of {works.length} works
        </p>
      )}
      <div className={`${cols} border-b border-rule pb-2.5`}>
        <SortHead href={sortHref("year")} active={sort === "year"}>
          Year
        </SortHead>
        <SortHead
          href={sortHref("author")}
          active={sort === "author"}
          className="hidden sm:block"
        >
          Author
        </SortHead>
        <SortHead href={sortHref("title")} active={sort === "title"}>
          Title
        </SortHead>
        <SortHead
          href={sortHref("language")}
          active={sort === "language"}
          className="hidden lg:block"
        >
          Language
        </SortHead>
        <span className="label hidden lg:block">Form</span>
        <SortHead
          href={sortHref("questions")}
          active={sort === "questions"}
          className="hidden text-right sm:block"
        >
          Qs
        </SortHead>
        <span className="label hidden lg:block">Text</span>
        <span />
      </div>
      <ol>
        {shown.map((w) => (
          <SourceRow key={w.id} w={w} />
        ))}
      </ol>
    </>
  );
}

// The filters stay folded away until asked for. Active filters show on the
// closed line, and the panel opens by itself when any is set.
function FilterPanel({ facets, params }: { facets: Facet[]; params: Record<string, string | undefined> }) {
  const on = facets.filter((f) => params[f.key]);
  return (
    <details className="group mb-5" open={on.length > 0}>
      <summary className="flex cursor-pointer list-none items-baseline gap-3 text-[13.5px] [&::-webkit-details-marker]:hidden">
        <span className="label text-ink">
          Filter <span aria-hidden className="inline-block transition-transform group-open:rotate-45">+</span>
        </span>
        <span className="text-ink-soft group-open:hidden">
          {on.length
            ? on.map((f) => params[f.key]).join(" · ")
            : facets.map((f) => f.label).join(", ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}
        </span>
      </summary>
      <div className="pt-3">
        <Facets facets={facets} params={params} base="/sources" clear="/sources?view=works" />
      </div>
    </details>
  );
}

function SortHead({
  href,
  active,
  children,
  className = "",
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`label whitespace-nowrap ${active ? "text-ink" : "hover:text-ink"} ${className}`}
    >
      {children}
      {active && <span aria-hidden> ↓</span>}
    </Link>
  );
}

function SourceRow({ w }: { w: Work }) {
  return (
    <li className="border-b border-line">
      <details className="group">
        <summary className={`${cols} ${summaryClass}`}>
          <span className="num font-mono text-[12px] whitespace-nowrap text-ink-soft">
            {formatYear(w.year)}
          </span>
          <span className="hidden min-w-0 items-center gap-2.5 text-[15px] sm:flex">
            <Avatar a={authorOfWork(w)} />
            <span className="truncate">{w.authorShort}</span>
          </span>
          <span className="text-[15px] leading-snug">
            <span className="mr-2 sm:hidden">{w.authorShort},</span>
            <span className="font-serif text-[1.08rem] italic">{w.title}</span>
          </span>
          <span className="hidden text-[14px] text-ink-soft lg:block">
            {w.language}
          </span>
          <span className="hidden text-[14px] text-ink-soft lg:block">
            {kindLabel(w.kind)}
          </span>
          <span className="num hidden text-right font-mono text-[13px] sm:block">
            {w.questions.length}
          </span>
          <span className="hidden lg:block">
            <TextFlag w={w} />
          </span>
          <Chevron />
        </summary>
        <div className="grid gap-x-10 gap-y-4 pt-1 pb-6 sm:ml-[calc(5rem+1rem)] lg:grid-cols-[1fr_2fr]">
          <div className="space-y-1 text-[14px] text-ink-soft">
            <p className="text-ink"><AuthorName name={w.author} /></p>
            {w.originalTitle && w.originalTitle !== w.title && (
              <p className="font-serif text-[15px] italic">{w.originalTitle}</p>
            )}
            <p>
              {w.language} · {kindLabel(w.kind)}
            </p>
            <p>
              <TextFlag w={w} /> · {translationLabel[w.translation.kind]}
            </p>
            <Link
              href={`/sources/${w.id}`}
              className="inline-block pt-2 text-modern hover:underline hover:underline-offset-4"
            >
              Open source →
            </Link>
          </div>
          <ul>
            {stancesForWork(w.id).map((s) => {
              const q = getQuestion(s.question);
              return (
                <li
                  key={s.id}
                  className="border-t border-line py-2 first:border-t-0 first:pt-0"
                >
                  <Link
                    href={`/questions/${s.question.toLowerCase()}`}
                    className="text-[14.5px] leading-snug font-medium hover:underline hover:underline-offset-4"
                  >
                    <span className="num mr-2 font-mono text-[11.5px] font-normal text-ink-faint">
                      {s.question}
                    </span>
                    {q?.question}
                  </Link>
                  {(
                    <p className="mt-0.5 text-[14px] leading-snug text-ink-soft">
                      <span className="font-semibold text-ink">{s.sideLabel}.</span> {s.argument}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </details>
    </li>
  );
}
