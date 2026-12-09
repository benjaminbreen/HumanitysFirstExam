import Link from "next/link";
import { DirectionMark } from "@/components/Direction";
import {
  authorSorts,
  directionLabel,
  span,
  themeSorts,
  themeStats,
  type Theme,
  type ThemeSort,
} from "@/lib/data";

/** The main page lists every model, or sets Talkie 1930 base beside Talkie web base. */
export type View = "list" | "talkie";

function TextToggle({
  label,
  current,
  options,
}: {
  label: string;
  current: string;
  options: { value: string; label: string; href: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="label">{label}</span>
      {options.map((o) => (
        <Link
          key={o.value}
          href={o.href}
          scroll={false}
          aria-current={o.value === current ? "true" : undefined}
          className={
            o.value === current
              ? "-my-2 py-2 text-ink underline decoration-1 underline-offset-4"
              : "-my-2 py-2 text-ink-faint hover:text-ink"
          }
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function ThemeControls({ view }: { view: View }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-10 gap-y-2 text-sm">
      <TextToggle
        label="View"
        current={view}
        options={[
          { value: "list", label: "All models", href: "/results" },
          { value: "talkie", label: "Talkie 1930 vs web", href: "/results?view=talkie" },
        ]}
      />
    </div>
  );
}

/** On the sources page: the list of works, or one card per theme. */
const authorHref = (sort: string, layout: string) => {
  const q = new URLSearchParams();
  if (sort !== "questions") q.set("sort", sort);
  if (layout !== "list") q.set("layout", layout);
  return q.toString() ? `/sources?${q}` : "/sources";
};

export function SourceViewControls({
  view,
  sort,
  layout = "list",
}: {
  view: "works" | "themes" | "authors";
  sort: string;
  layout?: "cards" | "list";
}) {
  const href = (s: ThemeSort) => (s === "order" ? "/sources?view=themes" : `/sources?view=themes&sort=${s}`);
  return (
    <div className="flex flex-wrap items-baseline gap-x-10 gap-y-2 text-sm">
      <TextToggle
        label="View"
        current={view}
        options={[
          { value: "authors", label: "Authors", href: "/sources" },
          { value: "works", label: "Works", href: "/sources?view=works" },
          { value: "themes", label: "By theme", href: "/sources?view=themes" },
        ]}
      />
      {view === "authors" && (
        <>
          <TextToggle
            label="Show"
            current={layout}
            options={(["list", "cards"] as const).map((l) => ({
              value: l,
              label: l === "cards" ? "Cards" : "List",
              href: authorHref(sort, l),
            }))}
          />
          <TextToggle
            label="Sort"
            current={sort}
            options={Object.entries(authorSorts).map(([value, s]) => ({
              value,
              label: s.label,
              href: authorHref(value, layout),
            }))}
          />
        </>
      )}
      {view === "themes" && (
        <>
          <TextToggle
            label="Sort"
            current={sort}
            options={Object.entries(themeSorts).map(([value, s]) => ({ value, label: s.label, href: href(value as ThemeSort) }))}
          />
          <ul className="flex flex-wrap gap-x-4 text-ink-soft">
            {(Object.keys(directionLabel) as (keyof typeof directionLabel)[]).map((d) => (
              <li key={d} className="inline-flex items-center gap-1.5">
                <DirectionMark direction={d} />
                {directionLabel[d]}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function ThemeCards({ themes }: { themes: Theme[] }) {
  return (
    <ol className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
      {themes.map((theme) => {
        const s = themeStats(theme);
        return (
          <li key={theme.slug} className="border-t border-rule">
            <Link href={`/themes/${theme.slug}`} className="group flex h-full flex-col pt-4 pb-10">
              <div className="flex items-center justify-between gap-4">
                <span className="theme-name text-[16px] leading-none">{theme.name}</span>
                <span className="text-ink-soft" title={directionLabel[theme.direction]}>
                  <DirectionMark direction={theme.direction} />
                  <span className="sr-only">{directionLabel[theme.direction]}</span>
                </span>
              </div>
              <p className="mt-3 text-[1.4rem] leading-[1.15] font-semibold tracking-[-0.02em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                {theme.question}
              </p>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">{theme.summary}</p>
              <p className="mt-auto pt-4 font-serif text-[0.95rem] leading-snug text-ink-soft italic">
                {s.authors.join(", ")}
              </p>
              <p className="num mt-2 font-mono text-xs text-ink-faint">
                {span(s)} · {s.workCount} works · {s.languages.length} lang.
              </p>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
