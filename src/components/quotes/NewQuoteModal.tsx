"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, FilePlus2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency } from "@/lib/utils";

export type CharterOption = { id: string; label: string; clientName: string; route: string };
export type FleetOption = {
  id: string;
  model: string;
  category: string;
  passengers: number;
  rangeNm: number;
  amenities: string | null;
  hourlyRate: number | null;
};

type AircraftOptionForm = {
  aircraftId: string;
  aircraftModel: string;
  category: string;
  passengers: string;
  rangeNm: string;
  cabinHighlights: string;
  estimatedPrice: string;
  selected: boolean;
};

const emptyOption = (): AircraftOptionForm => ({
  aircraftId: "", aircraftModel: "", category: "Mid Jet", passengers: "",
  rangeNm: "", cabinHighlights: "", estimatedPrice: "", selected: true,
});

export function NewQuoteButton({
  charterRequests,
  fleet,
  initialOpen = false,
}: {
  charterRequests: CharterOption[];
  fleet: FleetOption[];
  initialOpen?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);

  const [charterRequestId, setCharterRequestId] = useState("");
  const [hours, setHours] = useState("");
  const [subtotal, setSubtotal] = useState("");
  const [taxesFees, setTaxesFees] = useState("");
  const [conciergeAddOns, setConciergeAddOns] = useState("");
  const [margin, setMargin] = useState("18");
  const [expiresAt, setExpiresAt] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [options, setOptions] = useState<AircraftOptionForm[]>([emptyOption()]);

  const total = (Number(subtotal) || 0) + (Number(taxesFees) || 0) + (Number(conciergeAddOns) || 0);
  const selectedCharter = charterRequests.find((c) => c.id === charterRequestId);

  function setOption(i: number, patch: Partial<AircraftOptionForm>) {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
  }

  function chooseAircraft(i: number, aircraftId: string) {
    const ac = fleet.find((f) => f.id === aircraftId);
    if (!ac) { setOption(i, { aircraftId: "" }); return; }
    const est = ac.hourlyRate && Number(hours) ? Math.round(ac.hourlyRate * Number(hours) * 1.075) : "";
    setOption(i, {
      aircraftId,
      aircraftModel: ac.model,
      category: ac.category,
      passengers: String(ac.passengers),
      rangeNm: String(ac.rangeNm),
      cabinHighlights: ac.amenities ?? "",
      estimatedPrice: est ? String(est) : options[i].estimatedPrice,
    });
  }

  function selectOption(i: number) {
    setOptions((prev) => prev.map((o, idx) => ({ ...o, selected: idx === i })));
  }

  function reset() {
    setCharterRequestId(""); setHours(""); setSubtotal(""); setTaxesFees("");
    setConciergeAddOns(""); setMargin("18"); setExpiresAt(""); setInternalNotes("");
    setOptions([emptyOption()]);
  }

  async function submit() {
    if (!charterRequestId) return toast("Select a charter request", "error");
    if (!options.some((o) => o.aircraftModel.trim())) return toast("Add at least one aircraft option", "error");

    setBusy(true);
    const res = await fetch("/api/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        charterRequestId,
        estimatedFlightHours: hours,
        subtotal, taxesFees, conciergeAddOns, margin,
        expiresAt, internalNotes, status: "Draft",
        options: options
          .filter((o) => o.aircraftModel.trim())
          .map((o) => ({
            aircraftId: o.aircraftId || undefined,
            aircraftModel: o.aircraftModel,
            category: o.category,
            passengers: o.passengers,
            rangeNm: o.rangeNm,
            cabinHighlights: o.cabinHighlights,
            estimatedPrice: o.estimatedPrice,
            selected: o.selected,
          })),
      }),
    });
    setBusy(false);
    if (res.ok) {
      const { quote } = await res.json();
      toast("Quote created — follow-up task scheduled");
      setOpen(false);
      reset();
      router.push(`/quotes/${quote.id}`);
    } else {
      const { error } = await res.json().catch(() => ({ error: "" }));
      toast(error || "Failed to create quote", "error");
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary"><FilePlus2 className="h-4 w-4" />Create Quote</button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Quote Builder"
        description="Build a private jet quote from a charter request, with one or more aircraft options."
        size="lg"
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button disabled={busy} onClick={submit} className="btn-primary">{busy ? "Creating…" : "Create Quote"}</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <span className="label">Charter Request *</span>
            <select className="input" value={charterRequestId} onChange={(e) => setCharterRequestId(e.target.value)}>
              <option value="">Select a charter request…</option>
              {charterRequests.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            {selectedCharter && (
              <p className="mt-1 text-xs text-charcoal-600">Client: {selectedCharter.clientName} · Route: {selectedCharter.route}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div><span className="label">Est. Flight Hours</span><input type="number" step="0.5" className="input" value={hours} onChange={(e) => setHours(e.target.value)} /></div>
            <div><span className="label">Subtotal ($)</span><input type="number" className="input" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} /></div>
            <div><span className="label">Taxes & Fees ($)</span><input type="number" className="input" value={taxesFees} onChange={(e) => setTaxesFees(e.target.value)} /></div>
            <div><span className="label">Concierge ($)</span><input type="number" className="input" value={conciergeAddOns} onChange={(e) => setConciergeAddOns(e.target.value)} /></div>
            <div><span className="label">Margin (%)</span><input type="number" className="input" value={margin} onChange={(e) => setMargin(e.target.value)} /></div>
            <div><span className="label">Expires</span><input type="date" className="input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-ivory-100 px-4 py-2.5">
            <span className="text-sm font-medium text-charcoal-700">Total</span>
            <span className="font-serif text-xl font-semibold text-charcoal-900">{formatCurrency(total)}</span>
          </div>

          {/* Aircraft options */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-charcoal-800">Aircraft Options</span>
              <button type="button" onClick={() => setOptions((o) => [...o, { ...emptyOption(), selected: false }])} className="btn-subtle text-xs"><Plus className="h-3.5 w-3.5" />Add option</button>
            </div>
            <div className="space-y-3">
              {options.map((o, i) => (
                <div key={i} className="rounded-xl border border-ivory-300 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal-700">
                      <input type="radio" name="selectedOption" checked={o.selected} onChange={() => selectOption(i)} className="accent-champagne-600" />
                      Winning option
                    </label>
                    {options.length > 1 && (
                      <button type="button" onClick={() => setOptions((arr) => arr.filter((_, idx) => idx !== i))} className="text-charcoal-600/60 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="col-span-2">
                      <span className="label">Aircraft (from fleet)</span>
                      <select className="input" value={o.aircraftId} onChange={(e) => chooseAircraft(i, e.target.value)}>
                        <option value="">Custom / select aircraft…</option>
                        {fleet.map((f) => <option key={f.id} value={f.id}>{f.model} · {f.category}</option>)}
                      </select>
                    </div>
                    <div><span className="label">Model</span><input className="input" value={o.aircraftModel} onChange={(e) => setOption(i, { aircraftModel: e.target.value })} placeholder="Gulfstream G450" /></div>
                    <div><span className="label">Category</span><input className="input" value={o.category} onChange={(e) => setOption(i, { category: e.target.value })} /></div>
                    <div><span className="label">Passengers</span><input type="number" className="input" value={o.passengers} onChange={(e) => setOption(i, { passengers: e.target.value })} /></div>
                    <div><span className="label">Range (nm)</span><input type="number" className="input" value={o.rangeNm} onChange={(e) => setOption(i, { rangeNm: e.target.value })} /></div>
                    <div className="col-span-2"><span className="label">Cabin Highlights</span><input className="input" value={o.cabinHighlights} onChange={(e) => setOption(i, { cabinHighlights: e.target.value })} /></div>
                    <div className="col-span-2"><span className="label">Estimated Price ($)</span><input type="number" className="input" value={o.estimatedPrice} onChange={(e) => setOption(i, { estimatedPrice: e.target.value })} /></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div><span className="label">Internal Notes</span><textarea className="input min-h-[56px]" value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} /></div>
        </div>
      </Modal>
    </>
  );
}
