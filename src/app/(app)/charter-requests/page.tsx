import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatCard } from "@/components/ui/StatCard";
import { CharterRequestsClient, type CharterRow } from "@/components/charter-requests/CharterRequestsClient";
import { CHARTER_STATUSES } from "@/lib/constants";
import { PlaneTakeoff } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

export default async function CharterRequestsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const [requests, clients, users] = await Promise.all([
    prisma.charterRequest.findMany({
      include: {
        client: true,
        assignedUser: true,
        quotes: { select: { id: true, quoteNumber: true, status: true } },
        trips: { select: { id: true, route: true, status: true } },
      },
      orderBy: { departureDateTime: "asc" },
    }),
    prisma.client.findMany({ orderBy: { lastName: "asc" }, select: { id: true, firstName: true, lastName: true } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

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

  const rows: CharterRow[] = filtered.map((r) => ({
    id: r.id,
    clientId: r.clientId,
    clientName: r.client ? `${r.client.firstName} ${r.client.lastName}` : null,
    assignedUserName: r.assignedUser?.name ?? null,
    tripType: r.tripType,
    departureAirport: r.departureAirport,
    arrivalAirport: r.arrivalAirport,
    departureDateTime: r.departureDateTime.toISOString(),
    returnDateTime: r.returnDateTime?.toISOString() ?? null,
    passengerCount: r.passengerCount,
    aircraftClassPreference: r.aircraftClassPreference,
    budgetRange: r.budgetRange,
    urgency: r.urgency,
    status: r.status,
    pets: r.pets,
    baggageNotes: r.baggageNotes,
    cateringNotes: r.cateringNotes,
    groundTransportNotes: r.groundTransportNotes,
    specialRequests: r.specialRequests,
    quotes: r.quotes,
    trips: r.trips,
  }));

  return (
    <div>
      <PageHeader eyebrow="Charter" title="Charter Requests" description="From first intake to flight-ready — manage every charter through the operations workflow." />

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

      <CharterRequestsClient
        requests={rows}
        clients={clients.map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}` }))}
        users={users}
        initialNew={params.new === "1"}
      />
    </div>
  );
}
