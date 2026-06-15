import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Pill } from "@/components/ui/Badge";
import { COMPANY_TYPES } from "@/lib/constants";
import { Building2, Globe } from "lucide-react";

export const dynamic = "force-dynamic";

type Row = { id: string; name: string; type: string; website: string | null; phone: string | null; clients: number };
type SearchParams = Record<string, string | undefined>;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const companies = await prisma.company.findMany({ include: { _count: { select: { clients: true } } }, orderBy: { name: "asc" } });
  const q = (params.q ?? "").toLowerCase();
  const rows: Row[] = companies
    .filter((c) => (!q || c.name.toLowerCase().includes(q)) && (!params.type || c.type === params.type))
    .map((c) => ({ id: c.id, name: c.name, type: c.type, website: c.website, phone: c.phone, clients: c._count.clients }));

  const columns: Column<Row>[] = [
    {
      key: "name", header: "Company", render: (r) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-600"><Building2 className="h-4 w-4" /></div>
          <span className="font-medium text-charcoal-800">{r.name}</span>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (r) => <Pill label={r.type} /> },
    { key: "clients", header: "Clients", align: "right", render: (r) => <span className="font-semibold text-charcoal-800">{r.clients}</span> },
    { key: "phone", header: "Phone", render: (r) => <span className="text-charcoal-600">{r.phone ?? "—"}</span> },
    { key: "web", header: "Website", render: (r) => r.website ? <a href={r.website} target="_blank" className="inline-flex items-center gap-1 text-navy-500 hover:underline" rel="noreferrer"><Globe className="h-3.5 w-3.5" />Visit</a> : "—" },
  ];

  return (
    <div>
      <PageHeader eyebrow="Pipeline" title="Companies & Family Offices" description="Businesses, family offices, broker partners, vendors, and owner entities." />
      <ListToolbar searchPlaceholder="Search companies…" filters={[{ param: "type", label: "Type", options: COMPANY_TYPES }]} />
      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={rows} empty={{ title: "No companies found" }} />
      </div>
    </div>
  );
}
