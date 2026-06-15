"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { CLIENT_TYPES, CLIENT_STATUSES, AIRCRAFT_CATEGORIES } from "@/lib/constants";

type Ref = { id: string; name: string };

export type EditableClient = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyId: string;
  clientType: string;
  status: string;
  homeAirport: string;
  preferredAircraftClass: string;
  preferredContactMethod: string;
  assistantName: string;
  assistantEmail: string;
  assistantPhone: string;
  travelPreferences: string;
  cateringPreferences: string;
  beveragePreferences: string;
  groundTransportPreferences: string;
  hotelPreferences: string;
  petTravelNotes: string;
  privacyNotes: string;
  importantDates: string;
  frequentDestinations: string;
};

const CONTACT_METHODS = ["Email", "Phone", "Text", "Assistant"];

export function EditClientProfileModal({ client, companies }: { client: EditableClient; companies: Ref[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(client);
  const set = (k: keyof EditableClient, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (!form.firstName.trim() || !form.lastName.trim()) return toast("First and last name are required", "error");
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return toast("Enter a valid email", "error");

    setBusy(true);
    const { id, ...payload } = form;
    const res = await fetch(`/api/clients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (res.ok) { toast("Client profile updated"); setOpen(false); router.refresh(); }
    else toast("Failed to update client", "error");
  }

  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-champagne-600">{title}</div>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </div>
  );
  const T = ({ label, k, full, placeholder }: { label: string; k: keyof EditableClient; full?: boolean; placeholder?: string }) => (
    <div className={full ? "col-span-2" : ""}>
      <span className="label">{label}</span>
      <input className="input" value={form[k]} onChange={(e) => set(k, e.target.value)} placeholder={placeholder} />
    </div>
  );

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-ghost"><Pencil className="h-4 w-4 text-navy-500" />Edit Profile</button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Client Profile"
        description="Keep the private aviation client file precise — preferences drive every trip."
        size="lg"
        footer={
          <>
            <button onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button disabled={busy} onClick={submit} className="btn-primary">{busy ? "Saving…" : "Save Profile"}</button>
          </>
        }
      >
        <div className="space-y-5">
          <Group title="Identity">
            <T label="First Name *" k="firstName" />
            <T label="Last Name *" k="lastName" />
            <T label="Email" k="email" />
            <T label="Phone" k="phone" />
          </Group>

          <Group title="Classification">
            <div><span className="label">Client Type</span><select className="input" value={form.clientType} onChange={(e) => set("clientType", e.target.value)}>{CLIENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><span className="label">Status</span><select className="input" value={form.status} onChange={(e) => set("status", e.target.value)}>{CLIENT_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><span className="label">Company / Family Office</span><select className="input" value={form.companyId} onChange={(e) => set("companyId", e.target.value)}><option value="">Individual</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><span className="label">Preferred Contact</span><select className="input" value={form.preferredContactMethod} onChange={(e) => set("preferredContactMethod", e.target.value)}><option value="">—</option>{CONTACT_METHODS.map((t) => <option key={t}>{t}</option>)}</select></div>
            <T label="Home Airport" k="homeAirport" placeholder="SDL" />
            <div><span className="label">Preferred Aircraft</span><select className="input" value={form.preferredAircraftClass} onChange={(e) => set("preferredAircraftClass", e.target.value)}><option value="">—</option>{AIRCRAFT_CATEGORIES.map((t) => <option key={t}>{t}</option>)}</select></div>
          </Group>

          <Group title="Assistant">
            <T label="Assistant Name" k="assistantName" />
            <T label="Assistant Email" k="assistantEmail" />
            <T label="Assistant Phone" k="assistantPhone" />
          </Group>

          <Group title="Travel Preferences">
            <T label="Aircraft / Cabin Preferences" k="travelPreferences" full />
            <T label="Catering" k="cateringPreferences" />
            <T label="Beverages" k="beveragePreferences" />
            <T label="Ground Transportation" k="groundTransportPreferences" />
            <T label="Hotel" k="hotelPreferences" />
            <T label="Pet Travel" k="petTravelNotes" full />
            <T label="Frequent Destinations" k="frequentDestinations" full />
          </Group>

          <Group title="Discretion">
            <T label="Privacy / Discretion Notes" k="privacyNotes" full />
            <T label="Important Dates" k="importantDates" full placeholder="Anniversary 6/14; Spouse birthday 3/2" />
          </Group>
        </div>
      </Modal>
    </>
  );
}
