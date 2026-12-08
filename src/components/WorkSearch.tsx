"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// Filters the list of works by title or author as you type. The text is kept
// in the URL (?q=) so the server renders the filtered list and it can be shared.
export function WorkSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");

  useEffect(() => {
    const current = params.get("q") ?? "";
    if (value.trim() === current) return;
    const t = setTimeout(() => {
      const s = new URLSearchParams(params.toString());
      if (value.trim()) s.set("q", value.trim());
      else s.delete("q");
      const q = s.toString();
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    }, 200);
    return () => clearTimeout(t);
  }, [value, params, pathname, router]);

  return (
    <input
      type="search"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="Find a title or author"
      aria-label="Find a title or author"
      className="w-56 rounded border border-line bg-bg px-2.5 py-1 text-[13.5px] outline-none focus:border-ink"
    />
  );
}
