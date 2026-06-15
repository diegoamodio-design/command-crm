"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Table2, Plus, Trash2, ArrowRightLeft } from "lucide-react";
import { LEAD_STAGES, LEAD_TYPES, LEAD_SOURCES, PRIORITIES } from "@/lib/constants";
import { StatusBadge, PriorityBadge, Pill } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency, formatDate, cn } from "@/lib/utils";

export type LeadRow = {
  id: string;
  name: string;
  leadType: string;
  source: string;
  stage: string;
  priority: string;
  estimatedValue: number;
  routeOrMission: string | null;
  preferredAircraftClass: string | null;
  passengerCount: number | null;
  budgetRange: string | null;
  nextFollowUpAt: string | null;
  assignedUserId: string | null;
  assignedUserName: string | null;
  notes: string | null;
  clientId: string | null;
  activities: { id: string; type: string; summary: string; at: string }[];
};

type Ref = { id: string; name: string };

const STAGE_ACCENT: Record<string, string> = {
  "New Inquiry": "border-t-sky-400",
  Qualified: "border-t-sky-500",
  "Consultation Scheduled": "border-t-violet-400",
  "Needs Quote": "border-t-amber-400",
  "Quote Sent": "border-t-amber-500",
  Negotiating: "border-t-violet-500",
  Won: "border-t-emerald-500",
  Lost: "border-t-rose-400",
  Nurture: "border-t-charcoal-400",
};

