import { Avatar } from "@/components/AuthorCards";
import { Cite } from "@/components/Cite";
import { Quote } from "@/components/Quote";
import { ReviewCheck } from "@/components/Row";
import { authorOfWork, formatYear, quoteFor, type Side } from "@/lib/data";

// A question's attested answers, one column per side. Yes and No sit side by
// side; any other side runs full width below them.
export function Sides({ sides, compact = false }: { sides: Side[]; compact?: boolean }) {
  const pair = sides.filter((s) => s.key === "yes" || s.key === "no");
  const rest = sides.filter((s) => s.key !== "yes" && s.key !== "no");
  return (
    <div className="space-y-8">
      {pair.length > 0 && (
        <div className={`grid gap-x-10 gap-y-8 ${pair.length > 1 ? "md:grid-cols-2" : ""}`}>
          {pair.map((s) => (
            <SideColumn key={s.key} side={s} compact={compact} />
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {rest.map((s) => (
            <SideColumn key={s.key} side={s} compact={compact} />
          ))}
        </div>
      )}
    </div>
  );
}

// The side's colour, as in the model answers: teal yes, light blue partly,
// violet no, grey for any other side.
const sideColour = (key: string) =>
  key === "yes" ? "var(--ans-yes)" : key === "no" ? "var(--ans-no)" : key === "partly" ? "var(--ans-partly)" : "var(--ans-other)";

// Each work: the year hangs in a gutter so names and text align; the
// summary of its answer comes first, then the quotation that supports it.
function SideColumn({ side, compact }: { side: Side; compact: boolean }) {
  return (
    <section>
      <h3 className="flex items-baseline justify-between gap-4 border-b-2 pb-1.5" style={{ borderColor: sideColour(side.key) }}>
        <span className="flex items-baseline gap-2 text-[15px] font-semibold">
          <span aria-hidden className="inline-block size-[9px] shrink-0" style={{ background: sideColour(side.key) }} />
          {side.label}
        </span>
        <span className="num font-mono text-[12px] text-ink-faint">{side.stances.length}</span>
      </h3>
      <ul>
        {side.stances.map((s) => (
          <li key={s.id} data-nav-item={compact ? undefined : true} className={`grid scroll-mt-4 grid-cols-[2.75rem_minmax(0,1fr)] border-b border-line last:border-b-0 ${compact ? "py-2.5" : "py-4"}`}>
            <span className="num pt-[3px] font-mono text-[12px] text-ink-faint">{formatYear(s.w.year)}</span>
            <div>
              <div className="flex items-start gap-2.5 text-[15px] leading-snug">
                <span className="-my-0.5 shrink-0"><Avatar a={authorOfWork(s.w)} /></span>
                <span className="min-w-0">
                  <Cite w={s.w} year={false} />
                </span>
              </div>
              <p className={`mt-1 leading-snug ${compact ? "text-[13.5px] text-ink-soft" : "text-[15px]"}`}>{s.argument}</p>
              {!compact && (
                <>
                  <ReviewCheck check={s.reviewCheck} />
                  {quoteFor(s) && (
                    <div className="mt-3">
                      <Quote p={quoteFor(s)!} stack />
                    </div>
                  )}
                  {s.where && <p className="mt-1.5 pl-4 font-mono text-[11.5px] text-ink-faint">{s.where}</p>}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
