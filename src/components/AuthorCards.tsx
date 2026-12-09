import Link from "next/link";
import { authorHref } from "@/lib/authors";
import { centuryOf, getQuestion, type Author } from "@/lib/data";

// Each card's colour is the century of the author's first work, named in its footer.
const eraColour: Record<string, string> = {
  "Before 1600": "var(--era-early)",
  "17th c.": "var(--era-17)",
  "18th c.": "var(--era-18)",
  "19th c.": "var(--era-19)",
  "20th c.": "var(--era-20)",
};

function Portrait({ a }: { a: Author }) {
  const box = "size-12 shrink-0 rounded-full ring-1 ring-line";
  if (!a.image)
    return (
      <span
        aria-hidden
        className={`${box} flex items-center justify-center bg-surface font-serif text-[1.1rem] text-ink-faint`}
      >
        {a.short.charAt(0)}
      </span>
    );
  return (
    // Commons thumbnails are already small; next/image would need a remote-image config for no gain.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={a.image}
      alt=""
      loading="lazy"
      className={`${box} bg-surface object-cover object-top`}
    />
  );
}

const yr = (y: number | null) =>
  y === null ? "—" : y <= 0 ? `${-y} BC` : `${y}`;
const lifespan = (a: Author) =>
  a.born !== null || a.died !== null
    ? `(${yr(a.born)}–${a.died === null ? "" : yr(a.died)})`
    : null;

/** A small round portrait for list rows; the author's initial when there is none. */
export function Avatar({ a, size = "size-6" }: { a: Author | undefined; size?: string }) {
  const box = `${size} shrink-0 rounded-full bg-surface ring-1 ring-line`;
  if (!a?.image)
    return (
      <span
        aria-hidden
        className={`${box} flex items-center justify-center font-serif text-[13px] text-ink-faint`}
      >
        {a?.short.charAt(0)}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={a.image}
      alt=""
      loading="lazy"
      className={`${box} object-cover object-top`}
    />
  );
}

function AuthorNote({ n, list = false }: { n: number; list?: boolean }) {
  return (
    <p className="num label mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{n} authors · portraits and descriptions from Wikipedia and Wikimedia Commons ·</span>
      <span>{list ? "the dot marks" : "colour marks"} the century of the first work:</span>
      {Object.entries(eraColour).map(([era, c]) => (
        <span key={era} className="inline-flex items-center gap-1 normal-case">
          <span aria-hidden className="size-2 rounded-full" style={{ background: c }} />
          {era}
        </span>
      ))}
    </p>
  );
}

const lifeOf = (a: Author) =>
  a.born !== null || a.died !== null ? `${yr(a.born)}–${a.died === null ? "" : yr(a.died)}` : "";

const eraOf = (a: Author) => {
  const era = centuryOf(a.works[0]);
  return { era, colour: eraColour[era] ?? "var(--ink-faint)" };
};

const listCols =
  "grid grid-cols-[2.25rem_minmax(0,1fr)_2rem] items-center gap-x-4 md:grid-cols-[2.25rem_16rem_minmax(0,1fr)_2rem] xl:grid-cols-[2.25rem_18rem_minmax(0,1fr)_17rem_2rem]";

