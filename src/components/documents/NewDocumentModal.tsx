"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Info } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { DOCUMENT_TYPES, DOCUMENT_STATUSES } from "@/lib/constants";

type Ref = { id: string; label: string };

const EMPTY = {
  fileName: "",
  type: "Agreement",
  status: "Current",
  linkedClientId: "",
  linkedTripId: "",
  linkedAircraftId: "",
  linkedQuoteId: "",
  expirationDate: "",
};

export function NewDocumentButton({
  clients,
  trips,
  aircraft,
  quotes,
}: {
  clients: Ref[];
  trips: Ref[];
  aircraft: Ref[];
  quotes: Ref[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (!form.fileName.trim()) return toast("File name is required", "error");
    setBusy(true);
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (res.ok) { toast("Document record added (metadata only)"); setForm(EMPTY); setOpen(false); router.refresh(); }
    else toast("Failed to add document record", "error");
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary"><Upload className="h-4 w-4" />Add Document Record</button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Document Record"
        description="Record document metadata and link it to a record."
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button disabled={busy} onClick={submit} className="btn-primary">{busy ? "Saving…" : "Add Record"}</button>
          </>
        }
      >
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-navy-100 bg-navy-50/50 px-3 py-2 text-xs text-navy-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong>Metadata only.</strong> Real file upload/download via Amazon S3 is scaffolded for a later pass — this saves the record with a mock file URL.</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><span className="label">File Name *</span><input className="input" value={form.fileName} onChange={(e) => set("fileName", e.target.value)} placeholder="Charter_Agreement_2026.pdf" /></div>
          <div><span className="label">Type</span><select className="input" value={form.type} onChange={(e) => set("type", e.target.value)}>{DOCUMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="label">Status</span><select className="input" value={form.status} onChange={(e) => set("status", e.target.value)}>{DOCUMENT_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="label">Link Client</span><select className="input" value={form.linkedClientId} onChange={(e) => set("linkedClientId", e.target.value)}><option value="">None</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          <div><span className="label">Link Trip</span><select className="input" value={form.linkedTripId} onChange={(e) => set("linkedTripId", e.target.value)}><option value="">None</option>{trips.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
          <div><span className="label">Link Aircraft</span><select className="input" value={form.linkedAircraftId} onChange={(e) => set("linkedAircraftId", e.target.value)}><option value="">None</option>{aircraft.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
          <div><span className="label">Link Quote</span><select className="input" value={form.linkedQuoteId} onChange={(e) => set("linkedQuoteId", e.target.value)}><option value="">None</option>{quotes.map((qt) => <option key={qt.id} value={qt.id}>{qt.label}</option>)}</select></div>
          <div className="col-span-2"><span className="label">Expiration Date (optional)</span><input type="date" className="input" value={form.expirationDate} onChange={(e) => set("expirationDate", e.target.value)} /></div>
        </div>
      </Modal>
    </>
  );
}
