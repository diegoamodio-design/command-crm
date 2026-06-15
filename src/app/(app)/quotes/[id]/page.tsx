import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { StatusBadge } from "@/components/ui/Badge";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { NoteComposer } from "@/components/ui/NoteComposer";
import { QuoteActions } from "@/components/quotes/QuoteActions";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plane, Check } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function QuoteDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await prisma.quote.findUnique({
    where: { id },
    include: {
      client: true,
      charterRequest: true,
      aircraftOptions: { orderBy: { estimatedPrice: "asc" } },
      noteLog: { include: { author: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!q) notFound();

  const clientName = q.client ? `${q.client.firstName} ${q.client.lastName}` : "—";

  return (
    <div>
      <Breadcrumb items={[{ label: "Quotes", href: "/quotes" }, { label: q.quoteNumber }]} />

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-charcoal-900">{q.quoteNumber}</h1>
            <StatusBadge status={q.status} />
          </div>
          <p className="mt-1 text-sm text-charcoal-600">
            {q.route} · {q.client ? <Link href={`/clients/${q.client.id}`} className="text-navy-500 hover:underline">{clientName}</Link> : "—"}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide text-charcoal-600">Total</div>
          <div className="font-serif text-3xl font-semibold text-charcoal-900">{formatCurrency(q.total)}</div>
        </div>
      </div>

      <div className="mb-5"><QuoteActions quoteId={q.id} status={q.status} /></div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Aircraft options */}
          <Section title="Aircraft Options" description="Select the winning aircraft for this trip.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {q.aircraftOptions.map((o) => (
                <div key={o.id} className={`rounded-xl border p-4 ${o.selected ? "border-champagne-400 bg-champagne-50/40 ring-1 ring-champagne-300" : "border-ivory-300 bg-white"}`}>
                  <div className="flex aspect-[16/9] items-center justify-center rounded-lg bg-gradient-to-br from-charcoal-800 to-navy-700">
                    <Plane className="h-8 w-8 text-champagne-300/80" />
                  </div>
                  <div className="mt-3 flex items-start justify-between">
                    <div>
                      <div className="font-semibold text-charcoal-800">{o.aircraftModel}</div>
                      <div className="text-xs text-charcoal-600">{o.category}</div>
                    </div>
                    {o.selected && <span className="inline-flex items-center gap-1 rounded-full bg-champagne-500 px-2 py-0.5 text-xs font-semibold text-charcoal-950"><Check className="h-3 w-3" />Selected</span>}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-charcoal-600">
                    <div><div className="font-semibold text-charcoal-800">{o.passengers}</div>pax</div>
                    <div><div className="font-semibold text-charcoal-800">{o.rangeNm.toLocaleString()}</div>nm</div>
                    <div><div className="font-semibold text-charcoal-800">{formatCurrency(o.estimatedPrice, { compact: true })}</div>est.</div>
                  </div>
                  {o.cabinHighlights && <p className="mt-2 line-clamp-2 text-xs text-charcoal-600">{o.cabinHighlights}</p>}
                </div>
              ))}
            </div>
          </Section>

          {/* Activity */}
          <Section title="Notes & Activity">
            <div className="mb-4"><NoteComposer quoteId={q.id} placeholder="Add an internal note about this quote…" /></div>
            <ActivityTimeline items={q.noteLog.map((n) => ({ id: n.id, type: "Note", title: n.body, author: n.author?.name, at: n.createdAt.toISOString() }))} />
          </Section>
        </div>

        {/* Cost breakdown */}
        <div className="space-y-5">
          <Section title="Cost Breakdown">
            <dl className="space-y-2.5 text-sm">
              <Row label="Estimated Flight Hours" value={`${q.estimatedFlightHours ?? "—"} hrs`} />
              <Row label="Subtotal" value={formatCurrency(q.subtotal)} />
              <Row label="Taxes & Fees" value={formatCurrency(q.taxesFees)} />
              <Row label="Concierge Add-ons" value={formatCurrency(q.conciergeAddOns)} />
              <div className="my-1 border-t border-ivory-200" />
              <Row label="Total" value={formatCurrency(q.total)} bold />
              <Row label="Internal Margin" value={`${q.margin}%`} />
            </dl>
          </Section>
          <Section title="Details">
            <Row label="Client" value={clientName} />
            <Row label="Route" value={q.route} />
            <Row label="Created" value={formatDate(q.createdAt)} />
            <Row label="Expires" value={formatDate(q.expiresAt)} />
            {q.charterRequest && <Row label="From Request" value={`${q.charterRequest.departureAirport} → ${q.charterRequest.arrivalAirport}`} />}
          </Section>
          {q.internalNotes && (
            <Section title="Internal Notes"><p className="text-sm text-charcoal-700">{q.internalNotes}</p></Section>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: React.ReactNode; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <dt className="text-charcoal-600">{label}</dt>
      <dd className={bold ? "font-serif text-lg font-semibold text-charcoal-900" : "font-medium text-charcoal-800"}>{value}</dd>
    </div>
  );
}
