"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Wordmark } from "@/components/Wordmark";

const nav = [
  { href: "/results", label: "Results" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/sources", label: "Sources" },
  { href: "/search", label: "Search" },
  { href: "/models", label: "Models" },
  { href: "/experiments", label: "Experiments" },
  { href: "/method", label: "Method" },
  { href: "/about", label: "About" },
];

function isActive(pathname: string, href: string) {
  if (href === "/results") return pathname.startsWith("/results") || pathname.startsWith("/themes") || pathname.startsWith("/questions");
  return pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  // On phones the nav row scrolls sideways; fade its right edge while more links lie past it.
  const navRef = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-12 px-4 sm:px-8">
        <Link
          href="/"
          className="pt-3.5 pb-1 font-pixel text-[16px] leading-none text-ink sm:py-4 sm:text-[20px]"
        >
          <Wordmark />
        </Link>
        <nav ref={navRef} className={`-mb-px flex min-w-0 flex-1 basis-full gap-x-2 overflow-x-auto whitespace-nowrap text-[13px] [scrollbar-width:none] min-[400px]:gap-x-4 min-[400px]:text-[14px] sm:basis-auto sm:justify-end sm:gap-x-5 sm:text-[15px] sm:tracking-[-0.01em] lg:gap-x-6 ${more ? "[mask-image:linear-gradient(to_right,black_80%,transparent)]" : ""}`}>
          {nav.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`border-b-2 py-2.5 sm:py-4 ${
                  active
                    ? "border-rule text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {label}
              </Link>
            );
          })}
          <span className="ml-auto pl-1 sm:ml-0 sm:pl-2">
            <ThemeToggle />
          </span>
        </nav>
      </div>
    </header>
  );
}
