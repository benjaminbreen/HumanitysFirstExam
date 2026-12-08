import Link from "next/link";
import { centuryOf, type Author } from "@/lib/data";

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
export function Avatar({ a }: { a: Author | undefined }) {
  const box = "size-6 shrink-0 rounded-full bg-surface ring-1 ring-line";
  if (!a?.image)
    return (
      <span
        aria-hidden
        className={`${box} flex items-center justify-center font-serif text-[12px] text-ink-faint`}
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

function AuthorNote({ n }: { n: number }) {
  return (
    <p className="num label mb-4">
      {n} authors · portraits and descriptions from Wikipedia and Wikimedia
      Commons · colour marks the century of the first work
    </p>
  );
}

const eraOf = (a: Author) => {
  const era = centuryOf(a.works[0]);
  return { era, colour: eraColour[era] ?? "var(--ink-faint)" };
};

const listCols =
  "grid grid-cols-[1.5rem_1fr_2.5rem] items-center gap-x-3 md:grid-cols-[1.5rem_12rem_6.5rem_1fr_2.5rem] xl:grid-cols-[1.5rem_13rem_6.5rem_1fr_1.2fr_5.5rem_7rem_2.5rem]";

/** One row per author: the same facts as the cards, for scanning. */
export function AuthorList({ authors }: { authors: Author[] }) {
  return (
    <>
      <AuthorNote n={authors.length} />
      <div className="xl:relative xl:left-1/2 xl:w-[min(100vw-4rem,88rem)] xl:-translate-x-1/2">
        <div className={`${listCols} border-b border-rule pb-2`}>
          <span />
          <span className="label">Author</span>
          <span className="label hidden md:block">Lived</span>
          <span className="label hidden md:block">Description</span>
          <span className="label hidden xl:block">Works</span>
          <span className="label hidden xl:block">First work</span>
          <span className="label hidden xl:block">Language</span>
          <span className="label text-right">Qs</span>
        </div>
        <ol>
          {authors.map((a) => {
            const { era, colour } = eraOf(a);
            return (
              <li
                key={a.id}
                className={`${listCols} border-b border-line py-1.5 hover:bg-surface`}
              >
                <Avatar a={a} />
                {a.url ? (
                  <a
                    href={a.url}
                    className="truncate text-[14px] font-medium hover:underline hover:underline-offset-2"
                    title={a.name}
                  >
                    {a.name}
                  </a>
                ) : (
                  <span
                    className="truncate text-[14px] font-medium"
                    title={a.name}
                  >
                    {a.name}
                  </span>
                )}
                <span className="num hidden font-mono text-[11.5px] whitespace-nowrap text-ink-faint md:block">
                  {a.born !== null || a.died !== null
                    ? `${yr(a.born)}–${a.died === null ? "" : yr(a.died)}`
                    : ""}
                </span>
                <span
                  className="hidden truncate font-serif text-[14px] text-ink-soft md:block"
                  title={a.description ?? undefined}
                >
                  {a.description?.replace(/\s*\([^()]*\d[^()]*\)\s*$/, "")}
                </span>
                <span className="hidden truncate font-serif text-[14px] italic xl:block">
                  {a.works.map((w, i) => (
                    <span key={w.id}>
                      {i > 0 && (
                        <span className="text-ink-faint not-italic">; </span>
                      )}
                      <Link
                        href={`/sources/${w.id}`}
                        className="hover:underline hover:underline-offset-2"
                        title={`${w.title} (${yr(w.year)})`}
                      >
                        {w.title}
                      </Link>
                    </span>
                  ))}
                </span>
                <span className="hidden items-center gap-1.5 text-[12.5px] whitespace-nowrap xl:flex">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: colour }}
                  />
                  {era}
                </span>
                <span className="hidden truncate font-mono text-[10.5px] tracking-[0.1em] text-ink-faint uppercase xl:block">
                  {a.languages.join(" · ")}
                </span>
                <span
                  className="num text-right font-mono text-[12.5px]"
                  style={{ color: colour }}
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
                    {a.url ? (
                      <a
                        href={a.url}
                        className="block truncate font-serif text-[1.55rem] leading-tight hover:underline hover:decoration-1 hover:underline-offset-4"
                      >
                        {a.short}
                      </a>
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
