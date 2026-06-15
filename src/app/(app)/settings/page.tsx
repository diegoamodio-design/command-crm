import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Avatar } from "@/components/ui/Avatar";
import { Pill } from "@/components/ui/Badge";
import { LEAD_SOURCES, AIRCRAFT_CATEGORIES, DOCUMENT_TYPES, USER_ROLES } from "@/lib/constants";
import { Check, Zap } from "lucide-react";

export const dynamic = "force-dynamic";

const AUTOMATIONS = [
  "When a new lead is created, automatically create a follow-up task.",
  "When a quote is created, automatically create a quote follow-up task due in 2 days.",
  "When a quote is approved, allow one-click conversion to a trip.",
  "When a trip is created, automatically generate checklist tasks.",
  "When jet card hours remaining are below 10, create a low-hours alert.",
  "When a jet card renewal is within 30 days, create a renewal alert.",
  "When aircraft maintenance is due within 14 days, create a maintenance reminder.",
  "When a document is expired or expiring soon, create a document alert.",
  "When a trip is completed, create a post-flight follow-up task.",
  "When an owner report is due, create a reminder task.",
];

const QUOTE_TEMPLATES = ["Standard Charter Quote", "VIP Concierge Package", "Multi-City Itinerary", "Empty-Leg Offer"];

export default async function SettingsPage() {
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <PageHeader eyebrow="Insight" title="Settings" description="Team, reference data, automation rules, and branding for Legacy Command CRM." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Users & roles */}
        <Section title="Users & Roles" className="lg:col-span-2" bodyClassName="">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-ivory-200">{["User", "Email", "Role", "Status"].map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>)}</tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-ivory-100 last:border-0">
                  <td className="px-4 py-2.5"><div className="flex items-center gap-2.5"><Avatar name={u.name} size="sm" /><div><div className="font-medium text-charcoal-800">{u.name}</div><div className="text-xs text-charcoal-600">{u.title}</div></div></div></td>
                  <td className="px-4 py-2.5 text-charcoal-600">{u.email}</td>
                  <td className="px-4 py-2.5"><Pill label={u.role} /></td>
                  <td className="px-4 py-2.5"><span className={u.active ? "text-emerald-600" : "text-charcoal-600"}>{u.active ? "Active" : "Inactive"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* Roles */}
        <Section title="Roles">
          <div className="flex flex-wrap gap-2">
            {USER_ROLES.map((r) => <Pill key={r} label={r} />)}
          </div>
        </Section>

        {/* Automation rules */}
        <Section title="Task Automation Rules" description="Active workflow automations" className="lg:col-span-2">
          <ul className="space-y-2">
            {AUTOMATIONS.map((a, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Zap className="h-3 w-3" /></span>
                <span className="text-charcoal-700">{a}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Branding */}
        <Section title="Branding">
          <div className="mb-3 text-sm font-medium text-charcoal-800">Legacy Command CRM</div>
          <div className="grid grid-cols-4 gap-2">
            {[
              ["Charcoal", "bg-charcoal-900"],
              ["Ivory", "bg-ivory-200 border border-ivory-300"],
              ["Navy", "bg-navy-600"],
              ["Champagne", "bg-champagne-500"],
            ].map(([label, cls]) => (
              <div key={label} className="text-center">
                <div className={`h-12 rounded-lg ${cls}`} />
                <div className="mt-1 text-[11px] text-charcoal-600">{label}</div>
              </div>
            ))}
          </div>
        </Section>

        {/* Lead sources */}
        <Section title="Lead Sources"><div className="flex flex-wrap gap-2">{LEAD_SOURCES.map((s) => <Pill key={s} label={s} />)}</div></Section>
        {/* Aircraft categories */}
        <Section title="Aircraft Categories"><div className="flex flex-wrap gap-2">{AIRCRAFT_CATEGORIES.map((s) => <Pill key={s} label={s} />)}</div></Section>
        {/* Document categories */}
        <Section title="Document Categories"><div className="flex flex-wrap gap-2">{DOCUMENT_TYPES.map((s) => <Pill key={s} label={s} />)}</div></Section>

        {/* Quote templates */}
        <Section title="Quote Templates">
          <ul className="space-y-1.5">
            {QUOTE_TEMPLATES.map((t) => <li key={t} className="flex items-center gap-2 text-sm text-charcoal-700"><Check className="h-4 w-4 text-navy-500" />{t}</li>)}
          </ul>
        </Section>

        {/* Notification settings */}
        <Section title="Notification Settings">
          <ul className="space-y-2.5">
            {["Email alerts for VIP activity", "Quote expiration reminders", "Maintenance due alerts", "Jet card low-hours alerts", "Daily owner report digest"].map((n, i) => (
              <li key={n} className="flex items-center justify-between text-sm">
                <span className="text-charcoal-700">{n}</span>
                <span className={`h-5 w-9 rounded-full p-0.5 ${i % 4 === 3 ? "bg-ivory-300" : "bg-navy-600"}`}><span className={`block h-4 w-4 rounded-full bg-white transition ${i % 4 === 3 ? "" : "translate-x-4"}`} /></span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