/** One row per author: name and life, the works in the canon, and the questions they answer. */
export function AuthorList({ authors }: { authors: Author[] }) {
  return (
    <>
      <AuthorNote n={authors.length} list />
      <div className="xl:relative xl:left-1/2 xl:w-[min(100vw-4rem,80rem)] xl:-translate-x-1/2">
        <div className={`${listCols} border-b border-rule pb-2`}>
          <span />
          <span className="label">Author</span>
          <span className="label hidden md:block">Works in the sources</span>
          <span className="label hidden xl:block">Questions answered</span>
          <span className="label text-right">Qs</span>
        </div>
        <ol>
          {authors.map((a) => {
            const { colour } = eraOf(a);
            const href = authorHref(a);
            const about = a.description?.replace(/\s*\([^()]*\d[^()]*\)\s*$/, "");
            return (
              <li
                key={a.id}
                className={`${listCols} group relative border-b border-line py-2.5 transition-colors hover:bg-surface`}
              >
                <span className="relative">
                  <Avatar a={a} size="size-9" />
                  <span
                    aria-hidden
                    className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-bg"
                    style={{ background: colour }}
                  />
                </span>
                <span className="min-w-0">
                  {href ? (
                    <Link
                      href={href}
                      className="block truncate text-[15px] font-medium after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-2"
                      title={a.name}
                    >
                      {a.name}
                    </Link>
                  ) : (
                    <span className="block truncate text-[15px] font-medium">{a.name}</span>
                  )}
                  <span className="mt-0.5 flex min-w-0 items-baseline gap-2 text-[12.5px] text-ink-soft">
                    <span className="num shrink-0 font-mono text-[11.5px] text-ink-faint">{lifeOf(a)}</span>
                    {about && <span className="truncate" title={about}>{about}</span>}
                  </span>
                </span>
                <span className="relative hidden min-w-0 font-serif text-[14.5px] leading-snug md:line-clamp-2">
                  {a.works.map((w, i) => (
                    <span key={w.id}>
                      {i > 0 && <span className="text-ink-faint">; </span>}
                      <Link
                        href={`/sources/${w.id}`}
                        className="relative z-10 italic hover:underline hover:underline-offset-2"
                        title={`${w.title} (${yr(w.year)})`}
                      >
                        {w.title}
                      </Link>
                      <span className="num ml-1 font-mono text-[10.5px] text-ink-faint">{yr(w.year)}</span>
                    </span>
                  ))}
                </span>
                <span className="relative z-10 hidden flex-wrap gap-1 xl:flex">
                  {a.questions.map((q) => (
                    <QuestionTag key={q} id={q} />
                  ))}
                </span>
                <span
                  className="num text-right font-mono text-[13px]"
                  title={`Answers ${a.questions.length} of the 40 questions`}
                >
                  {a.questions.length}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

/** A question number that links to the question and shows it on hover. */
export function QuestionTag({ id }: { id: string }) {
  const q = getQuestion(id);
  return (
    <Link
      href={`/questions/${id.toLowerCase()}`}
      data-tip={q?.question}
      className="num rounded-[2px] border border-line px-1 py-px font-mono text-[10.5px] leading-tight text-ink-soft hover:border-ink hover:text-ink"
    >
      {id}
    </Link>
  );
}

export function AuthorCards({ authors }: { authors: Author[] }) {
  return (
    <>
      <AuthorNote n={authors.length} />
      {/* Wider than the text column on large screens, so five cards fit across. */}
      <div className="relative left-1/2 w-[min(100vw-2rem,88rem)] -translate-x-1/2">
        <ol className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {authors.map((a) => {
            const { era, colour } = eraOf(a);
            return (
              <li
                key={a.id}
                className="flex flex-col rounded-md border border-line bg-bg px-5 pt-5 pb-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-shadow hover:shadow-[0_4px_14px_rgb(0_0_0/0.08)]"
                style={{
                  borderTop: `3px solid color-mix(in oklab, ${colour} 55%, var(--bg))`,
                }}
              >
                <div className="flex items-center gap-3">
                  <Portrait a={a} />
                  <div className="min-w-0 flex-1">
                    {authorHref(a) ? (
                      <Link
                        href={authorHref(a)!}
                        className="block truncate font-serif text-[1.55rem] leading-tight hover:underline hover:decoration-1 hover:underline-offset-4"
                      >
                        {a.short}
                      </Link>
                    ) : (
                      <p
                        className="truncate font-serif text-[1.55rem] leading-tight"
                        title={a.name}
                      >
                        {a.short}
                      </p>
                    )}
                  </div>
                  <span
                    className="num shrink-0 self-start pt-1.5 font-mono text-[14px]"
                    style={{ color: colour }}
                    title={`Answers ${a.questions.length} of the 40 questions`}
                  >
                    {a.questions.length} Q
                  </span>
                </div>
                {a.name !== a.short && (
                  <p className="mt-2 text-[14px] leading-snug text-ink-soft">
                    {a.name}
                  </p>
                )}
                <p className="mt-2 line-clamp-3 font-serif text-[15px] leading-snug text-ink-soft">
                  {a.description ?? lifespan(a) ?? "No Wikipedia entry found"}
                </p>
                <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                  {a.works.map((w) => (
                    <li
                      key={w.id}
                      className="grid grid-cols-[2.75rem_1fr] items-baseline gap-x-2"
                    >
                      <span className="num font-mono text-[11.5px] whitespace-nowrap text-ink-faint">
                        {yr(w.year)}
                      </span>
                      <Link
                        href={`/sources/${w.id}`}
                        className="line-clamp-2 font-serif text-[14.5px] leading-snug italic hover:underline hover:underline-offset-2"
                      >
                        {w.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <span className="flex items-center gap-2 text-[13px] font-semibold">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: colour }}
                    />
                    {era}
                  </span>
                  <span className="truncate font-mono text-[11px] tracking-[0.12em] text-ink-faint uppercase">
                    {a.languages.join(" · ")}
                  </span>
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
