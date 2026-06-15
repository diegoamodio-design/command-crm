"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { CHARTER_TRIP_TYPES, AIRCRAFT_CATEGORIES } from "@/lib/constants";

type Ref = { id: string; name: string };

const URGENCY = ["Low", "Standard", "High", "Urgent"];

const EMPTY = {
  clientId: "",
  tripType: "Round Trip",
  departureAirport: "",
  arrivalAirport: "",
  departureDateTime: "",
  returnDateTime: "",
  passengerCount: "2",
  aircraftClassPreference: "Mid Jet",
  urgency: "Standard",
  budgetRange: "",
  assignedUserId: "",
  pets: false,
  baggageNotes: "",
  cateringNotes: "",
  groundTransportNotes: "",
  specialRequests: "",
};

export function NewCharterRequestModal({
  open,
  onClose,
  clients,
  users,
}: {
  open: boolean;
  onClose: () => void;
  clients: Ref[];
  users: Ref[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const set = (k: keyof typeof EMPTY, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (!form.clientId) return toast("Select a client", "error");
    if (!form.departureAirport.trim() || !form.arrivalAirport.trim()) return toast("Departure and arrival airports are required", "error");
    if (!form.departureDateTime) return toast("Departure date/time is required", "error");

    setBusy(true);
    const res = await fetch("/api/charter-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, status: "Intake" }),
    });
    setBusy(false);
    if (res.ok) {
      toast("Charter request created");
      setForm(EMPTY);
      onClose();
      router.refresh();
    } else {
      const { error } = await res.json().catch(() => ({ error: "" }));
      toast(error || "Failed to create charter request", "error");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Charter Request"
      description="Open a charter intake and route it through the operations workflow."
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button disabled={busy} onClick={submit} className="btn-primary">{busy ? "Creating…" : "Create Request"}</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <span className="label">Client *</span>
          <select className="input" value={form.clientId} onChange={(e) => set("clientId", e.target.value)}>
            <option value="">Select a client…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div><span className="label">Trip Type</span><select className="input" value={form.tripType} onChange={(e) => set("tripType", e.target.value)}>{CHARTER_TRIP_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><span className="label">Aircraft Class</span><select className="input" value={form.aircraftClassPreference} onChange={(e) => set("aircraftClassPreference", e.target.value)}>{AIRCRAFT_CATEGORIES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><span className="label">Departure Airport *</span><input className="input" value={form.departureAirport} onChange={(e) => set("departureAirport", e.target.value.toUpperCase())} placeholder="TEB" maxLength={4} /></div>
        <div><span className="label">Arrival Airport *</span><input className="input" value={form.arrivalAirport} onChange={(e) => set("arrivalAirport", e.target.value.toUpperCase())} placeholder="ASE" maxLength={4} /></div>
        <div><span className="label">Departure *</span><input type="datetime-local" className="input" value={form.departureDateTime} onChange={(e) => set("departureDateTime", e.target.value)} /></div>
        <div><span className="label">Return (optional)</span><input type="datetime-local" className="input" value={form.returnDateTime} onChange={(e) => set("returnDateTime", e.target.value)} /></div>
        <div><span className="label">Passengers</span><input type="number" min={1} className="input" value={form.passengerCount} onChange={(e) => set("passengerCount", e.target.value)} /></div>
        <div><span className="label">Urgency</span><select className="input" value={form.urgency} onChange={(e) => set("urgency", e.target.value)}>{URGENCY.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><span className="label">Budget Range</span><input className="input" value={form.budgetRange} onChange={(e) => set("budgetRange", e.target.value)} placeholder="$50k–100k" /></div>
        <div><span className="label">Assigned Coordinator</span><select className="input" value={form.assignedUserId} onChange={(e) => set("assignedUserId", e.target.value)}><option value="">Unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        <div className="col-span-2 flex items-center gap-2 pt-1">
          <input id="pets" type="checkbox" checked={form.pets} onChange={(e) => set("pets", e.target.checked)} className="h-4 w-4 rounded border-ivory-300 accent-navy-600" />
          <label htmlFor="pets" className="text-sm text-charcoal-700">Traveling with pets</label>
        </div>
        <div className="col-span-2"><span className="label">Baggage Notes</span><input className="input" value={form.baggageNotes} onChange={(e) => set("baggageNotes", e.target.value)} placeholder="2 checked, golf clubs" /></div>
        <div className="col-span-2"><span className="label">Catering Notes</span><input className="input" value={form.cateringNotes} onChange={(e) => set("cateringNotes", e.target.value)} /></div>
        <div className="col-span-2"><span className="label">Ground Transportation</span><input className="input" value={form.groundTransportNotes} onChange={(e) => set("groundTransportNotes", e.target.value)} /></div>
        <div className="col-span-2"><span className="label">Special Requests</span><textarea className="input min-h-[60px]" value={form.specialRequests} onChange={(e) => set("specialRequests", e.target.value)} /></div>
      </div>
    </Modal>
  );
}
