"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// A random one of the shortest strange sentences, under the footer chart.
// Picked after load so the server and browser render the same first frame.
export type FooterPick = { text: string; who: string; href: string };

// One random number per page load, read only in the browser.
const random = Math.random();
const noop = () => () => {};

export function FooterSentence({ picks }: { picks: FooterPick[] }) {
  const i = useSyncExternalStore(noop, () => Math.floor(random * picks.length), () => -1);
  const pick = i >= 0 ? picks[i] : null;
  return (
    <figure className="mx-auto mt-16 mb-4 flex min-h-[9rem] max-w-[40rem] flex-col items-center text-center sm:mt-20">
      <span aria-hidden className="mb-8 size-[6px] rounded-full bg-[#e3907f]" />
      {pick && (
        <Link href={pick.href} className="group block" title="Read the whole answer">
          <blockquote className="font-serif text-[1.45rem] leading-[1.35] text-[#cfcec8] italic transition-colors group-hover:text-[#f3f2ed] sm:text-[1.75rem]">
            “{pick.text}”
          </blockquote>
          <figcaption className="mt-4 font-mono text-[11px] tracking-[0.12em] text-[#77777c] uppercase group-hover:text-[#aeada7]">
            {pick.who} <span className="text-[#e3907f]">·</span> 2026
          </figcaption>
        </Link>
      )}
      {pick && (
        <Link
          href="/experiments/strange"
          className="mt-7 font-serif text-[13px] text-[#5f5f65] italic underline decoration-[#3a3c42] underline-offset-[5px] transition-colors hover:text-[#aeada7] hover:decoration-[#77777c]"
        >
          more of the strangest sentences
        </Link>
      )}
    </figure>
  );
}
