import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, Pill } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewDocumentButton } from "@/components/documents/NewDocumentModal";
import { DOCUMENT_TYPES, DOCUMENT_STATUSES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { FolderOpen, FileWarning, FileX } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const [docs, clients, trips, aircraft, quotes] = await Promise.all([
    prisma.document.findMany({
      include: { linkedClient: true, linkedTrip: true, linkedAircraft: true, linkedQuote: true, uploadedBy: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.client.findMany({ orderBy: { lastName: "asc" }, select: { id: true, firstName: true, lastName: true } }),
    prisma.trip.findMany({ orderBy: { departureDateTime: "desc" }, take: 100, select: { id: true, route: true } }),
    prisma.aircraft.findMany({ orderBy: { model: "asc" }, select: { id: true, model: true, tailNumber: true } }),
    prisma.quote.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, quoteNumber: true, route: true } }),
  ]);

  const q = (params.q ?? "").toLowerCase();
  const filtered = docs.filter((d) => {
    if (q && !d.fileName.toLowerCase().includes(q)) return false;
    if (params.type && d.type !== params.type) return false;
    if (params.status && d.status !== params.status) return false;
    return true;
  });

  const expiring = docs.filter((d) => d.status === "Expiring Soon").length;
  const expired = docs.filter((d) => d.status === "Expired").length;
  const missing = docs.filter((d) => d.status === "Missing").length;

  const linkOf = (d: (typeof docs)[number]) => {
    if (d.linkedClient) return { label: `${d.linkedClient.firstName} ${d.linkedClient.lastName}`, href: `/clients/${d.linkedClientId}` };
    if (d.linkedTrip) return { label: d.linkedTrip.route, href: `/trips/${d.linkedTripId}` };
    if (d.linkedAircraft) return { label: d.linkedAircraft.model, href: `/fleet/${d.linkedAircraftId}` };
    if (d.linkedQuote) return { label: d.linkedQuote.quoteNumber, href: `/quotes/${d.linkedQuoteId}` };
    return null;
  };

  return (
    <div>
      <PageHeader
        eyebrow="Service & Ops"
        title="Documents"
        description="Agreements, IDs, manifests, compliance, and contracts — with expiration tracking."
        actions={
          <NewDocumentButton
            clients={clients.map((c) => ({ id: c.id, label: `${c.firstName} ${c.lastName}` }))}
            trips={trips.map((t) => ({ id: t.id, label: t.route }))}
            aircraft={aircraft.map((a) => ({ id: a.id, label: `${a.model} · ${a.tailNumber}` }))}
            quotes={quotes.map((qt) => ({ id: qt.id, label: `${qt.quoteNumber} · ${qt.route}` }))}
          />
        }
      />
      <p className="-mt-3 mb-5 inline-flex items-center gap-1.5 rounded-full bg-ivory-200 px-3 py-1 text-xs text-charcoal-600">
        File storage (Amazon S3) is scaffolded — records below store metadata and a mock file URL until uploads are wired.
      </p>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Documents" value={docs.length} accent="navy" icon={FolderOpen} />
        <StatCard label="Expiring Soon" value={expiring} accent="amber" icon={FileWarning} />
        <StatCard label="Expired" value={expired} accent="red" icon={FileX} />
        <StatCard label="Missing" value={missing} accent="red" />
      </div>

      <ListToolbar
        searchPlaceholder="Search documents…"
        filters={[
          { param: "type", label: "Type", options: DOCUMENT_TYPES },
          { param: "status", label: "Status", options: DOCUMENT_STATUSES },
        ]}
      />

      <div className="card overflow-hidden">
        {filtered.length === 0 ? <EmptyState icon={FolderOpen} title="No documents found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["File", "Type", "Linked To", "Status", "Expiration", "Uploaded By"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const link = linkOf(d);
                  const exp = d.expirationDate && d.expirationDate < new Date();
                  return (
                    <tr key={d.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                      <td className="px-4 py-3 font-medium text-charcoal-800">{d.fileName}</td>
                      <td className="px-4 py-3"><Pill label={d.type} /></td>
                      <td className="px-4 py-3">{link ? <Link href={link.href} className="text-navy-500 hover:underline">{link.label}</Link> : <span className="text-charcoal-600">—</span>}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                      <td className={cn("px-4 py-3", exp ? "font-medium text-rose-600" : "text-charcoal-600")}>{formatDate(d.expirationDate)}</td>
                      <td className="px-4 py-3 text-charcoal-600">{d.uploadedBy?.name ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
