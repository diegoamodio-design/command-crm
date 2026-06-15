import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { LeadsClient, type LeadRow } from "@/components/leads/LeadsClient";
import { LEAD_TYPES, LEAD_SOURCES, LEAD_STAGES, PRIORITIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

function leadName(l: { client: { firstName: string; lastName: string } | null; contactName: string | null }) {
  return l.client ? `${l.client.firstName} ${l.client.lastName}` : l.contactName ?? "Unnamed Lead";
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const [leadsRaw, users] = await Promise.all([
    prisma.lead.findMany({
      include: {
        client: true,
        assignedUser: true,
        activities: { orderBy: { createdAt: "desc" }, take: 12, include: { user: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const q = (searchParams.q ?? "").toLowerCase();
  const filtered = leadsRaw.filter((l) => {
    const name = leadName(l).toLowerCase();
    if (q && !name.includes(q) && !(l.routeOrMission ?? "").toLowerCase().includes(q)) return false;
    if (searchParams.type && l.leadType !== searchParams.type) return false;
    if (searchParams.source && l.source !== searchParams.source) return false;
    if (searchParams.stage && l.stage !== searchParams.stage) return false;
    if (searchParams.priority && l.priority !== searchParams.priority) return false;
    return true;
  });

  const leads: LeadRow[] = filtered.map((l) => ({
    id: l.id,
    name: leadName(l),
    leadType: l.leadType,
    source: l.source,
    stage: l.stage,
    priority: l.priority,
    estimatedValue: l.estimatedValue,
    routeOrMission: l.routeOrMission,
    preferredAircraftClass: l.preferredAircraftClass,
    passengerCount: l.passengerCount,
    budgetRange: l.budgetRange,
    nextFollowUpAt: l.nextFollowUpAt?.toISOString() ?? null,
    assignedUserId: l.assignedUserId,
    assignedUserName: l.assignedUser?.name ?? null,
    notes: l.notes,
    clientId: l.clientId,
    activities: l.activities.map((a) => ({
      id: a.id,
      type: a.type,
      summary: a.summary,
      at: a.createdAt.toISOString(),
    })),
  }));

  const view = searchParams.view === "table" ? "table" : "board";

  return (
    <div>
      <PageHeader
        eyebrow="Pipeline"
        title="Leads"
        description="Track every inquiry from first contact to won — across charter, jet card, fractional, management, and sales."
      />
      <ListToolbar
        searchPlaceholder="Search leads by name or route…"
        filters={[
          { param: "type", label: "Type", options: LEAD_TYPES },
          { param: "stage", label: "Stage", options: LEAD_STAGES },
          { param: "source", label: "Source", options: LEAD_SOURCES },
          { param: "priority", label: "Priority", options: PRIORITIES },
        ]}
      />
      <LeadsClient
        leads={leads}
        users={users.map((u) => ({ id: u.id, name: u.name }))}
        view={view}
        initialNew={searchParams.new === "1"}
      />
    </div>
  );
}
