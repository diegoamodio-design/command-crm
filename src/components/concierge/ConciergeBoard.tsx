"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PriorityBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { CONCIERGE_STATUSES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { UtensilsCrossed, Car, Hotel, Sailboat, Trophy, ChefHat, Sparkles, Dog, Shield, Star } from "lucide-react";

const TYPE_ICON: Record<string, typeof Car> = {
  Catering: UtensilsCrossed,
  "Ground Transportation": Car,
  Hotel: Hotel,
  Yachting: Sailboat,
  Golf: Trophy,
  "Culinary Experience": ChefHat,
  "VIP Event": Sparkles,
  "Pet Travel": Dog,
  Security: Shield,
  "Special Request": Star,
};

export type ConciergeCard = {
  id: string;
  requestType: string;
  status: string;
  priority: string;
  clientId: string | null;
  clientName: string | null;
  vendorName: string | null;
  assignedName: string | null;
  deadline: string | null;
  notes: string | null;
};

export function ConciergeBoard({ requests }: { requests: ConciergeCard[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function move(id: string, status: string) {
    setBusy(id);
    await fetch(`/api/concierge/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(null);
    toast(`Moved to ${status}`);
    router.refresh();
  }

  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
      {CONCIERGE_STATUSES.map((status) => {
        const items = requests.filter((r) => r.status === status);
        return (
          <div key={status} className="flex w-72 shrink-0 flex-col">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-charcoal-800">{status}</span>
              <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-600">{items.length}</span>
            </div>
            <div className="space-y-2">
              {items.map((r) => {
                const Icon = TYPE_ICON[r.requestType] ?? Star;
                const overdue = r.deadline && new Date(r.deadline) < new Date() && !["Completed", "Cancelled"].includes(r.status);
                return (
                  <div key={r.id} className={cn("rounded-xl border border-ivory-300 bg-white p-3 shadow-card", busy === r.id && "opacity-60")}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-800">
                        <Icon className="h-4 w-4 text-champagne-600" />{r.requestType}
                      </span>
                      <PriorityBadge priority={r.priority} />
                    </div>
                    {r.clientName && (
                      <Link href={r.clientId ? `/clients/${r.clientId}` : "#"} className="mt-1.5 block text-xs text-navy-600 hover:underline">{r.clientName}</Link>
                    )}
                    <div className="mt-1 text-xs text-charcoal-600">{r.vendorName ?? "Vendor TBD"}</div>
                    <div className={cn("mt-1 text-[11px]", overdue ? "font-medium text-rose-600" : "text-charcoal-600/70")}>
                      Due {formatDate(r.deadline)}
                    </div>
                    <select
                      value={status}
                      onChange={(e) => move(r.id, e.target.value)}
                      className="mt-2 w-full rounded-md border border-ivory-300 bg-ivory-50 px-2 py-1 text-xs text-charcoal-700 outline-none focus:border-navy-300"
                    >
                      {CONCIERGE_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                );
              })}
              {items.length === 0 && <div className="rounded-xl border border-dashed border-ivory-300 py-6 text-center text-xs text-charcoal-600/60">Empty</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
