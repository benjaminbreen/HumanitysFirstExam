import Link from "next/link";
import { authorHrefByName, workHrefFor } from "@/lib/authors";

const hover = "decoration-line underline-offset-4 hover:underline hover:decoration-ink-soft";

/** An author's name, linked to their author page when they have one. */
export function AuthorName({ name, children, className = "" }: { name: string; children?: React.ReactNode; className?: string }) {
  const href = authorHrefByName(name);
  const shown = children ?? name;
  return href ? <Link href={href} className={`${hover} ${className}`}>{shown}</Link> : <span className={className}>{shown}</span>;
}

/** A quoted work's title in italics, linked to its source page when the work is in the canon. */
export function WorkTitle({ author, title, className = "" }: { author: string; title: string; className?: string }) {
  const href = workHrefFor(author, title);
  const cls = `font-serif italic ${className}`;
  return href ? <Link href={href} className={`${hover} ${cls}`}>{title}</Link> : <span className={cls}>{title}</span>;
}
