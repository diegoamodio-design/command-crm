"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users, Dog, FileText, Route as RouteIcon } from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewCharterRequestModal } from "./NewCharterRequestModal";
import { useToast } from "@/components/ui/Toast";
import { CHARTER_STATUSES, AIRCRAFT_CATEGORIES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";

const WORKFLOW = ["Intake", "Aircraft Match", "Quote", "Contract Payment", "Concierge", "Flight Ready", "Completed"];
const URGENCY = ["Low", "Standard", "High", "Urgent"];

export type CharterRow = {
  id: string;
  clientId: string | null;
  clientName: string | null;
  assignedUserName: string | null;
  tripType: string;
  departureAirport: string;
  arrivalAirport: string;
  departureDateTime: string;
  returnDateTime: string | null;
  passengerCount: number;
  aircraftClassPreference: string | null;
  budgetRange: string | null;
  urgency: string | null;
  status: string;
  pets: boolean;
  baggageNotes: string | null;
  cateringNotes: string | null;
  groundTransportNotes: string | null;
  specialRequests: string | null;
  quotes: { id: string; quoteNumber: string; status: string }[];
  trips: { id: string; route: string; status: string }[];
};

type Ref = { id: string; name: string };

function MiniProgress({ status }: { status: string }) {
  const idx = WORKFLOW.indexOf(status);
  if (status === "Cancelled") return <span className="text-xs text-charcoal-600">Cancelled</span>;
  return (
    <div className="flex items-center gap-1">
      {WORKFLOW.map((_, i) => (
        <span key={i} className={cn("h-1.5 w-4 rounded-full", i <= idx ? "bg-navy-500" : "bg-ivory-300")} />
      ))}
    </div>
  );
}

export function CharterRequestsClient({
  requests,
  clients,
  users,
  initialNew = false,
}: {
  requests: CharterRow[];
  clients: Ref[];
  users: Ref[];
  initialNew?: boolean;
}) {
  const [showNew, setShowNew] = useState(initialNew);
  const [selected, setSelected] = useState<CharterRow | null>(null);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-charcoal-600">{requests.length} request{requests.length === 1 ? "" : "s"}</span>
        <button onClick={() => setShowNew(true)} className="btn-primary"><Plus className="h-4 w-4" />New Request</button>
      </div>

      <div className="card overflow-hidden">
        {requests.length === 0 ? (
          <EmptyState icon={RouteIcon} title="No charter requests found" description="Create a request to start the operations workflow." action={<button onClick={() => setShowNew(true)} className="btn-primary"><Plus className="h-4 w-4" />New Request</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["Route", "Client", "Departure", "Pax", "Class", "Workflow", "Status", "Coordinator"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} onClick={() => setSelected(r)} className="cursor-pointer border-b border-ivory-100 last:border-0 table-row-hover">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-medium text-charcoal-800">
                        {r.departureAirport} → {r.arrivalAirport}
                        {r.pets && <Dog className="h-3.5 w-3.5 text-charcoal-600" />}
                      </div>
                      <div className="text-xs text-charcoal-600">{r.tripType}{r.urgency === "Urgent" ? " · Urgent" : ""}</div>
                    </td>
                    <td className="px-4 py-3 text-charcoal-700">{r.clientName ?? "—"}</td>
                    <td className="px-4 py-3 text-charcoal-600">{formatDate(r.departureDateTime, "datetime")}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1 text-charcoal-700"><Users className="h-3.5 w-3.5" />{r.passengerCount}</span></td>
                    <td className="px-4 py-3 text-charcoal-600">{r.aircraftClassPreference ?? "—"}</td>
                    <td className="px-4 py-3"><MiniProgress status={r.status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3">{r.assignedUserName ? <Avatar name={r.assignedUserName} size="sm" /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.departureAirport} → ${selected.arrivalAirport}` : ""}
        subtitle={selected ? `${selected.tripType} · ${selected.clientName ?? "—"}` : ""}
      >
        {selected && <CharterDetail key={selected.id} request={selected} users={users} onClose={() => setSelected(null)} />}
      </Drawer>

      <NewCharterRequestModal open={showNew} onClose={() => setShowNew(false)} clients={clients} users={users} />
    </>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-1.5">
      <div className="text-xs font-medium uppercase tracking-wide text-charcoal-600">{label}</div>
      <div className="mt-0.5 text-sm text-charcoal-800">{value || "—"}</div>
    </div>
  );
}

function CharterDetail({ request, users, onClose }: { request: CharterRow; users: Ref[]; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    status: request.status,
    urgency: request.urgency ?? "Standard",
    aircraftClassPreference: request.aircraftClassPreference ?? "",
    budgetRange: request.budgetRange ?? "",
    baggageNotes: request.baggageNotes ?? "",
    cateringNotes: request.cateringNotes ?? "",
    groundTransportNotes: request.groundTransportNotes ?? "",
    specialRequests: request.specialRequests ?? "",
  });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setBusy(true);
    const res = await fetch(`/api/charter-requests/${request.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (res.ok) { toast("Charter request updated"); router.refresh(); }
    else toast("Failed to update request", "error");
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-ivory-300 bg-ivory-50 p-3">
        <MiniProgress status={form.status} />
      </div>

      {/* Read-only operational detail */}
      <div className="grid grid-cols-2 gap-x-5">
        <Field label="Client" value={request.clientId ? <Link href={`/clients/${request.clientId}`} className="text-navy-600 hover:underline" onClick={onClose}>{request.clientName}</Link> : request.clientName} />
        <Field label="Coordinator" value={request.assignedUserName} />
        <Field label="Trip Type" value={request.tripType} />
        <Field label="Passengers" value={request.passengerCount} />
        <Field label="Departure" value={formatDate(request.departureDateTime, "datetime")} />
        <Field label="Return" value={request.returnDateTime ? formatDate(request.returnDateTime, "datetime") : "One way"} />
        <Field label="Pets" value={request.pets ? "Yes" : "No"} />
        <Field label="Budget" value={request.budgetRange} />
      </div>

      {(request.quotes.length > 0 || request.trips.length > 0) && (
        <div className="rounded-xl border border-ivory-300 p-3">
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-charcoal-600">Related</div>
          {request.quotes.map((q) => (
            <Link key={q.id} href={`/quotes/${q.id}`} onClick={onClose} className="flex items-center justify-between py-1 text-sm hover:text-charcoal-900">
              <span className="inline-flex items-center gap-1.5 text-navy-600"><FileText className="h-3.5 w-3.5" />{q.quoteNumber}</span>
              <StatusBadge status={q.status} />
            </Link>
          ))}
          {request.trips.map((t) => (
            <Link key={t.id} href={`/trips/${t.id}`} onClick={onClose} className="flex items-center justify-between py-1 text-sm hover:text-charcoal-900">
              <span className="inline-flex items-center gap-1.5 text-navy-600"><RouteIcon className="h-3.5 w-3.5" />{t.route}</span>
              <StatusBadge status={t.status} />
            </Link>
          ))}
          {request.quotes.length === 0 && request.trips.length === 0 && <p className="text-sm text-charcoal-600">No quote or trip yet.</p>}
        </div>
      )}

      {/* Editable status + key notes */}
      <div className="space-y-3 border-t border-ivory-200 pt-4">
        <div className="text-sm font-semibold text-charcoal-800">Update</div>
        <div className="grid grid-cols-2 gap-3">
          <div><span className="label">Status</span><select className="input" value={form.status} onChange={(e) => set("status", e.target.value)}>{CHARTER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><span className="label">Urgency</span><select className="input" value={form.urgency} onChange={(e) => set("urgency", e.target.value)}>{URGENCY.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="col-span-2"><span className="label">Aircraft Class</span><select className="input" value={form.aircraftClassPreference} onChange={(e) => set("aircraftClassPreference", e.target.value)}><option value="">—</option>{AIRCRAFT_CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div><span className="label">Baggage Notes</span><input className="input" value={form.baggageNotes} onChange={(e) => set("baggageNotes", e.target.value)} /></div>
        <div><span className="label">Catering Notes</span><input className="input" value={form.cateringNotes} onChange={(e) => set("cateringNotes", e.target.value)} /></div>
        <div><span className="label">Ground Transportation</span><input className="input" value={form.groundTransportNotes} onChange={(e) => set("groundTransportNotes", e.target.value)} /></div>
        <div><span className="label">Special Requests</span><textarea className="input min-h-[60px]" value={form.specialRequests} onChange={(e) => set("specialRequests", e.target.value)} /></div>
        <button disabled={busy} onClick={save} className="btn-primary w-full">{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </div>
  );
}
