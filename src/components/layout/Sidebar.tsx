"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

function Crest() {
  return (
    <Link href="/" className="flex items-center gap-3 px-2 py-1">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-champagne-300 to-champagne-600 shadow-inner">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-charcoal-950" fill="currentColor">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="font-serif text-base font-semibold text-ivory-50">Legacy</div>
        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-champagne-300">
          Command CRM
        </div>
      </div>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-charcoal-700/50 bg-charcoal-900">
      <div className="border-b border-charcoal-700/50 px-4 py-4">
        <Crest />
      </div>

      <nav className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV.map((group) => (
          <div key={group.heading}>
            <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-charcoal-600">
              {group.heading}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                      active
                        ? "bg-charcoal-800 text-ivory-50"
                        : "text-charcoal-600/90 hover:bg-charcoal-850 hover:text-ivory-100",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition",
                        active ? "text-champagne-400" : "text-charcoal-600 group-hover:text-champagne-300",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-champagne-400" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-charcoal-700/50 p-3">
        <div className="rounded-xl bg-charcoal-850 p-3">
          <div className="text-xs font-medium text-ivory-100">Legacy Aviation Group</div>
          <div className="mt-0.5 text-[11px] text-charcoal-600">
            Private aviation, elevated.
          </div>
        </div>
      </div>
    </aside>
  );
}
