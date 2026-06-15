import Link from "next/link";
import { Plane, Users, Gauge, Wifi, Wrench } from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { formatNumber } from "@/lib/utils";

export type AircraftCardData = {
  id: string;
  model: string;
  category: string;
  tailNumber: string;
  passengers: number;
  rangeNm: number;
  speedMph: number;
  cabinDimensions: string | null;
  cargoCapacity: string | null;
  wifi: boolean;
  availabilityStatus: string;
  maintenanceStatus: string;
  isManaged: boolean;
};

export function AircraftCard({ a }: { a: AircraftCardData }) {
  return (
    <Link href={`/fleet/${a.id}`} className="card group overflow-hidden transition hover:shadow-elevated">
      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-charcoal-900 via-navy-700 to-charcoal-800">
        <Plane className="h-12 w-12 text-champagne-300/70 transition group-hover:scale-110" />
        <div className="absolute left-3 top-3"><StatusBadge status={a.availabilityStatus} /></div>
        {a.isManaged && <span className="absolute right-3 top-3 rounded-full bg-champagne-500/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-charcoal-950">Managed</span>}
        <div className="absolute bottom-3 left-3 text-champagne-100/90">
          <div className="font-serif text-lg font-semibold leading-none text-white">{a.model}</div>
          <div className="text-[11px] tracking-wide text-champagne-200/80">{a.tailNumber}</div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <Spec icon={Users} value={`${a.passengers}`} label="pax" />
          <Spec icon={Gauge} value={`${a.speedMph}`} label="mph" />
          <Spec icon={Plane} value={formatNumber(a.rangeNm)} label="nm" />
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-ivory-200 pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-charcoal-600">
            <Wrench className="h-3.5 w-3.5" />
            <StatusBadge status={a.maintenanceStatus} />
          </span>
          {a.wifi && <span className="inline-flex items-center gap-1 text-charcoal-600"><Wifi className="h-3.5 w-3.5" />Wi-Fi</span>}
        </div>
      </div>
    </Link>
  );
}

function Spec({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) {
  return (
    <div>
      <Icon className="mx-auto h-4 w-4 text-charcoal-600/60" />
      <div className="mt-1 font-serif text-lg font-semibold leading-none text-charcoal-800">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-charcoal-600">{label}</div>
    </div>
  );
}
