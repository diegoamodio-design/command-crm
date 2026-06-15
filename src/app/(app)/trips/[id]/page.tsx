import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { StatusBadge, PriorityBadge, Pill } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { NoteComposer } from "@/components/ui/NoteComposer";
import { TripStatusControls, TripChecklist } from "@/components/trips/TripOpsPanel";
import { formatDate } from "@/lib/utils";
import { Plane, User, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TripDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await prisma.trip.findUnique({
    where: { id },
    include: {
      client: true,
      aircraft: true,
      quote: true,
      assignedCoordinator: true,
      passengers: true,
      checklistItems: { orderBy: { order: "asc" } },
      conciergeRequests: { include: { vendor: true } },
      documents: true,
      noteLog: { include: { author: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!t) notFound();

  const clientName = t.client ? `${t.client.firstName} ${t.client.lastName}` : "—";

  return (
    <div>
      <Breadcrumb items={[{ label: "Trips", href: "/trips" }, { label: t.route }]} />

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-charcoal-900">{t.route}</h1>
            <StatusBadge status={t.status} />
          </div>
          <p className="mt-1 text-sm text-charcoal-600">
            {t.client ? <Link href={`/clients/${t.client.id}`} className="text-navy-500 hover:underline">{clientName}</Link> : "—"} · {formatDate(t.departureDateTime, "datetime")}
          </p>
        </div>
        {t.assignedCoordinator && (
          <div className="flex items-center gap-2 text-sm text-charcoal-600">
            <Avatar name={t.assignedCoordinator.name} size="sm" /> {t.assignedCoordinator.name}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Itinerary */}
          <Section title="Itinerary">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Info label="Departure" value={t.departureAirport} />
              <Info label="Arrival" value={t.arrivalAirport} />
              <Info label="Depart" value={formatDate(t.departureDateTime, "datetime")} />
              <Info label="Return" value={t.returnDateTime ? formatDate(t.returnDateTime, "datetime") : "One way"} />
            </div>
            {t.aircraft && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-ivory-300 bg-ivory-50 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-600 text-champagne-300"><Plane className="h-5 w-5" /></div>
                <div>
                  <Link href={`/fleet/${t.aircraft.id}`} className="font-medium text-charcoal-800 hover:underline">{t.aircraft.model}</Link>
                  <div className="text-xs text-charcoal-600">{t.aircraft.tailNumber} · {t.aircraft.category} · {t.aircraft.passengers} pax</div>
                </div>
              </div>
            )}
          </Section>

          {/* Passenger manifest */}
          <Section title="Passenger Manifest" description={`${t.passengers.length} on manifest`}>
            {t.passengers.length === 0 ? <p className="text-sm text-charcoal-600">No passengers added.</p> : (
              <ul className="divide-y divide-ivory-100">
                {t.passengers.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ivory-200 text-charcoal-600"><User className="h-3.5 w-3.5" /></span>
                      <span className="text-sm font-medium text-charcoal-800">{p.name}</span>
                      <Pill label={p.type} />
                    </div>
                    <span className={`text-xs font-medium ${p.documentOk ? "text-emerald-600" : "text-amber-600"}`}>{p.documentOk ? "Docs verified" : "Docs pending"}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* Concierge */}
          {t.conciergeRequests.length > 0 && (
            <Section title="Concierge & Lifestyle">
              <ul className="divide-y divide-ivory-100">
                {t.conciergeRequests.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2.5">
                    <div><span className="text-sm font-medium text-charcoal-800">{c.requestType}</span><span className="ml-2 text-xs text-charcoal-600">{c.vendor?.name ?? "Vendor TBD"}</span></div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Activity */}
          <Section title="Notes & Activity">
            <div className="mb-4"><NoteComposer tripId={t.id} placeholder="Log a trip update…" /></div>
            <ActivityTimeline items={t.noteLog.map((n) => ({ id: n.id, type: "Note", title: n.body, author: n.author?.name, at: n.createdAt.toISOString() }))} />
          </Section>
        </div>

        {/* Ops sidebar */}
        <div className="space-y-5">
          <Section title="Operations Status"><TripStatusControls tripId={t.id} status={t.status} services={{ crewStatus: t.crewStatus, cateringStatus: t.cateringStatus, groundTransportStatus: t.groundTransportStatus, documentStatus: t.documentStatus, paymentStatus: t.paymentStatus }} /></Section>
          <Section title="Trip Checklist"><TripChecklist tripId={t.id} items={t.checklistItems.map((i) => ({ id: i.id, label: i.label, completed: i.completed }))} /></Section>
          <Section title="Documents">
            {t.documents.length === 0 ? <p className="text-sm text-charcoal-600">No documents linked.</p> : (
              <ul className="space-y-2">
                {t.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 text-charcoal-700"><FileText className="h-3.5 w-3.5 text-charcoal-500" />{doc.fileName}</span>
                    <StatusBadge status={doc.status} />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-charcoal-600">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-charcoal-800">{value}</div>
    </div>
  );
}
