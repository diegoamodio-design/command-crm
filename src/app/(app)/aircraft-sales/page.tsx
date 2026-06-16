import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Avatar } from "@/components/ui/Avatar";
import { Pill } from "@/components/ui/Badge";
import { SALES_STAGES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { sumMoney } from "@/lib/money";
import { Briefcase, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AircraftSalesPage() {
  const deals = await prisma.aircraftSalesDeal.findMany({ include: { client: true, assignedBroker: true }, orderBy: { createdAt: "desc" } });
  const active = deals.filter((d) => d.stage !== "Delivery Post Sale");
  const pipelineValue = sumMoney(active.map((d) => d.budgetOrAskingPrice));
  const acquisitions = deals.filter((d) => d.dealType === "Acquisition").length;

  return (
    <div>
      <PageHeader eyebrow="Fleet & Programs" title="Aircraft Sales & Acquisitions" description="Brokerage pipeline from interest to delivery." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Active Deals" value={deals.length} accent="navy" icon={Briefcase} />
        <StatCard label="Pipeline Value" value={formatCurrency(pipelineValue, { compact: true })} accent="green" />
        <StatCard label="Acquisitions" value={acquisitions} accent="gold" />
        <StatCard label="Sales" value={deals.length - acquisitions} accent="navy" />
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {SALES_STAGES.map((stage) => {
          const items = deals.filter((d) => d.stage === stage);
          return (
            <div key={stage} className="flex w-72 shrink-0 flex-col">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-charcoal-800">{stage}</span>
                <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-600">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((d) => (
                  <div key={d.id} className="rounded-xl border border-ivory-300 bg-white p-3 shadow-card">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={d.clientId ? `/clients/${d.clientId}` : "#"} className="text-sm font-semibold text-charcoal-800 hover:underline">
                        {d.client ? `${d.client.firstName} ${d.client.lastName}` : "Client"}
                      </Link>
                      <Pill label={d.dealType} />
                    </div>
                    <div className="mt-1.5 text-xs text-charcoal-600">{d.aircraftType}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-navy-600">{formatCurrency(d.budgetOrAskingPrice, { compact: true })}</span>
                      {d.assignedBroker && <Avatar name={d.assignedBroker.name} size="sm" />}
                    </div>
                    {d.timeline && <div className="mt-1 text-[11px] text-charcoal-600">Timeline: {d.timeline}</div>}
                    {d.documentsMissing && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        <AlertCircle className="h-3 w-3" />Missing: {d.documentsMissing}
                      </div>
                    )}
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
