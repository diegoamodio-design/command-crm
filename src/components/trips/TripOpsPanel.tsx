"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { TRIP_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type ChecklistItem = { id: string; label: string; completed: boolean };

const SERVICE_OPTIONS = ["Pending", "Assigned", "Confirmed"];
const PAYMENT_OPTIONS = ["Pending", "Deposit", "Paid"];
const DOC_OPTIONS = ["Missing", "Current"];

export function TripStatusControls({
  tripId,
  status,
  services,
}: {
  tripId: string;
  status: string;
  services: { crewStatus: string | null; cateringStatus: string | null; groundTransportStatus: string | null; documentStatus: string | null; paymentStatus: string | null };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function patch(field: string, value: string, label: string) {
    setBusy(true);
    await fetch(`/api/trips/${tripId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    setBusy(false);
    toast(`${label} updated`);
    router.refresh();
  }

  const Select = ({ label, field, value, options }: { label: string; field: string; value: string | null; options: string[] }) => (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-charcoal-700">{label}</span>
      <select
        disabled={busy}
        value={value ?? options[0]}
        onChange={(e) => patch(field, e.target.value, label)}
        className="rounded-lg border border-ivory-300 bg-white px-2.5 py-1.5 text-sm text-charcoal-700 outline-none focus:border-navy-300"
      >
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div>
      <div className="mb-3">
        <span className="label">Trip Status</span>
        <select disabled={busy} value={status} onChange={(e) => patch("status", e.target.value, "Status")} className="input">
          {TRIP_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="divide-y divide-ivory-100">
        <Select label="Crew" field="crewStatus" value={services.crewStatus} options={SERVICE_OPTIONS} />
        <Select label="Catering" field="cateringStatus" value={services.cateringStatus} options={SERVICE_OPTIONS} />
        <Select label="Ground Transport" field="groundTransportStatus" value={services.groundTransportStatus} options={SERVICE_OPTIONS} />
        <Select label="Documents" field="documentStatus" value={services.documentStatus} options={DOC_OPTIONS} />
        <Select label="Payment" field="paymentStatus" value={services.paymentStatus} options={PAYMENT_OPTIONS} />
      </div>
    </div>
  );
}

export function TripChecklist({ tripId, items }: { tripId: string; items: ChecklistItem[] }) {
  const router = useRouter();
  const [local, setLocal] = useState(items);

  async function toggle(id: string, completed: boolean) {
    setLocal((arr) => arr.map((i) => (i.id === id ? { ...i, completed } : i)));
    await fetch(`/api/checklist/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    router.refresh();
  }

  const done = local.filter((i) => i.completed).length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm text-charcoal-600">{done} of {local.length} complete</span>
        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-ivory-200">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${local.length ? (done / local.length) * 100 : 0}%` }} />
        </div>
      </div>
      <ul className="space-y-1">
        {local.map((i) => (
          <li key={i.id}>
            <button
              onClick={() => toggle(i.id, !i.completed)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-ivory-100"
            >
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-md border transition", i.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-ivory-300 bg-white")}>
                {i.completed && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className={cn("text-sm", i.completed ? "text-charcoal-600/60 line-through" : "text-charcoal-800")}>{i.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
