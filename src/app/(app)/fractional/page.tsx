import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Avatar } from "@/components/ui/Avatar";
import { FRACTIONAL_STAGES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { sumMoney } from "@/lib/money";
import { PieChart } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FractionalPage() {
  const opps = await prisma.fractionalOwnershipOpportunity.findMany({ include: { client: true, assignedUser: true }, orderBy: { createdAt: "desc" } });
  const active = opps.filter((o) => !["Lost", "Active Owner"].includes(o.stage));
  const pipelineValue = sumMoney(active.map((o) => o.budget));
  const activeOwners = opps.filter((o) => o.stage === "Active Owner").length;

  return (
    <div>
      <PageHeader eyebrow="Fleet & Programs" title="Fractional Ownership" description="From first interest to active owner — manage every fractional opportunity." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Opportunities" value={opps.length} accent="navy" icon={PieChart} />
        <StatCard label="Active Pipeline" value={active.length} accent="gold" />
        <StatCard label="Pipeline Value" value={formatCurrency(pipelineValue, { compact: true })} accent="green" />
        <StatCard label="Active Owners" value={activeOwners} accent="navy" />
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {FRACTIONAL_STAGES.map((stage) => {
          const items = opps.filter((o) => o.stage === stage);
          return (
            <div key={stage} className="flex w-72 shrink-0 flex-col">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-charcoal-800">{stage}</span>
                <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-600">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((o) => (
                  <div key={o.id} className="rounded-xl border border-ivory-300 bg-white p-3 shadow-card">
                    <div className="flex items-start justify-between">
                      <Link href={o.clientId ? `/clients/${o.clientId}` : "#"} className="text-sm font-semibold text-charcoal-800 hover:underline">
                        {o.client ? `${o.client.firstName} ${o.client.lastName}` : "Prospect"}
                      </Link>
                      <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-600">{o.shareSize}</span>
                    </div>
                    <div className="mt-1.5 text-xs text-charcoal-600">{o.aircraftInterest ?? "Aircraft TBD"}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-navy-600">{formatCurrency(o.budget, { compact: true })}</span>
                      {o.assignedUser && <Avatar name={o.assignedUser.name} size="sm" />}
                    </div>
                    {o.nextStep && <div className="mt-2 border-t border-ivory-200 pt-2 text-[11px] text-charcoal-600">Next: {o.nextStep}</div>}
                  </div>
                ))}
                {items.length === 0 && <div className="rounded-xl border border-dashed border-ivory-300 py-6 text-center text-xs text-charcoal-600/60">Empty</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
