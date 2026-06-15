"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { CLIENT_TYPES, CLIENT_STATUSES, AIRCRAFT_CATEGORIES } from "@/lib/constants";

type Ref = { id: string; name: string };

export function NewClientButton({
  companies,
  users,
  initialOpen = false,
}: {
  companies: Ref[];
  users: Ref[];
  initialOpen?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    clientType: "Charter Client", status: "Prospect",
    homeAirport: "", preferredAircraftClass: "Mid Jet",
    companyId: "", assignedUserId: "", lifetimeValue: "",
  });

  async function submit() {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast("First and last name required", "error");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (res.ok) {
      const { client } = await res.json();
      toast("Client created");
      setOpen(false);
      router.push(`/clients/${client.id}`);
    } else {
      toast("Failed to create client", "error");
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary">
        <Plus className="h-4 w-4" /> Add Client
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Client"
        description="Create a new client record."
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button disabled={busy} onClick={submit} className="btn-primary">Create Client</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <div><span className="label">First Name *</span><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
          <div><span className="label">Last Name *</span><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
          <div><span className="label">Email</span><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><span className="label">Phone</span><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><span className="label">Client Type</span><select className="input" value={form.clientType} onChange={(e) => setForm({ ...form, clientType: e.target.value })}>{CLIENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="label">Status</span><select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{CLIENT_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="label">Home Airport</span><input className="input" value={form.homeAirport} onChange={(e) => setForm({ ...form, homeAirport: e.target.value })} placeholder="SDL" /></div>
          <div><span className="label">Preferred Aircraft</span><select className="input" value={form.preferredAircraftClass} onChange={(e) => setForm({ ...form, preferredAircraftClass: e.target.value })}>{AIRCRAFT_CATEGORIES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="label">Company</span><select className="input" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}><option value="">None</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><span className="label">Relationship Manager</span><select className="input" value={form.assignedUserId} onChange={(e) => setForm({ ...form, assignedUserId: e.target.value })}><option value="">Unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        </div>
      </Modal>
    </>
  );
}
