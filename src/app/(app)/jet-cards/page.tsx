import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Section } from "@/components/ui/Section";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { CreditCard, Clock, AlertTriangle, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function JetCardsPage() {
  const cards = await prisma.jetCardMembership.findMany({ include: { client: true }, orderBy: { hoursRemaining: "asc" } });

  const totalRemaining = cards.reduce((s, c) => s + c.hoursRemaining, 0);
  const lowHours = cards.filter((c) => c.hoursRemaining < 10);
  const renewalSoon = cards.filter((c) => c.renewalDate && c.renewalDate < new Date(Date.now() + 30 * 864e5) && c.renewalDate > new Date());
  const upsell = cards.filter((c) => c.hoursRemaining < 15 && c.tier !== "Founders");

  const alerts = [
    ...lowHours.map((c) => ({ id: c.id + "low", icon: Clock, tone: "text-rose-500", text: `${c.client.firstName} ${c.client.lastName} has ${c.hoursRemaining}h remaining`, href: `/clients/${c.clientId}` })),
    ...renewalSoon.map((c) => ({ id: c.id + "ren", icon: AlertTriangle, tone: "text-amber-500", text: `${c.client.firstName} ${c.client.lastName} renews ${formatDate(c.renewalDate)}`, href: `/clients/${c.clientId}` })),
    ...upsell.map((c) => ({ id: c.id + "up", icon: TrendingUp, tone: "text-champagne-600", text: `Upsell opportunity: ${c.client.firstName} ${c.client.lastName} (${c.tier})`, href: `/clients/${c.clientId}` })),
  ].slice(0, 8);

  return (
    <div>
      <PageHeader eyebrow="Fleet & Programs" title="Jet Cards" description="Membership tiers, hours, renewals, and upsell opportunities." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Active Members" value={cards.length} accent="navy" icon={CreditCard} />
        <StatCard label="Hours Remaining" value={Math.round(totalRemaining)} accent="gold" icon={Clock} />
        <StatCard label="Low on Hours" value={lowHours.length} accent="red" icon={AlertTriangle} />
        <StatCard label="Renewals (30d)" value={renewalSoon.length} accent="amber" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Section title="Memberships" bodyClassName="">
            {cards.length === 0 ? <EmptyState icon={CreditCard} title="No memberships" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ivory-200">
                      {["Member", "Tier", "Hours", "Rate", "Renewal", "Status"].map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map((c) => {
                      const pct = c.hoursPurchased ? (c.hoursRemaining / c.hoursPurchased) * 100 : 0;
                      return (
                        <tr key={c.id} className="border-b border-ivory-100 last:border-0 table-row-hover">
                          <td className="px-4 py-3"><Link href={`/clients/${c.clientId}`} className="font-medium text-navy-600 hover:underline">{c.client.firstName} {c.client.lastName}</Link></td>
                          <td className="px-4 py-3 text-charcoal-700">{c.tier}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-ivory-200">
                                <div className={cn("h-full rounded-full", pct < 15 ? "bg-rose-500" : pct < 35 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${Math.max(3, pct)}%` }} />
                              </div>
                              <span className="text-xs text-charcoal-600">{c.hoursRemaining}/{c.hoursPurchased}h</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-charcoal-600">{formatCurrency(c.hourlyRate)}</td>
                          <td className="px-4 py-3 text-charcoal-600">{formatDate(c.renewalDate)}</td>
                          <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        <Section title="Alerts & Opportunities" bodyClassName="px-5 py-4">
          {alerts.length === 0 ? <p className="text-sm text-charcoal-600">No alerts.</p> : (
            <ul className="space-y-3">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="flex items-start gap-2.5 text-sm hover:text-charcoal-900">
                    <a.icon className={cn("mt-0.5 h-4 w-4 shrink-0", a.tone)} />
                    <span className="text-charcoal-700">{a.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
