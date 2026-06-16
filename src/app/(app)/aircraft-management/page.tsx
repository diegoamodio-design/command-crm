import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Section } from "@/components/ui/Section";
import { StatusBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate, isOverdue, cn } from "@/lib/utils";
import { sumMoney } from "@/lib/money";
import { Settings2, DollarSign, Wrench, FileWarning } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AircraftManagementPage() {
  const accounts = await prisma.aircraftManagementAccount.findMany({
    include: { aircraft: true, relationshipManager: true },
    orderBy: { createdAt: "desc" },
  });

  const totalRevenue = sumMoney(accounts.map((a) => a.charterRevenueEstimate));
  const avgUtil = accounts.length ? Math.round(accounts.reduce((s, a) => s + a.monthlyUtilization, 0) / accounts.length) : 0;
  const openTasks = accounts.reduce((s, a) => s + a.openTasksCount, 0);
  const reportsDue = accounts.filter((a) => a.nextOwnerReportDate && a.nextOwnerReportDate < new Date(Date.now() + 7 * 864e5)).length;

  return (
    <div>
      <PageHeader eyebrow="Fleet & Programs" title="Aircraft Management" description="Owner accounts, utilization, charter revenue, maintenance, and owner reporting." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Managed Aircraft" value={accounts.length} accent="navy" icon={Settings2} />
        <StatCard label="Est. Charter Revenue" value={formatCurrency(totalRevenue, { compact: true })} accent="green" icon={DollarSign} />
        <StatCard label="Avg Monthly Utilization" value={`${avgUtil} hrs`} accent="gold" icon={Wrench} />
        <StatCard label="Owner Reports Due" value={reportsDue} accent="amber" icon={FileWarning} />
      </div>

      {accounts.length === 0 ? (
        <div className="card"><EmptyState icon={Settings2} title="No managed aircraft" /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {accounts.map((acc) => {
            const reportDue = acc.nextOwnerReportDate && isOverdue(acc.nextOwnerReportDate);
            return (
              <Section key={acc.id} title={acc.ownerName} action={acc.aircraft ? { label: acc.aircraft.model, href: `/fleet/${acc.aircraft.id}` } : undefined}>
                <div className="mb-3 flex items-center justify-between">
                  <StatusBadge status={acc.managementStatus} />
                  {acc.relationshipManager && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-charcoal-600"><Avatar name={acc.relationshipManager.name} size="sm" />{acc.relationshipManager.name}</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <KV label="Aircraft" value={acc.aircraft ? `${acc.aircraft.model} · ${acc.aircraft.tailNumber}` : "—"} />
                  <KV label="Availability Pref" value={acc.ownerAvailabilityPreference} />
                  <KV label="Monthly Utilization" value={`${acc.monthlyUtilization} hrs`} />
                  <KV label="Charter Revenue (est.)" value={formatCurrency(acc.charterRevenueEstimate, { compact: true })} />
                  <KV label="Next Maintenance" value={formatDate(acc.nextMaintenanceDate)} />
                  <KV label="Open Tasks" value={`${acc.openTasksCount}`} />
                </div>
                <div className={cn("mt-3 rounded-lg px-3 py-2 text-xs font-medium", reportDue ? "bg-amber-50 text-amber-700" : "bg-ivory-100 text-charcoal-600")}>
                  Owner report {reportDue ? "due" : "scheduled"}: {formatDate(acc.nextOwnerReportDate)}
                </div>
              </Section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-1">
      <div className="text-xs uppercase tracking-wide text-charcoal-600">{label}</div>
      <div className="text-sm font-medium text-charcoal-800">{value || "—"}</div>
    </div>
  );
}
