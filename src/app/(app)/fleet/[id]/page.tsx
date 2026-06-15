import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { StatusBadge } from "@/components/ui/Badge";
import { NoteComposer } from "@/components/ui/NoteComposer";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { Plane, Users, Gauge, Ruler, Package, Wifi } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AircraftDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await prisma.aircraft.findUnique({
    where: { id },
    include: {
      trips: { include: { client: true }, orderBy: { departureDateTime: "desc" }, take: 8 },
      documents: true,
      owners: { include: { client: true } },
      managementAccount: { include: { relationshipManager: true } },
      noteLog: { include: { author: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!a) notFound();

  const mgmt = a.managementAccount[0];
  const now = new Date();
  const upcomingTrips = a.trips.filter((t) => t.departureDateTime >= now);

  return (
    <div>
      <Breadcrumb items={[{ label: "Fleet", href: "/fleet" }, { label: a.model }]} />

      {/* Hero */}
      <div className="card mb-5 overflow-hidden">
        <div className="relative flex h-44 items-center justify-center bg-gradient-to-br from-charcoal-900 via-navy-700 to-charcoal-800">
          <Plane className="h-16 w-16 text-champagne-300/70" />
          <div className="absolute bottom-4 left-5">
            <div className="font-serif text-2xl font-semibold text-white">{a.model}</div>
            <div className="text-sm text-champagne-200/80">{a.tailNumber} · {a.category}</div>
          </div>
          <div className="absolute right-5 top-5 flex gap-2">
            <StatusBadge status={a.availabilityStatus} />
            <StatusBadge status={a.maintenanceStatus} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-6">
          <Spec icon={Users} value={`${a.passengers}`} label="Passengers" />
          <Spec icon={Plane} value={formatNumber(a.rangeNm)} label="Range (nm)" />
          <Spec icon={Gauge} value={`${a.speedMph}`} label="Speed (mph)" />
          <Spec icon={Ruler} value={a.cabinDimensions ?? "—"} label="Cabin" />
          <Spec icon={Package} value={a.cargoCapacity ?? "—"} label="Cargo" />
          <Spec icon={Wifi} value={a.wifi ? "Yes" : "No"} label="Wi-Fi" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Section title="Amenities"><p className="text-sm text-charcoal-700">{a.amenities ?? "Standard premium configuration."}</p></Section>

          <Section title="Recent & Upcoming Trips" action={{ label: "All trips", href: "/trips" }} bodyClassName="">
            {a.trips.length === 0 ? <p className="px-5 py-6 text-center text-sm text-charcoal-600">No trips recorded.</p> : (
              <ul className="divide-y divide-ivory-100">
                {a.trips.map((t) => (
                  <li key={t.id}>
                    <Link href={`/trips/${t.id}`} className="flex items-center justify-between px-5 py-3 transition hover:bg-ivory-100/70">
                      <div>
                        <div className="text-sm font-medium text-charcoal-800">{t.route}</div>
                        <div className="text-xs text-charcoal-600">{t.client ? `${t.client.firstName} ${t.client.lastName}` : "—"} · {formatDate(t.departureDateTime, "datetime")}</div>
                      </div>
                      <StatusBadge status={t.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Maintenance Notes & Activity">
            <div className="mb-4"><NoteComposer aircraftId={a.id} placeholder="Log a maintenance or fleet note…" /></div>
            <ActivityTimeline items={a.noteLog.map((n) => ({ id: n.id, type: "Note", title: n.body, author: n.author?.name, at: n.createdAt.toISOString() }))} />
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Availability">
            <KV label="Current Status" value={<StatusBadge status={a.availabilityStatus} />} />
            <KV label="Maintenance" value={<StatusBadge status={a.maintenanceStatus} />} />
            <KV label="Next Maintenance" value={formatDate(a.nextMaintenanceDate)} />
            <KV label="Hourly Rate" value={a.hourlyRate ? formatCurrency(a.hourlyRate) : "—"} />
            <KV label="Upcoming Trips" value={`${upcomingTrips.length}`} />
          </Section>

          {a.owners.length > 0 && (
            <Section title="Ownership">
              {a.owners.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-1.5 text-sm">
                  <Link href={`/clients/${o.clientId}`} className="text-navy-600 hover:underline">{o.client.firstName} {o.client.lastName}</Link>
                  <span className="text-charcoal-600">{o.ownershipPct}%</span>
                </div>
              ))}
            </Section>
          )}

          {mgmt && (
            <Section title="Management & Revenue">
              <KV label="Status" value={<StatusBadge status={mgmt.managementStatus} />} />
              <KV label="Relationship Manager" value={mgmt.relationshipManager?.name} />
              <KV label="Monthly Utilization" value={`${mgmt.monthlyUtilization} hrs`} />
              <KV label="Charter Revenue (est.)" value={formatCurrency(mgmt.charterRevenueEstimate, { compact: true })} />
              <KV label="Next Owner Report" value={formatDate(mgmt.nextOwnerReportDate)} />
            </Section>
          )}

          <Section title="Compliance Documents">
            {a.documents.length === 0 ? <p className="text-sm text-charcoal-600">No documents on file.</p> : (
              <ul className="space-y-2 text-sm">
                {a.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between">
                    <span className="text-charcoal-700">{doc.fileName}</span>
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

function Spec({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) {
  return (
    <div className="text-center">
      <Icon className="mx-auto h-4 w-4 text-charcoal-600/60" />
      <div className="mt-1 font-serif text-base font-semibold text-charcoal-800">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-charcoal-600">{label}</div>
    </div>
  );
}

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-charcoal-600">{label}</span>
      <span className="text-sm font-medium text-charcoal-800">{value || "—"}</span>
    </div>
  );
}
