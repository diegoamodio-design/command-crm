import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { CHARTER_STATUSES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { PlaneTakeoff, Users, Dog } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

const WORKFLOW = ["Intake", "Aircraft Match", "Quote", "Contract Payment", "Concierge", "Flight Ready", "Completed"];

function MiniProgress({ status }: { status: string }) {
  const idx = WORKFLOW.indexOf(status);
  if (status === "Cancelled") return <span className="text-xs text-charcoal-600">Cancelled</span>;
  return (
    <div className="flex items-center gap-1">
      {WORKFLOW.map((_, i) => (
        <span key={i} className={cn("h-1.5 w-4 rounded-full", i <= idx ? "bg-navy-500" : "bg-ivory-300")} />
      ))}
    </div>
  );
}

export default async function CharterRequestsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const requests = await prisma.charterRequest.findMany({ include: { client: true, assignedUser: true }, orderBy: { departureDateTime: "asc" } });
  const q = (params.q ?? "").toLowerCase();
  const filtered = requests.filter((r) => {
    const name = r.client ? `${r.client.firstName} ${r.client.lastName}`.toLowerCase() : "";
    const route = `${r.departureAirport} ${r.arrivalAirport}`.toLowerCase();
    if (q && !name.includes(q) && !route.includes(q)) return false;
    if (params.status && r.status !== params.status) return false;
    if (params.urgency && r.urgency !== params.urgency) return false;
    return true;
  });

  const active = requests.filter((r) => !["Completed", "Cancelled"].includes(r.status)).length;
  const flightReady = requests.filter((r) => r.status === "Flight Ready").length;
  const urgent = requests.filter((r) => r.urgency === "Urgent" && !["Completed", "Cancelled"].includes(r.status)).length;

  return (
    <div>
      {params.new === "1" && (
        <ComingSoon message="Charter request intake form is coming in a later pass. Existing requests are fully viewable." />
      )}
      <PageHeader eyebrow="Charter" title="Charter Requests" description="From first intake to flight-ready — manage every charter through the operations workflow." actions={<Link href="/charter-requests?new=1" className="btn-primary"><PlaneTakeoff className="h-4 w-4" />New Request</Link>} />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Requests" value={requests.length} accent="navy" icon={PlaneTakeoff} />
        <StatCard label="Active" value={active} accent="gold" />
        <StatCard label="Flight Ready" value={flightReady} accent="green" />
        <StatCard label="Urgent" value={urgent} accent="red" />
      </div>

      <ListToolbar
        searchPlaceholder="Search by client or route…"
        filters={[
          { param: "status", label: "Status", options: CHARTER_STATUSES },
          { param: "urgency", label: "Urgency", options: ["Low", "Standard", "High", "Urgent"] },
        ]}
      />

      <div className="card overflow-hidden">
        {filtered.length === 0 ? <EmptyState icon={PlaneTakeoff} title="No charter requests found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["Route", "Client", "Departure", "Pax", "Class", "Workflow", "Status", "Coordinator"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-medium text-charcoal-800">
                        {r.departureAirport} → {r.arrivalAirport}
                        {r.pets && <Dog className="h-3.5 w-3.5 text-charcoal-600" />}
                      </div>
                      <div className="text-xs text-charcoal-600">{r.tripType}{r.urgency === "Urgent" ? " · Urgent" : ""}</div>
                    </td>
                    <td className="px-4 py-3">{r.client ? <Link href={`/clients/${r.client.id}`} className="text-navy-600 hover:underline">{r.client.firstName} {r.client.lastName}</Link> : "—"}</td>
                    <td className="px-4 py-3 text-charcoal-600">{formatDate(r.departureDateTime, "datetime")}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1 text-charcoal-700"><Users className="h-3.5 w-3.5" />{r.passengerCount}</span></td>
                    <td className="px-4 py-3 text-charcoal-600">{r.aircraftClassPreference ?? "—"}</td>
                    <td className="px-4 py-3"><MiniProgress status={r.status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3">{r.assignedUser ? <Avatar name={r.assignedUser.name} size="sm" /> : "—"}</td>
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
