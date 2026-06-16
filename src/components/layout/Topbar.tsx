"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState, useRef, useEffect } from "react";
import { Search, Plus, Bell, ChevronDown, LogOut } from "lucide-react";
import { cn, relativeDate } from "@/lib/utils";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: Date | string;
  linkedUrl: string | null;
};

type CurrentUser = { name: string; role: string; title: string | null };

const QUICK_ADD = [
  { label: "New Lead", href: "/leads?new=1" },
  { label: "New Charter Request", href: "/charter-requests?new=1" },
  { label: "Create Quote", href: "/quotes?new=1" },
  { label: "Add Client", href: "/clients?new=1" },
  { label: "Schedule Follow-Up", href: "/tasks?new=1" },
  { label: "View Fleet", href: "/fleet" },
];

function useClickOutside(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [onClose]);
  return ref;
}

const NOTIF_DOT: Record<string, string> = {
  alert: "bg-rose-500",
  reminder: "bg-amber-500",
  info: "bg-sky-500",
  success: "bg-emerald-500",
};

export function Topbar({
  user,
  notifications,
}: {
  user: CurrentUser;
  notifications: NotificationItem[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState<null | "add" | "notif" | "profile">(null);
  const ref = useClickOutside(() => setOpenMenu(null));
  const unread = notifications.filter((n) => !n.read).length;

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`/clients?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-ivory-300/70 bg-ivory-50/85 px-6 backdrop-blur">
      <form onSubmit={submitSearch} className="relative max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-600/50" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search clients, trips, tail numbers…"
          className="w-full rounded-lg border border-ivory-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-charcoal-600/50 focus:border-navy-300 focus:ring-2 focus:ring-navy-100"
        />
      </form>

      <div className="ml-auto flex items-center gap-2" ref={ref}>
        {/* Quick Add */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "add" ? null : "add")}
            className="btn-gold"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Quick Add</span>
          </button>
          {openMenu === "add" && (
            <div className="absolute right-0 mt-2 w-56 animate-scale-in rounded-xl border border-ivory-300 bg-white p-1.5 shadow-elevated">
              {QUICK_ADD.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2 text-sm text-charcoal-700 hover:bg-ivory-100"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "notif" ? null : "notif")}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-ivory-300 bg-white text-charcoal-600 transition hover:bg-ivory-100"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                {unread}
              </span>
            )}
          </button>
          {openMenu === "notif" && (
            <div className="absolute right-0 mt-2 w-80 animate-scale-in overflow-hidden rounded-xl border border-ivory-300 bg-white shadow-elevated">
              <div className="flex items-center justify-between border-b border-ivory-200 px-4 py-3">
                <span className="text-sm font-semibold text-charcoal-800">Notifications</span>
                <span className="text-xs text-charcoal-600">{unread} unread</span>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 && (
                  <div className="px-4 py-6 text-center text-sm text-charcoal-600">
                    You&apos;re all caught up.
                  </div>
                )}
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "flex gap-3 border-b border-ivory-100 px-4 py-3 last:border-0",
                      !n.read && "bg-ivory-100/60",
                    )}
                  >
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", NOTIF_DOT[n.type] ?? "bg-charcoal-400")} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-charcoal-800">{n.title}</div>
                      <div className="text-xs text-charcoal-600">{n.message}</div>
                      <div className="mt-0.5 text-[11px] text-charcoal-600/70">{relativeDate(n.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
            className="flex items-center gap-2 rounded-lg border border-ivory-300 bg-white py-1 pl-1 pr-2 transition hover:bg-ivory-100"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-navy-600 text-xs font-semibold text-white">
              {user.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
            </span>
            <span className="hidden text-sm font-medium text-charcoal-800 md:inline">{user.name}</span>
            <ChevronDown className="h-4 w-4 text-charcoal-600" />
          </button>
          {openMenu === "profile" && (
            <div className="absolute right-0 mt-2 w-56 animate-scale-in rounded-xl border border-ivory-300 bg-white p-1.5 shadow-elevated">
              <div className="border-b border-ivory-200 px-3 py-2">
                <div className="text-sm font-semibold text-charcoal-800">{user.name}</div>
                <div className="text-xs text-charcoal-600">{user.title ?? user.role}</div>
              </div>
              <Link href="/settings" onClick={() => setOpenMenu(null)} className="mt-1 block rounded-lg px-3 py-2 text-sm text-charcoal-700 hover:bg-ivory-100">
                Settings
              </Link>
              <button
                onClick={() => { setOpenMenu(null); signOut({ redirectTo: "/login" }); }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm text-charcoal-700 hover:bg-ivory-100"
              >
                <span className="inline-flex items-center gap-2"><LogOut className="h-3.5 w-3.5 text-charcoal-500" />Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
