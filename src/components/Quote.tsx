import { Clamp } from "@/components/Clamp";
import { Flag } from "@/components/Row";
import { host, sourceLink, type Passage } from "@/lib/data";

const codes: Record<string, string> = { Russian: "ru", German: "de", French: "fr", Latin: "la", Italian: "it", Spanish: "es", Czech: "cs", Greek: "grc", Chinese: "zh", Japanese: "ja" };

// A link that opens the online source at the quotation.
export function SourceLink({ id }: { id: string }) {
  const l = sourceLink(id);
  if (!l) return null;
  return (
    <a
      href={l.url}
      target="_blank"
      rel="noopener"
      className="text-[13px] whitespace-nowrap text-modern hover:underline"
      title={l.exact ? "Opens the source with this passage highlighted" : "Opens the source; this passage is further in"}
    >
      {l.exact ? "See in source" : "Open source"}: {host(l.url)} ↗
    </a>
  );
}

// A stance's quotation. Non-English quotations show the original beside an
// English translation; in a narrow column (stack) the translation comes first
// and the original folds away below it. OCR-corrected quotations show the
// corrected text. Long quotations are cut to six lines unless full is set.
export function Quote({ p, stack = false }: { p: Passage; stack?: boolean }) {
  const text = p.corrected ?? p.original;
  const lang = codes[p.language] ?? "en";
  const serif = "font-serif text-[1.04rem] leading-[1.6]";
  const footer = (
    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 pl-4">
      <SourceLink id={p.id} />
      {p.correction && <Flag tone="warn">{p.correction.startsWith("hand") ? "OCR corrected by hand" : "OCR corrected"}</Flag>}
      {p.translation &&
        (p.translationCredit ? (
          <span className="text-[13px] text-ink-faint">Translation: {p.translationCredit}</span>
        ) : (
          <Flag tone="warn">machine translation</Flag>
        ))}
    </p>
  );
  if (stack) {
    const shown = p.translation ?? text;
    return (
      <div className="mt-2">
        <blockquote lang={p.translation ? "en" : lang} className={`border-l-2 border-period pl-4 ${serif}`}>
          <Clamp long={shown.length > 480}>{shown}</Clamp>
          {p.translation && (
            <details className="mt-2">
              <summary className="cursor-pointer list-none font-mono text-[11.5px] text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
                {p.language} original
              </summary>
              <p lang={lang} className="mt-1.5 text-[0.95rem] text-ink-soft">{text}</p>
            </details>
          )}
        </blockquote>
        {footer}
      </div>
    );
  }
  return (
    <div className="mt-2">
      <div className={`grid gap-x-8 gap-y-3 ${p.translation ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
        <blockquote lang={lang} className={`border-l-2 border-period pl-4 ${serif} ${p.translation ? "text-ink-soft" : ""}`}>
          {text}
        </blockquote>
        {p.translation && (
          <p className={`order-first border-l-2 border-line pl-4 lg:order-none ${serif}`}>{p.translation}</p>
        )}
      </div>
      {footer}
    </div>
  );
}
