import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Section } from "@/components/ui/Section";
import { RevenueAreaChart, SimpleBarChart, DonutChart } from "@/components/charts/Charts";
import { formatCurrency } from "@/lib/utils";
import { trailingMonths } from "@/lib/dates";
import { LEAD_STAGES } from "@/lib/constants";
import { sumMoney, toNumber } from "@/lib/money";
import { DollarSign, TrendingUp, Target, FileCheck } from "lucide-react";

export const dynamic = "force-dynamic";

const OPEN_LEAD = ["New Inquiry", "Qualified", "Consultation Scheduled", "Needs Quote", "Quote Sent", "Negotiating"];

export default async function ReportsPage() {
  const months = trailingMonths(6);
  const [paidInvoices, leads, quotes, jetCards, concierge, clients, mgmt, sales, aircraft, trips, users, tasks] = await Promise.all([
    prisma.invoice.findMany({ where: { status: "Paid", issuedAt: { gte: months[0].start } }, select: { amount: true, issuedAt: true, description: true } }),
    prisma.lead.findMany({ select: { stage: true, estimatedValue: true } }),
    prisma.quote.findMany({ select: { status: true, total: true } }),
    prisma.jetCardMembership.aggregate({ _sum: { hoursPurchased: true, hoursUsed: true } }),
    prisma.conciergeRequest.groupBy({ by: ["requestType"], _count: true }),
    prisma.client.findMany({ select: { clientType: true, lifetimeValue: true, firstName: true, lastName: true, id: true } }),
    prisma.aircraftManagementAccount.aggregate({ _sum: { charterRevenueEstimate: true } }),
    prisma.aircraftSalesDeal.findMany({ select: { stage: true, budgetOrAskingPrice: true } }),
    prisma.aircraft.findMany({ include: { _count: { select: { trips: true } } } }),
    prisma.trip.count(),
    prisma.user.findMany({ where: { active: true } }),
    prisma.task.findMany({ select: { status: true, dueDate: true, assignedUserId: true } }),
  ]);

  // Revenue
  const revenueByMonth = months.map((m) => ({ label: m.label, value: paidInvoices.filter((i) => i.issuedAt && i.issuedAt >= m.start && i.issuedAt <= m.end).reduce((s, i) => s + toNumber(i.amount), 0) }));
  const totalRevenue = sumMoney(paidInvoices.map((i) => i.amount));
  const charterRevenue = sumMoney(paidInvoices.filter((i) => i.description?.includes("Charter")).map((i) => i.amount));

  // Conversion / win rates
  const decidedLeads = leads.filter((l) => ["Won", "Lost"].includes(l.stage));
  const leadConversion = decidedLeads.length ? Math.round((decidedLeads.filter((l) => l.stage === "Won").length / decidedLeads.length) * 100) : 0;
  const decidedQuotes = quotes.filter((q) => ["Approved", "Declined"].includes(q.status));
  const quoteWinRate = decidedQuotes.length ? Math.round((decidedQuotes.filter((q) => q.status === "Approved").length / decidedQuotes.length) * 100) : 0;
  const approvedQuotes = quotes.filter((q) => q.status === "Approved");
  const avgDeal = approvedQuotes.length ? sumMoney(approvedQuotes.map((q) => q.total)) / approvedQuotes.length : 0;

  // Pipeline
  const pipelineValue = sumMoney(leads.filter((l) => OPEN_LEAD.includes(l.stage)).map((l) => l.estimatedValue)) + sumMoney(quotes.filter((q) => ["Draft", "Sent", "Viewed"].includes(q.status)).map((q) => q.total));
  const pipelineByStage = LEAD_STAGES.filter((s) => !["Won", "Lost"].includes(s)).map((stage) => ({ label: stage.replace(" Scheduled", "").replace("New ", ""), value: sumMoney(leads.filter((l) => l.stage === stage).map((l) => l.estimatedValue)) }));
  const salesPipeline = sumMoney(sales.filter((d) => d.stage !== "Delivery Post Sale").map((d) => d.budgetOrAskingPrice));

  // Segments
  const segmentMap = new Map<string, number>();
  clients.forEach((c) => segmentMap.set(c.clientType, (segmentMap.get(c.clientType) ?? 0) + 1));
  const segments = [...segmentMap.entries()].map(([label, value]) => ({ label, value }));

  // Concierge volume
  const conciergeVolume = concierge.map((c) => ({ label: c.requestType.split(" ")[0], value: c._count })).sort((a, b) => b.value - a.value).slice(0, 8);

  // Aircraft utilization (trips per aircraft, top 8)
  const utilization = aircraft.map((a) => ({ label: a.model.replace("Gulfstream ", "G").replace("Citation ", ""), value: a._count.trips })).sort((a, b) => b.value - a.value).slice(0, 8);

  // Overdue tasks by user
  const now = new Date();
  const overdueByUser = users.map((u) => ({ label: u.name.split(" ")[0], value: tasks.filter((t) => t.assignedUserId === u.id && t.dueDate && t.dueDate < now && ["Open", "In Progress"].includes(t.status)).length })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);

  // Top clients
  const topClients = [...clients].sort((a, b) => toNumber(b.lifetimeValue) - toNumber(a.lifetimeValue)).slice(0, 8);

  const jetSold = jetCards._sum.hoursPurchased ?? 0;
  const jetUsed = jetCards._sum.hoursUsed ?? 0;

  return (
    <div>
      <PageHeader eyebrow="Insight" title="Executive Reports" description="Revenue, pipeline, conversion, utilization, and team performance — the health of the business." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Revenue (6 mo)" value={formatCurrency(totalRevenue, { compact: true })} accent="green" icon={DollarSign} />
        <StatCard label="Pipeline Value" value={formatCurrency(pipelineValue, { compact: true })} accent="gold" icon={TrendingUp} />
        <StatCard label="Lead Conversion" value={`${leadConversion}%`} accent="navy" icon={Target} />
        <StatCard label="Quote Win Rate" value={`${quoteWinRate}%`} accent="navy" icon={FileCheck} />
        <StatCard label="Avg Deal Size" value={formatCurrency(avgDeal, { compact: true })} accent="gold" />
        <StatCard label="Mgmt Revenue" value={formatCurrency(mgmt._sum.charterRevenueEstimate ?? 0, { compact: true })} accent="green" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Section title="Monthly Revenue" description="Paid invoices, trailing 6 months" className="lg:col-span-2"><RevenueAreaChart data={revenueByMonth} /></Section>
        <Section title="Client Segments"><DonutChart data={segments} /></Section>

        <Section title="Pipeline by Stage" description="Open lead value" className="lg:col-span-2"><SimpleBarChart data={pipelineByStage} money color="#1f2b42" /></Section>
        <Section title="Concierge Volume"><DonutChart data={conciergeVolume} /></Section>

        <Section title="Aircraft Utilization" description="Trips per aircraft"><SimpleBarChart data={utilization} color="#bd8f38" /></Section>
        <Section title="Overdue Tasks by Team Member">{overdueByUser.length ? <SimpleBarChart data={overdueByUser} color="#e11d48" /> : <p className="py-8 text-center text-sm text-charcoal-600">No overdue tasks 🎉</p>}</Section>

        <Section title="Programs at a Glance">
          <dl className="space-y-3 text-sm">
            <Row label="Jet Card Hours Sold" value={Math.round(jetSold).toLocaleString()} />
            <Row label="Jet Card Hours Used" value={Math.round(jetUsed).toLocaleString()} />
            <Row label="Charter Revenue (6 mo)" value={formatCurrency(charterRevenue, { compact: true })} />
            <Row label="Aircraft Sales Pipeline" value={formatCurrency(salesPipeline, { compact: true })} />
            <Row label="Total Trips" value={`${trips}`} />
          </dl>
        </Section>

        <Section title="Top Accounts by Lifetime Value" className="lg:col-span-2" bodyClassName="">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-ivory-200"><th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">Client</th><th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-charcoal-600">Segment</th><th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-charcoal-600">LTV</th></tr></thead>
            <tbody>
              {topClients.map((c) => (
                <tr key={c.id} className="border-b border-ivory-100 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-charcoal-800">{c.firstName} {c.lastName}</td>
                  <td className="px-4 py-2.5 text-charcoal-600">{c.clientType}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-charcoal-800">{formatCurrency(c.lifetimeValue, { compact: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-ivory-100 py-1.5 last:border-0">
      <dt className="text-charcoal-600">{label}</dt>
      <dd className="font-semibold text-charcoal-800">{value}</dd>
    </div>
  );
}