export function LeadsClient({
  leads,
  users,
  view,
  initialNew = false,
}: {
  leads: LeadRow[];
  users: Ref[];
  view: "board" | "table";
  initialNew?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = useState<LeadRow | null>(null);
  const [showNew, setShowNew] = useState(initialNew);
  const [busy, setBusy] = useState(false);

  async function changeStage(id: string, stage: string) {
    await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    toast(`Moved to ${stage}`);
    router.refresh();
  }

  async function saveLead(id: string, data: Partial<LeadRow>) {
    setBusy(true);
    await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setBusy(false);
    toast("Lead updated");
    router.refresh();
  }

  async function deleteLead(id: string) {
    if (!confirm("Delete this lead? This cannot be undone.")) return;
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    setSelected(null);
    toast("Lead deleted", "info");
    router.refresh();
  }

  async function convert(id: string, to: string) {
    setBusy(true);
    const res = await fetch(`/api/leads/${id}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to }),
    });
    setBusy(false);
    const json = await res.json();
    if (json.redirect) {
      toast("Lead converted");
      router.push(json.redirect);
    } else {
      toast("Conversion failed", "error");
    }
  }

  const setView = (v: string) => {
    const sp = new URLSearchParams(window.location.search);
    sp.set("view", v);
    router.push(`/leads?${sp.toString()}`);
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-ivory-300 bg-white p-0.5">
          <button onClick={() => setView("board")} className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition", view === "board" ? "bg-navy-600 text-white" : "text-charcoal-600 hover:bg-ivory-100")}>
            <LayoutGrid className="h-4 w-4" /> Board
          </button>
          <button onClick={() => setView("table")} className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition", view === "table" ? "bg-navy-600 text-white" : "text-charcoal-600 hover:bg-ivory-100")}>
            <Table2 className="h-4 w-4" /> Table
          </button>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Lead
        </button>
      </div>

      {leads.length === 0 ? (
        <div className="card">
          <EmptyState title="No leads match your filters" description="Try clearing filters or create a new lead." action={<button onClick={() => setShowNew(true)} className="btn-primary"><Plus className="h-4 w-4" />New Lead</button>} />
        </div>
      ) : view === "board" ? (
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          {LEAD_STAGES.map((stage) => {
            const items = leads.filter((l) => l.stage === stage);
            const total = items.reduce((s, l) => s + l.estimatedValue, 0);
            return (
              <div key={stage} className="flex w-72 shrink-0 flex-col">
                <div className="mb-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-charcoal-800">{stage}</span>
                    <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-600">{items.length}</span>
                  </div>
                  <span className="text-xs text-charcoal-600">{formatCurrency(total, { compact: true })}</span>
                </div>
                <div className="space-y-2">
                  {items.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => setSelected(l)}
                      className={cn("cursor-pointer rounded-xl border border-ivory-300 border-t-2 bg-white p-3 shadow-card transition hover:shadow-elevated", STAGE_ACCENT[stage])}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-charcoal-800">{l.name}</span>
                        <PriorityBadge priority={l.priority} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Pill label={l.leadType} />
                        {l.preferredAircraftClass && <Pill label={l.preferredAircraftClass} />}
                      </div>
                      {l.routeOrMission && <div className="mt-2 text-xs text-charcoal-600">{l.routeOrMission}</div>}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-semibold text-navy-600">{formatCurrency(l.estimatedValue, { compact: true })}</span>
                        {l.assignedUserName && <Avatar name={l.assignedUserName} size="sm" />}
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-ivory-200 pt-2 text-[11px] text-charcoal-600">
                        <span>{l.source}</span>
                        <span>{l.nextFollowUpAt ? `Follow-up ${formatDate(l.nextFollowUpAt)}` : "No follow-up"}</span>
                      </div>
                      <select
                        value={stage}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => changeStage(l.id, e.target.value)}
                        className="mt-2 w-full rounded-md border border-ivory-300 bg-ivory-50 px-2 py-1 text-xs text-charcoal-700 outline-none focus:border-navy-300"
                      >
                        {LEAD_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  ))}
                  {items.length === 0 && <div className="rounded-xl border border-dashed border-ivory-300 py-6 text-center text-xs text-charcoal-600/60">Empty</div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-200">
                  {["Lead", "Type", "Stage", "Value", "Route", "Source", "Owner", "Priority", "Follow-up"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} onClick={() => setSelected(l)} className="cursor-pointer border-b border-ivory-100 last:border-0 table-row-hover">
                    <td className="px-4 py-3 font-medium text-charcoal-800">{l.name}</td>
                    <td className="px-4 py-3"><Pill label={l.leadType} /></td>
                    <td className="px-4 py-3"><StatusBadge status={l.stage} /></td>
                    <td className="px-4 py-3 font-semibold text-charcoal-800">{formatCurrency(l.estimatedValue, { compact: true })}</td>
                    <td className="px-4 py-3 text-charcoal-600">{l.routeOrMission ?? "—"}</td>
                    <td className="px-4 py-3 text-charcoal-600">{l.source}</td>
                    <td className="px-4 py-3">{l.assignedUserName ? <Avatar name={l.assignedUserName} size="sm" /> : "—"}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={l.priority} /></td>
                    <td className="px-4 py-3 text-charcoal-600">{l.nextFollowUpAt ? formatDate(l.nextFollowUpAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail drawer */}
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ""}
        subtitle={selected ? `${selected.leadType} · ${selected.source}` : ""}
        footer={
          selected && (
            <>
              <button onClick={() => deleteLead(selected.id)} className="btn-subtle text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" />Delete</button>
              <button onClick={() => setSelected(null)} className="btn-ghost">Close</button>
            </>
          )
        }
      >
        {selected && (
          <LeadDetail key={selected.id} lead={selected} users={users} busy={busy} onSave={saveLead} onConvert={convert} />
        )}
      </Drawer>

      {/* New lead modal */}
      <NewLeadModal open={showNew} onClose={() => setShowNew(false)} users={users} />
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
    </div>
  );
}

function LeadDetail({
  lead,
  users,
  busy,
  onSave,
  onConvert,
}: {
  lead: LeadRow;
  users: Ref[];
  busy: boolean;
  onSave: (id: string, data: Partial<LeadRow>) => void;
  onConvert: (id: string, to: string) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState(lead);
  const [note, setNote] = useState("");

  async function addNote() {
    if (!note.trim()) return;
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: note, leadId: lead.id }),
    });
    setNote("");
    toast("Note added");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Stage">
          <select className="input" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
            {LEAD_STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Priority">
          <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {PRIORITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Est. Value ($)">
          <input className="input" type="number" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })} />
        </Field>
        <Field label="Owner">
          <select className="input" value={form.assignedUserId ?? ""} onChange={(e) => setForm({ ...form, assignedUserId: e.target.value })}>
            <option value="">Unassigned</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </Field>
        <Field label="Route / Mission">
          <input className="input" value={form.routeOrMission ?? ""} onChange={(e) => setForm({ ...form, routeOrMission: e.target.value })} />
        </Field>
        <Field label="Next Follow-up">
          <input className="input" type="date" value={form.nextFollowUpAt ? form.nextFollowUpAt.slice(0, 10) : ""} onChange={(e) => setForm({ ...form, nextFollowUpAt: e.target.value })} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea className="input min-h-[64px]" value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>
      <button disabled={busy} onClick={() => onSave(lead.id, form)} className="btn-primary w-full">Save changes</button>

      <div className="rounded-xl border border-ivory-300 bg-ivory-50 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-charcoal-600">Convert lead</div>
        <div className="grid grid-cols-2 gap-2">
          <button disabled={busy} onClick={() => onConvert(lead.id, "client")} className="btn-ghost text-xs"><ArrowRightLeft className="h-3.5 w-3.5" />To Client</button>
          <button disabled={busy} onClick={() => onConvert(lead.id, "charter")} className="btn-ghost text-xs"><ArrowRightLeft className="h-3.5 w-3.5" />To Charter</button>
          <button disabled={busy} onClick={() => onConvert(lead.id, "sales")} className="btn-ghost text-xs"><ArrowRightLeft className="h-3.5 w-3.5" />To Sales Deal</button>
          <button disabled={busy} onClick={() => onConvert(lead.id, "fractional")} className="btn-ghost text-xs"><ArrowRightLeft className="h-3.5 w-3.5" />To Fractional</button>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-charcoal-800">Activity</div>
        <div className="mb-3 flex gap-2">
          <input className="input" placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} />
          <button onClick={addNote} className="btn-gold shrink-0">Add</button>
        </div>
        <ActivityTimeline items={lead.activities.map((a) => ({ id: a.id, type: a.type, title: a.summary, at: a.at }))} />
      </div>
    </div>
  );
}

function NewLeadModal({ open, onClose, users }: { open: boolean; onClose: () => void; users: Ref[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    contactName: "",
    leadType: "Charter",
    source: "Website",
    stage: "New Inquiry",
    priority: "Medium",
    estimatedValue: "",
    routeOrMission: "",
    assignedUserId: "",
    notes: "",
  });

  async function submit() {
    if (!form.contactName.trim()) {
      toast("Contact name is required", "error");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (res.ok) {
      toast("Lead created — follow-up task generated");
      onClose();
      router.refresh();
    } else {
      toast("Failed to create lead", "error");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Lead"
      description="Create a lead. A follow-up task is generated automatically."
      footer={
        <>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button disabled={busy} onClick={submit} className="btn-primary">Create Lead</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <span className="label">Contact Name *</span>
          <input className="input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} placeholder="e.g. James Whitmore" />
        </div>
        <div>
          <span className="label">Lead Type</span>
          <select className="input" value={form.leadType} onChange={(e) => setForm({ ...form, leadType: e.target.value })}>{LEAD_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <div>
          <span className="label">Source</span>
          <select className="input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{LEAD_SOURCES.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <div>
          <span className="label">Priority</span>
          <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <div>
          <span className="label">Est. Value ($)</span>
          <input className="input" type="number" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })} placeholder="50000" />
        </div>
        <div className="col-span-2">
          <span className="label">Route / Mission</span>
          <input className="input" value={form.routeOrMission} onChange={(e) => setForm({ ...form, routeOrMission: e.target.value })} placeholder="TEB → ASE" />
        </div>
        <div className="col-span-2">
          <span className="label">Assign To</span>
          <select className="input" value={form.assignedUserId} onChange={(e) => setForm({ ...form, assignedUserId: e.target.value })}>
            <option value="">Unassigned</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>
    </Modal>
  );
}
