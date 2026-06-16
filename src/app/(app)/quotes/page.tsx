import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewQuoteButton } from "@/components/quotes/NewQuoteModal";
import { QUOTE_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { sumMoney, toNumber } from "@/lib/money";
import { FileText } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

export default async function QuotesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const [quotes, charterRequests, fleet] = await Promise.all([
    prisma.quote.findMany({ include: { client: true, aircraftOptions: true }, orderBy: { createdAt: "desc" } }),
    prisma.charterRequest.findMany({
      where: { status: { notIn: ["Completed", "Cancelled"] } },
      include: { client: true },
      orderBy: { departureDateTime: "asc" },
    }),
    prisma.aircraft.findMany({ orderBy: { model: "asc" }, select: { id: true, model: true, category: true, passengers: true, rangeNm: true, amenities: true, hourlyRate: true } }),
  ]);

  const q = (params.q ?? "").toLowerCase();
  const filtered = quotes.filter((qt) => {
    const name = qt.client ? `${qt.client.firstName} ${qt.client.lastName}`.toLowerCase() : "";
    if (q && !name.includes(q) && !qt.route.toLowerCase().includes(q) && !qt.quoteNumber.toLowerCase().includes(q)) return false;
    if (params.status && qt.status !== params.status) return false;
    return true;
  });

  const open = quotes.filter((qt) => ["Draft", "Sent", "Viewed"].includes(qt.status));
  const awaiting = quotes.filter((qt) => ["Sent", "Viewed"].includes(qt.status));
  const decided = quotes.filter((qt) => ["Approved", "Declined"].includes(qt.status));
  const winRate = decided.length ? Math.round((decided.filter((qt) => qt.status === "Approved").length / decided.length) * 100) : 0;
  const openValue = sumMoney(open.map((qt) => qt.total));

  const charterOptions = charterRequests.map((c) => {
    const clientName = c.client ? `${c.client.firstName} ${c.client.lastName}` : "—";
    const route = c.tripType === "Round Trip"
      ? `${c.departureAirport} → ${c.arrivalAirport} → ${c.departureAirport}`
      : `${c.departureAirport} → ${c.arrivalAirport}`;
    return { id: c.id, clientName, route, label: `${c.departureAirport} → ${c.arrivalAirport} · ${clientName} · ${c.status}` };
  });
  const fleetOptions = fleet.map((a) => ({
    ...a,
    hourlyRate: a.hourlyRate === null ? null : toNumber(a.hourlyRate),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Charter"
        title="Quotes"
        description="Build, send, and track private jet quotes with multiple aircraft options."
        actions={<NewQuoteButton charterRequests={charterOptions} fleet={fleetOptions} initialOpen={params.new === "1"} />}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open Quotes" value={open.length} accent="gold" icon={FileText} />
        <StatCard label="Awaiting Approval" value={awaiting.length} accent="amber" />
        <StatCard label="Open Value" value={formatCurrency(openValue, { compact: true })} accent="navy" />
        <StatCard label="Win Rate" value={`${winRate}%`} accent="green" />
      </div>

      <ListToolbar searchPlaceholder="Search quotes by #, client, route…" filters={[{ param: "status", label: "Status", options: QUOTE_STATUSES }]} />

      <div className="card overflow-hidden">
        {filtered.length === 0 ? <EmptyState icon={FileText} title="No quotes found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["Quote", "Client", "Route", "Options", "Total", "Margin", "Status", "Expires"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((qt) => {
                  const expired = qt.expiresAt && qt.expiresAt < new Date() && !["Approved", "Declined"].includes(qt.status);
                  return (
                    <tr key={qt.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                      <td className="px-4 py-3"><Link href={`/quotes/${qt.id}`} className="font-semibold text-navy-600 hover:underline">{qt.quoteNumber}</Link></td>
                      <td className="px-4 py-3">{qt.client ? `${qt.client.firstName} ${qt.client.lastName}` : "—"}</td>
                      <td className="px-4 py-3 text-charcoal-600">{qt.route}</td>
                      <td className="px-4 py-3 text-charcoal-600">{qt.aircraftOptions.length}</td>
                      <td className="px-4 py-3 font-semibold text-charcoal-800">{formatCurrency(qt.total, { compact: true })}</td>
                      <td className="px-4 py-3 text-charcoal-600">{toNumber(qt.margin)}%</td>
                      <td className="px-4 py-3"><StatusBadge status={qt.status} /></td>
                      <td className={cn("px-4 py-3", expired ? "font-medium text-rose-600" : "text-charcoal-600")}>{formatDate(qt.expiresAt)}</td>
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
