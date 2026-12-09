import Link from "next/link";
import { authorHrefByName } from "@/lib/authors";
import { formatYear, type Work } from "@/lib/data";

// Year, author, title: the one way a work is named everywhere on the site.
export function Cite({ w, link = true, year = true }: { w: Work; link?: boolean; year?: boolean }) {
  const title = <span className="font-serif text-[1.06em] italic">{w.title}</span>;
  return (
    <span>
      {year && <span className="num mr-2 font-mono text-[12px] text-ink-faint">{formatYear(w.year)}</span>}
      {link && authorHrefByName(w.author) ? (
        <Link href={authorHrefByName(w.author)!} className="decoration-line underline-offset-4 hover:underline hover:decoration-ink-soft">
          {w.authorShort}
        </Link>
      ) : (
        w.authorShort
      )}
      ,{" "}
      {link ? (
        <Link href={`/sources/${w.id}`} className="decoration-line underline-offset-4 hover:underline hover:decoration-ink-soft">
          {title}
        </Link>
      ) : (
        title
      )}
    </span>
  );
}
