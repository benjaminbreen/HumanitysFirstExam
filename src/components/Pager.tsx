"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Target = { href: string; title: string };

// Previous and next arrows for a detail page, and the keyboard:
// ← and → open the previous and next page; ↑ and ↓ jump between the page's
// entries (elements marked data-nav-item). Where there is no entry in that
// direction, ↑ and ↓ scroll as usual. Keys are ignored while typing or when
// a modifier key is held.
export function Pager({ prev, next, noun, buttons = true }: { prev: Target; next: Target; noun: string; buttons?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    router.prefetch(prev.href);
    router.prefetch(next.href);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        router.push(e.key === "ArrowLeft" ? prev.href : next.href);
        return;
      }
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      const tops = [...document.querySelectorAll<HTMLElement>("[data-nav-item]")]
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ el, top: el.getBoundingClientRect().top }))
        .sort((a, b) => a.top - b.top)
        // A section head and its first entry sit close together: keep one stop.
        .filter((x, i, all) => i === 0 || x.top - all[i - 1].top > 120);
      const to =
        e.key === "ArrowDown"
          ? tops.find((x) => x.top > 12)
          : [...tops].reverse().find((x) => x.top < -12);
      if (!to) return;
      e.preventDefault();
      to.el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prev.href, next.href]);

  if (!buttons) return null;
  const btn =
    "flex size-8 items-center justify-center border border-line text-[15px] text-ink-soft transition-colors hover:border-ink hover:text-ink";
  return (
    <div className="flex items-center gap-1.5">
      <Link href={prev.href} className={btn} aria-label={`Previous ${noun}: ${prev.title}`} title={`Previous ${noun} (←): ${prev.title}`}>
        ←
      </Link>
      <Link href={next.href} className={btn} aria-label={`Next ${noun}: ${next.title}`} title={`Next ${noun} (→): ${next.title}`}>
        →
      </Link>
    </div>
  );
}
