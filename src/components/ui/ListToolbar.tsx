"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useTransition } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterDef = {
  param: string;
  label: string;
  options: readonly string[];
};

export function ListToolbar({
  searchPlaceholder = "Search…",
  filters = [],
  rightSlot,
}: {
  searchPlaceholder?: string;
  filters?: FilterDef[];
  rightSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  // keep input in sync if URL changes externally
  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  function update(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === "" || value === "All") sp.delete(key);
      else sp.set(key, value);
    }
    startTransition(() => {
      router.push(`${pathname}?${sp.toString()}`);
    });
  }

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) update({ q });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasActiveFilters =
    filters.some((f) => params.get(f.param)) || params.get("q");

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-600/50" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full rounded-lg border border-ivory-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-charcoal-600/50 focus:border-navy-300 focus:ring-2 focus:ring-navy-100"
        />
      </div>

      {filters.map((f) => {
        const current = params.get(f.param) ?? "All";
        return (
          <select
            key={f.param}
            value={current}
            onChange={(e) => update({ [f.param]: e.target.value })}
            className={cn(
              "rounded-lg border bg-white px-3 py-2 text-sm text-charcoal-700 outline-none transition focus:border-navy-300 focus:ring-2 focus:ring-navy-100",
              current !== "All" ? "border-navy-300 bg-navy-50/40" : "border-ivory-300",
            )}
          >
            <option value="All">{f.label}: All</option>
            {f.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      })}

      {hasActiveFilters && (
        <button
          onClick={() => {
            setQ("");
            startTransition(() => router.push(pathname));
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-charcoal-600 hover:bg-ivory-200 hover:text-charcoal-800"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      )}

      <div className={cn("ml-auto flex items-center gap-2 transition", isPending && "opacity-60")}>
        {rightSlot}
      </div>
    </div>
  );
}
