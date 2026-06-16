import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge, Pill } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { NewClientButton } from "@/components/clients/NewClientButton";
import { CLIENT_TYPES, CLIENT_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { toNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

const SAVED_VIEWS = [
  { label: "All Clients", params: {} },
  { label: "VIP Clients", params: { status: "VIP" } },
  { label: "Jet Card Members", params: { type: "Jet Card Member" } },
  { label: "Aircraft Owners", params: { type: "Aircraft Owner" } },
  { label: "Charter Clients", params: { type: "Charter Client" } },
  { label: "Fractional Prospects", params: { type: "Fractional Prospect" } },
  { label: "Aircraft Sales Prospects", params: { type: "Aircraft Sales Prospect" } },
  { label: "Needs Follow-Up", params: { followup: "due" } },
];

type Row = {
  id: string;
  name: string;
  company: string | null;
  clientType: string;
  status: string;
  homeAirport: string | null;
  preferredAircraftClass: string | null;
  lastContactAt: Date | null;
  nextFollowUpAt: Date | null;
  lifetimeValue: number;
  manager: string | null;
};

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const [clientsRaw, companies, users] = await Promise.all([
    prisma.client.findMany({ include: { company: true, assignedUser: true }, orderBy: { lastName: "asc" } }),
    prisma.company.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const q = (params.q ?? "").toLowerCase();
  const now = new Date();
  const filtered = clientsRaw.filter((c) => {
    const name = `${c.firstName} ${c.lastName}`.toLowerCase();
    if (q && !name.includes(q) && !(c.company?.name ?? "").toLowerCase().includes(q) && !(c.homeAirport ?? "").toLowerCase().includes(q)) return false;
    if (params.type && c.clientType !== params.type) return false;
    if (params.status && c.status !== params.status) return false;
    if (params.followup === "due" && !(c.nextFollowUpAt && c.nextFollowUpAt < now)) return false;
    return true;
  });

  const rows: Row[] = filtered.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
    company: c.company?.name ?? null,
    clientType: c.clientType,
    status: c.status,
    homeAirport: c.homeAirport,
    preferredAircraftClass: c.preferredAircraftClass,
    lastContactAt: c.lastContactAt,
    nextFollowUpAt: c.nextFollowUpAt,
    lifetimeValue: toNumber(c.lifetimeValue),
    manager: c.assignedUser?.name ?? null,
  }));

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Client",
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar name={r.name} size="md" />
          <div>
            <div className="font-medium text-charcoal-800">{r.name}</div>
            <div className="text-xs text-charcoal-600">{r.company ?? "Individual"}</div>
          </div>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (r) => <Pill label={r.clientType} /> },
    { key: "home", header: "Home", render: (r) => <span className="font-medium text-charcoal-700">{r.homeAirport ?? "—"}</span> },
    { key: "pref", header: "Preferred", render: (r) => <span className="text-charcoal-600">{r.preferredAircraftClass ?? "—"}</span> },
    { key: "last", header: "Last Contact", render: (r) => <span className="text-charcoal-600">{formatDate(r.lastContactAt)}</span> },
    {
      key: "next",
      header: "Next Follow-up",
      render: (r) => (
        <span className={cn(r.nextFollowUpAt && r.nextFollowUpAt < now ? "font-medium text-rose-600" : "text-charcoal-600")}>
          {formatDate(r.nextFollowUpAt)}
        </span>
      ),
    },
    { key: "ltv", header: "LTV", align: "right", render: (r) => <span className="font-semibold text-charcoal-800">{formatCurrency(r.lifetimeValue, { compact: true })}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  const activeView = JSON.stringify({
    status: params.status,
    type: params.type,
    followup: params.followup,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Pipeline"
        title="Clients"
        description="Owners, members, and prospects — every relationship in one discreet place."
        actions={<NewClientButton companies={companies.map((c) => ({ id: c.id, name: c.name }))} users={users.map((u) => ({ id: u.id, name: u.name }))} initialOpen={params.new === "1"} />}
      />

      {/* Saved views */}
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {SAVED_VIEWS.map((v) => {
          const sp = new URLSearchParams(v.params as Record<string, string>);
          const isActive = JSON.stringify({ status: v.params["status" as keyof typeof v.params], type: v.params["type" as keyof typeof v.params], followup: v.params["followup" as keyof typeof v.params] }) === activeView;
          return (
            <Link
              key={v.label}
              href={`/clients${sp.toString() ? `?${sp.toString()}` : ""}`}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                isActive ? "border-navy-600 bg-navy-600 text-white" : "border-ivory-300 bg-white text-charcoal-700 hover:bg-ivory-100",
              )}
            >
              {v.label}
            </Link>
          );
        })}
      </div>

      <ListToolbar
        searchPlaceholder="Search clients, companies, airports…"
        filters={[
          { param: "type", label: "Type", options: CLIENT_TYPES },
          { param: "status", label: "Status", options: CLIENT_STATUSES },
        ]}
      />

      <div className="card overflow-hidden">
        <div className="border-b border-ivory-200 px-5 py-3 text-sm text-charcoal-600">
          {rows.length} client{rows.length === 1 ? "" : "s"}
        </div>
        <DataTable columns={columns} rows={rows} rowHref={(r) => `/clients/${r.id}`} empty={{ title: "No clients found", description: "Adjust filters or add a client." }} />
      </div>
    </div>
  );
}
