import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { StatusBadge, PriorityBadge, Pill } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { NoteComposer } from "@/components/ui/NoteComposer";
import { EmptyState } from "@/components/ui/EmptyState";
import { EditClientProfileModal } from "@/components/clients/EditClientProfileModal";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Phone, Mail, FileText, Route, CheckSquare, Crown, MapPin, Plane, StickyNote } from "lucide-react";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const TABS = [
  "Overview", "Travel Preferences", "Charter History", "Quotes", "Trips",
  "Jet Card", "Fractional / Ownership", "Concierge", "Documents", "Notes & Activity",
] as const;

function tabSlug(t: string) {
  return t.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
}

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-2">
      <div className="text-xs font-medium uppercase tracking-wide text-charcoal-600">{label}</div>
      <div className="mt-0.5 text-sm text-charcoal-800">{value || "—"}</div>
    </div>
  );
}

export default async function ClientProfile({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [c, companies] = await Promise.all([
    prisma.client.findUnique({
    where: { id },
    include: {
      company: true,
      assignedUser: true,
      charterRequests: { orderBy: { departureDateTime: "desc" } },
      quotes: { orderBy: { createdAt: "desc" } },
      trips: { include: { aircraft: true }, orderBy: { departureDateTime: "desc" } },
      jetCards: true,
      fractionalOpps: true,
      salesDeals: true,
      conciergeRequests: { include: { vendor: true }, orderBy: { createdAt: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      ownedAircraft: { include: { aircraft: true } },
      notes: { include: { author: true }, orderBy: { createdAt: "desc" } },
    },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!c) notFound();

  const activeTab = TABS.find((t) => tabSlug(t) === query.tab) ?? "Overview";
  const name = `${c.firstName} ${c.lastName}`;

  const tripCount = c.trips.length;
  const completedTrips = c.trips.filter((t) => t.status === "Completed").length;

  return (
    <div>
      <Breadcrumb items={[{ label: "Clients", href: "/clients" }, { label: name }]} />

      {/* Header */}
      <div className="card mb-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Avatar name={name} size="lg" />
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-semibold text-charcoal-900">{name}</h1>
                {c.status === "VIP" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-champagne-100 px-2.5 py-0.5 text-xs font-semibold text-champagne-700">
                    <Crown className="h-3.5 w-3.5" /> VIP
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Pill label={c.clientType} />
                <StatusBadge status={c.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-charcoal-600">
                {c.homeAirport && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{c.homeAirport}</span>}
                {c.preferredAircraftClass && <span className="inline-flex items-center gap-1"><Plane className="h-3.5 w-3.5" />{c.preferredAircraftClass}</span>}
                {c.assignedUser && <span className="inline-flex items-center gap-1.5"><Avatar name={c.assignedUser.name} size="sm" />{c.assignedUser.name}</span>}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-medium uppercase tracking-wide text-charcoal-600">Lifetime Value</div>
            <div className="font-serif text-3xl font-semibold text-charcoal-900">{formatCurrency(c.lifetimeValue, { compact: true })}</div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-ivory-200 pt-4">
          <a href={c.phone ? `tel:${c.phone}` : "#"} className="btn-ghost"><Phone className="h-4 w-4 text-navy-500" />Call</a>
          <a href={c.email ? `mailto:${c.email}` : "#"} className="btn-ghost"><Mail className="h-4 w-4 text-navy-500" />Email</a>
          <Link href={`/clients/${c.id}?tab=notes-activity`} className="btn-ghost"><StickyNote className="h-4 w-4 text-navy-500" />Add Note</Link>
          <Link href="/quotes?new=1" className="btn-ghost"><FileText className="h-4 w-4 text-navy-500" />Create Quote</Link>
          <Link href="/charter-requests?new=1" className="btn-ghost"><Route className="h-4 w-4 text-navy-500" />Add Trip</Link>
          <Link href="/tasks?new=1" className="btn-ghost"><CheckSquare className="h-4 w-4 text-navy-500" />Add Task</Link>
          <EditClientProfileModal
            companies={companies}
            client={{
              id: c.id,
              firstName: c.firstName,
              lastName: c.lastName,
              email: c.email ?? "",
              phone: c.phone ?? "",
              companyId: c.companyId ?? "",
              clientType: c.clientType,
              status: c.status,
              homeAirport: c.homeAirport ?? "",
              preferredAircraftClass: c.preferredAircraftClass ?? "",
              preferredContactMethod: c.preferredContactMethod ?? "",
              assistantName: c.assistantName ?? "",
              assistantEmail: c.assistantEmail ?? "",
              assistantPhone: c.assistantPhone ?? "",
              travelPreferences: c.travelPreferences ?? "",
              cateringPreferences: c.cateringPreferences ?? "",
              beveragePreferences: c.beveragePreferences ?? "",
              groundTransportPreferences: c.groundTransportPreferences ?? "",
              hotelPreferences: c.hotelPreferences ?? "",
              petTravelNotes: c.petTravelNotes ?? "",
              privacyNotes: c.privacyNotes ?? "",
              importantDates: c.importantDates ?? "",
              frequentDestinations: c.frequentDestinations ?? "",
            }}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-ivory-300">
        {TABS.map((t) => {
          const active = t === activeTab;
          const counts: Record<string, number> = {
            "Charter History": c.charterRequests.length,
            Quotes: c.quotes.length,
            Trips: c.trips.length,
            "Jet Card": c.jetCards.length,
            Concierge: c.conciergeRequests.length,
            Documents: c.documents.length,
          };
          return (
            <Link
              key={t}
              href={`/clients/${c.id}?tab=${tabSlug(t)}`}
              className={cn(
                "shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition",
                active ? "border-champagne-500 text-charcoal-900" : "border-transparent text-charcoal-600 hover:text-charcoal-800",
              )}
            >
              {t}
              {counts[t] !== undefined && <span className="ml-1.5 text-xs text-charcoal-600/60">{counts[t]}</span>}
            </Link>
          );
        })}
      </div>

      {/* Tab content */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Section title="Snapshot">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div><div className="text-xs uppercase tracking-wide text-charcoal-600">Trips</div><div className="font-serif text-2xl font-semibold">{tripCount}</div></div>
                <div><div className="text-xs uppercase tracking-wide text-charcoal-600">Completed</div><div className="font-serif text-2xl font-semibold">{completedTrips}</div></div>
                <div><div className="text-xs uppercase tracking-wide text-charcoal-600">Open Quotes</div><div className="font-serif text-2xl font-semibold">{c.quotes.filter((q) => ["Draft", "Sent", "Viewed"].includes(q.status)).length}</div></div>
                <div><div className="text-xs uppercase tracking-wide text-charcoal-600">Concierge</div><div className="font-serif text-2xl font-semibold">{c.conciergeRequests.length}</div></div>
              </div>
            </Section>
            <Section title="Contact">
              <div className="grid grid-cols-2 gap-x-6">
                <KV label="Email" value={c.email} />
                <KV label="Phone" value={c.phone} />
                <KV label="Preferred Contact" value={c.preferredContactMethod} />
                <KV label="Company / Family Office" value={c.company ? <Link href={`/companies`} className="text-navy-500 hover:underline">{c.company.name}</Link> : "Individual"} />
                <KV label="Assistant" value={c.assistantName} />
                <KV label="Assistant Email" value={c.assistantEmail} />
              </div>
            </Section>
          </div>
          <div className="space-y-5">
            <Section title="Relationship">
              <KV label="Relationship Manager" value={c.assignedUser?.name} />
              <KV label="Client Since" value={formatDate(c.createdAt, "long")} />
              <KV label="Last Contact" value={formatDate(c.lastContactAt)} />
              <KV label="Important Dates" value={c.importantDates} />
            </Section>
            <Section title="Recent Notes" action={{ label: "All", href: `/clients/${c.id}?tab=notes-activity` }}>
              {c.notes.slice(0, 3).map((n) => (
                <div key={n.id} className="border-b border-ivory-100 py-2 text-sm last:border-0">
                  <div className="text-charcoal-700">{n.body}</div>
                  <div className="mt-0.5 text-xs text-charcoal-600/70">{n.author?.name ?? "System"} · {formatDate(n.createdAt)}</div>
                </div>
              ))}
              {c.notes.length === 0 && <p className="text-sm text-charcoal-600">No notes yet.</p>}
            </Section>
          </div>
        </div>
      )}

      {activeTab === "Travel Preferences" && (
        <Section title="Travel Preferences" description="Everything the team needs to deliver a flawless trip.">
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            <KV label="Aircraft Preferences" value={c.travelPreferences} />
            <KV label="Preferred Aircraft Class" value={c.preferredAircraftClass} />
            <KV label="Catering" value={c.cateringPreferences} />
            <KV label="Beverages" value={c.beveragePreferences} />
            <KV label="Ground Transportation" value={c.groundTransportPreferences} />
            <KV label="Hotel" value={c.hotelPreferences} />
            <KV label="Pet Travel" value={c.petTravelNotes} />
            <KV label="Frequent Destinations" value={c.frequentDestinations} />
            <KV label="Assistant" value={c.assistantName ? `${c.assistantName} · ${c.assistantEmail ?? ""} ${c.assistantPhone ?? ""}` : null} />
            <KV label="Privacy / Discretion" value={c.privacyNotes} />
          </div>
        </Section>
      )}

      {activeTab === "Charter History" && (
        <Section title="Charter History" bodyClassName="">
          {c.charterRequests.length === 0 ? <EmptyState icon={Route} title="No charter requests" /> : (
            <RecordTable
              head={["Route", "Type", "Departure", "Pax", "Status"]}
              rows={c.charterRequests.map((r) => [
                `${r.departureAirport} → ${r.arrivalAirport}`, r.tripType, formatDate(r.departureDateTime), `${r.passengerCount}`, <StatusBadge key={r.id} status={r.status} />,
              ])}
            />
          )}
        </Section>
      )}

      {activeTab === "Quotes" && (
        <Section title="Quotes" bodyClassName="">
          {c.quotes.length === 0 ? <EmptyState icon={FileText} title="No quotes" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-ivory-200">{["Quote", "Route", "Total", "Status", "Expires"].map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>)}</tr></thead>
                <tbody>
                  {c.quotes.map((q) => (
                    <tr key={q.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                      <td className="px-4 py-3"><Link href={`/quotes/${q.id}`} className="font-medium text-navy-600 hover:underline">{q.quoteNumber}</Link></td>
                      <td className="px-4 py-3 text-charcoal-600">{q.route}</td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(q.total, { compact: true })}</td>
                      <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                      <td className="px-4 py-3 text-charcoal-600">{formatDate(q.expiresAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {activeTab === "Trips" && (
        <Section title="Trips" bodyClassName="">
          {c.trips.length === 0 ? <EmptyState icon={Route} title="No trips" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-ivory-200">{["Route", "Aircraft", "Departure", "Status"].map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>)}</tr></thead>
                <tbody>
                  {c.trips.map((t) => (
                    <tr key={t.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                      <td className="px-4 py-3"><Link href={`/trips/${t.id}`} className="font-medium text-navy-600 hover:underline">{t.route}</Link></td>
                      <td className="px-4 py-3 text-charcoal-600">{t.aircraft?.model ?? "TBD"}</td>
                      <td className="px-4 py-3 text-charcoal-600">{formatDate(t.departureDateTime, "datetime")}</td>
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {activeTab === "Jet Card" && (
        <Section title="Jet Card Membership">
          {c.jetCards.length === 0 ? <EmptyState title="No jet card membership" /> : c.jetCards.map((j) => (
            <div key={j.id} className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Tier" value={j.tier} />
              <KV label="Status" value={<StatusBadge status={j.status} />} />
              <KV label="Hours Remaining" value={`${j.hoursRemaining} / ${j.hoursPurchased}`} />
              <KV label="Renewal" value={formatDate(j.renewalDate)} />
              <KV label="Hourly Rate" value={formatCurrency(j.hourlyRate)} />
              <KV label="Favorite Routes" value={j.favoriteRoutes} />
            </div>
          ))}
        </Section>
      )}

      {activeTab === "Fractional / Ownership" && (
        <div className="space-y-5">
          <Section title="Owned Aircraft">
            {c.ownedAircraft.length === 0 ? <p className="text-sm text-charcoal-600">No owned aircraft on record.</p> : c.ownedAircraft.map((o) => (
              <div key={o.id} className="flex items-center justify-between border-b border-ivory-100 py-2 last:border-0">
                <div><div className="font-medium text-charcoal-800">{o.aircraft.model}</div><div className="text-xs text-charcoal-600">{o.aircraft.tailNumber} · {o.ownershipPct}% ownership</div></div>
                <Link href={`/fleet/${o.aircraft.id}`} className="text-sm text-navy-500 hover:underline">View →</Link>
              </div>
            ))}
          </Section>
          <Section title="Fractional Opportunities">
            {c.fractionalOpps.length === 0 ? <p className="text-sm text-charcoal-600">No fractional opportunities.</p> : c.fractionalOpps.map((f) => (
              <div key={f.id} className="grid grid-cols-2 gap-4 border-b border-ivory-100 py-2 last:border-0 sm:grid-cols-4">
                <KV label="Share" value={f.shareSize} />
                <KV label="Aircraft" value={f.aircraftInterest} />
                <KV label="Stage" value={<StatusBadge status={f.stage} />} />
                <KV label="Budget" value={formatCurrency(f.budget, { compact: true })} />
              </div>
            ))}
          </Section>
        </div>
      )}

      {activeTab === "Concierge" && (
        <Section title="Concierge Requests" bodyClassName="">
          {c.conciergeRequests.length === 0 ? <EmptyState title="No concierge requests" /> : (
            <RecordTable
              head={["Type", "Vendor", "Deadline", "Priority", "Status"]}
              rows={c.conciergeRequests.map((r) => [r.requestType, r.vendor?.name ?? "—", formatDate(r.deadline), <PriorityBadge key={r.id} priority={r.priority} />, <StatusBadge key={r.id + "s"} status={r.status} />])}
            />
          )}
        </Section>
      )}

      {activeTab === "Documents" && (
        <Section title="Documents" bodyClassName="">
          {c.documents.length === 0 ? <EmptyState icon={FileText} title="No documents" /> : (
            <RecordTable
              head={["File", "Type", "Status", "Expiration"]}
              rows={c.documents.map((doc) => [doc.fileName, doc.type, <StatusBadge key={doc.id} status={doc.status} />, formatDate(doc.expirationDate)])}
            />
          )}
        </Section>
      )}

      {activeTab === "Notes & Activity" && (
        <Section title="Notes & Activity">
          <div className="mb-5"><NoteComposer clientId={c.id} placeholder="Log a call, note a preference, record a conversation…" /></div>
          <ActivityTimeline items={c.notes.map((n) => ({ id: n.id, type: "Note", title: n.body, author: n.author?.name, at: n.createdAt.toISOString() }))} />
        </Section>
      )}
    </div>
  );
}

function RecordTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ivory-200">{head.map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-b border-ivory-100 last:border-0 table-row-hover">
              {cells.map((cell, j) => <td key={j} className="px-4 py-3 text-charcoal-700">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
