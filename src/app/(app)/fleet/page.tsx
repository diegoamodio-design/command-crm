import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { StatCard } from "@/components/ui/StatCard";
import { AircraftCard } from "@/components/ui/AircraftCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { AIRCRAFT_CATEGORIES, AIRCRAFT_AVAILABILITY } from "@/lib/constants";
import { Plane, CheckCircle2, Wrench } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | undefined>;

export default async function FleetPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const aircraft = await prisma.aircraft.findMany({ orderBy: { model: "asc" } });
  const q = (params.q ?? "").toLowerCase();
  const filtered = aircraft.filter((a) => {
    if (q && !a.model.toLowerCase().includes(q) && !a.tailNumber.toLowerCase().includes(q)) return false;
    if (params.category && a.category !== params.category) return false;
    if (params.availability && a.availabilityStatus !== params.availability) return false;
    return true;
  });

  const available = aircraft.filter((a) => a.availabilityStatus === "Available").length;
  const maintenance = aircraft.filter((a) => a.availabilityStatus === "Maintenance" || a.maintenanceStatus === "Overdue").length;

  return (
    <div>
      <PageHeader eyebrow="Fleet & Programs" title="Fleet" description="The Legacy fleet — light jets to ultra-long-range, owned and managed." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Aircraft" value={aircraft.length} accent="navy" icon={Plane} />
        <StatCard label="Available Now" value={available} accent="green" icon={CheckCircle2} />
        <StatCard label="In / Due Maintenance" value={maintenance} accent="amber" icon={Wrench} />
        <StatCard label="Categories" value={new Set(aircraft.map((a) => a.category)).size} accent="gold" />
      </div>

      <ListToolbar
        searchPlaceholder="Search by model or tail number…"
        filters={[
          { param: "category", label: "Category", options: AIRCRAFT_CATEGORIES },
          { param: "availability", label: "Status", options: AIRCRAFT_AVAILABILITY },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={Plane} title="No aircraft match your filters" /></div>
      ) : (
        <div className="space-y-7">
          {AIRCRAFT_CATEGORIES.map((cat) => {
            const inCat = filtered.filter((a) => a.category === cat);
            if (inCat.length === 0) return null;
            return (
              <div key={cat}>
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="text-base font-semibold text-charcoal-900">{cat}</h2>
                  <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-600">{inCat.length}</span>
                  <span className="h-px flex-1 bg-ivory-300" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {inCat.map((a) => (
                    <AircraftCard key={a.id} a={{ ...a }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
