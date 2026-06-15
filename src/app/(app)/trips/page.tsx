import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { TRIP_STATUSES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { Route } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

function ServiceDot({ label, status }: { label: string; status: string | null }) {
  const ok = status === "Confirmed" || status === "Paid" || status === "Current";
  const warn = status === "Deposit" || status === "Pending" || status === "Assigned";
  return (
    <span title={`${label}: ${status ?? "—"}`} className={cn("h-2 w-2 rounded-full", ok ? "bg-emerald-500" : warn ? "bg-amber-500" : "bg-charcoal-300")} />
  );
}

export default async function TripsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const trips = await prisma.trip.findMany({ include: { client: true, aircraft: true, assignedCoordinator: true }, orderBy: { departureDateTime: "desc" } });
  const q = (params.q ?? "").toLowerCase();
  const filtered = trips.filter((t) => {
    const name = t.client ? `${t.client.firstName} ${t.client.lastName}`.toLowerCase() : "";
    if (q && !name.includes(q) && !t.route.toLowerCase().includes(q)) return false;
    if (params.status && t.status !== params.status) return false;
    return true;
  });

  const now = new Date();
  const upcoming = trips.filter((t) => t.departureDateTime >= now && !["Cancelled"].includes(t.status)).length;
  const inProgress = trips.filter((t) => t.status === "In Progress").length;
  const completed = trips.filter((t) => t.status === "Completed").length;

  return (
    <div>
      <PageHeader eyebrow="Charter" title="Trips" description="Trip operations — crew, catering, ground, documents, and payment in one view." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Trips" value={trips.length} accent="navy" icon={Route} />
        <StatCard label="Upcoming" value={upcoming} accent="gold" />
        <StatCard label="In Progress" value={inProgress} accent="green" />
        <StatCard label="Completed" value={completed} accent="navy" />
      </div>

      <ListToolbar searchPlaceholder="Search trips by client or route…" filters={[{ param: "status", label: "Status", options: TRIP_STATUSES }]} />

      <div className="card overflow-hidden">
        {filtered.length === 0 ? <EmptyState icon={Route} title="No trips found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["Route", "Client", "Aircraft", "Departure", "Services", "Status", "Coordinator"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                    <td className="px-4 py-3"><Link href={`/trips/${t.id}`} className="font-medium text-navy-600 hover:underline">{t.route}</Link></td>
                    <td className="px-4 py-3">{t.client ? `${t.client.firstName} ${t.client.lastName}` : "—"}</td>
                    <td className="px-4 py-3 text-charcoal-600">{t.aircraft?.model ?? "TBD"}</td>
                    <td className="px-4 py-3 text-charcoal-600">{formatDate(t.departureDateTime, "datetime")}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <ServiceDot label="Crew" status={t.crewStatus} />
                        <ServiceDot label="Catering" status={t.cateringStatus} />
                        <ServiceDot label="Ground" status={t.groundTransportStatus} />
                        <ServiceDot label="Docs" status={t.documentStatus} />
                        <ServiceDot label="Payment" status={t.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3">{t.assignedCoordinator ? <Avatar name={t.assignedCoordinator.name} size="sm" /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
