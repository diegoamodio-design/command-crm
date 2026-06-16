import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Section } from "@/components/ui/Section";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { RevenueAreaChart } from "@/components/charts/Charts";
import { formatCurrency, formatNumber, formatDate, relativeDate, cn } from "@/lib/utils";
import { todayRange, weekAgo, thisMonthRange, trailingMonths } from "@/lib/dates";
import { sumMoney, toNumber } from "@/lib/money";
import {
  Target,
  PlaneTakeoff,
  FileText,
  ClipboardCheck,
  Route,
  Crown,
  Plane,
  Wrench,
  Timer,
  Bell,
  DollarSign,
  TrendingUp,
  CalendarClock,
  AlertTriangle,
  UserPlus,
  FilePlus2,
  CalendarPlus,
  ArrowRight,
} from "lucide-react";

const ACTIVE_CHARTER = ["Intake", "Aircraft Match", "Quote", "Contract Payment", "Concierge", "Flight Ready"];
const OPEN_QUOTE = ["Draft", "Sent", "Viewed"];
const OPEN_LEAD = ["New Inquiry", "Qualified", "Consultation Scheduled", "Needs Quote", "Quote Sent", "Negotiating"];

export const dynamic = "force-dynamic";

async function getData() {
  const now = new Date();
  const { start: todayStart, end: todayEnd } = todayRange();
  const { start: monthStart, end: monthEnd } = thisMonthRange();
  const months = trailingMonths(6);

  const [
    newLeads,
    activeCharters,
    openQuotes,
    awaitingApproval,
    upcomingTrips,
    vipClients,
    vipNeedFollowup,
    aircraftAvailable,
    aircraftMaintenance,
    jetCardAgg,
    ownerAlerts,
    paidThisMonth,
    leadPipeline,
    openQuoteValue,
    tasksDueToday,
    overdueTasks,
    paidInvoices,
    todaySchedule,
    charterList,
    quoteList,
    tripList,
    availabilityGroups,
    priorityTasks,
    recentNotes,
    alerts,
  ] = await Promise.all([
    prisma.lead.count({ where: { createdAt: { gte: weekAgo() } } }),
    prisma.charterRequest.count({ where: { status: { in: ACTIVE_CHARTER } } }),
    prisma.quote.count({ where: { status: { in: OPEN_QUOTE } } }),
    prisma.quote.count({ where: { status: { in: ["Sent", "Viewed"] } } }),
    prisma.trip.count({ where: { departureDateTime: { gte: now }, status: { notIn: ["Cancelled", "Completed"] } } }),
    prisma.client.count({ where: { status: "VIP" } }),
    prisma.client.count({ where: { status: "VIP", nextFollowUpAt: { lt: now } } }),
    prisma.aircraft.count({ where: { availabilityStatus: "Available" } }),
    prisma.aircraft.count({ where: { OR: [{ availabilityStatus: "Maintenance" }, { maintenanceStatus: "Overdue" }] } }),
    prisma.jetCardMembership.aggregate({ _sum: { hoursRemaining: true } }),
    prisma.aircraftManagementAccount.count({ where: { OR: [{ nextOwnerReportDate: { lte: new Date(now.getTime() + 7 * 864e5) } }, { openTasksCount: { gt: 0 } }] } }),
    prisma.invoice.aggregate({ _sum: { amount: true }, where: { status: "Paid", issuedAt: { gte: monthStart, lte: monthEnd } } }),
    prisma.lead.aggregate({ _sum: { estimatedValue: true }, where: { stage: { in: OPEN_LEAD } } }),
    prisma.quote.aggregate({ _sum: { total: true }, where: { status: { in: OPEN_QUOTE } } }),
    prisma.task.count({ where: { dueDate: { gte: todayStart, lte: todayEnd }, status: { in: ["Open", "In Progress"] } } }),
    prisma.task.count({ where: { dueDate: { lt: todayStart }, status: { in: ["Open", "In Progress"] } } }),
    prisma.invoice.findMany({ where: { status: "Paid", issuedAt: { gte: months[0].start } }, select: { amount: true, issuedAt: true } }),
    prisma.calendarEvent.findMany({ where: { startAt: { gte: todayStart, lte: todayEnd } }, orderBy: { startAt: "asc" }, take: 6 }),
    prisma.charterRequest.findMany({ where: { status: { in: ACTIVE_CHARTER } }, include: { client: true, assignedUser: true }, orderBy: { departureDateTime: "asc" }, take: 6 }),
    prisma.quote.findMany({ where: { status: { in: OPEN_QUOTE } }, include: { client: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.trip.findMany({ where: { departureDateTime: { gte: now }, status: { notIn: ["Cancelled"] } }, include: { client: true, aircraft: true }, orderBy: { departureDateTime: "asc" }, take: 6 }),
    prisma.aircraft.groupBy({ by: ["availabilityStatus"], _count: true }),
    prisma.task.findMany({ where: { priority: { in: ["High", "VIP"] }, status: { in: ["Open", "In Progress"] } }, include: { assignedUser: true, relatedClient: true }, orderBy: { dueDate: "asc" }, take: 6 }),
    prisma.note.findMany({ where: { clientId: { not: null } }, include: { client: true, author: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.notification.findMany({ where: { type: { in: ["alert", "reminder"] } }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  // bucket paid invoices into months
  const revenueByMonth = months.map((m) => ({
    label: m.label,
    value: paidInvoices
      .filter((inv) => inv.issuedAt && inv.issuedAt >= m.start && inv.issuedAt <= m.end)
      .reduce((s, inv) => s + toNumber(inv.amount), 0),
  }));

  const pipelineValue = sumMoney([leadPipeline._sum.estimatedValue, openQuoteValue._sum.total]);

  return {
    stats: {
      newLeads,
      activeCharters,
      openQuotes,
      awaitingApproval,
      upcomingTrips,
      vipClients,
      vipNeedFollowup,
      aircraftAvailable,
      aircraftMaintenance,
      jetCardHours: jetCardAgg._sum.hoursRemaining ?? 0,
      ownerAlerts,
      monthlyRevenue: toNumber(paidThisMonth._sum.amount),
      pipelineValue,
      tasksDueToday,
      overdueTasks,
    },
    revenueByMonth,
    todaySchedule,
    charterList,
    quoteList,
    tripList,
    availabilityGroups,
    priorityTasks,
    recentNotes,
    alerts,
  };
}

const QUICK_ACTIONS = [
  { label: "New Lead", href: "/leads?new=1", icon: Target },
  { label: "New Charter Request", href: "/charter-requests?new=1", icon: PlaneTakeoff },
  { label: "Create Quote", href: "/quotes?new=1", icon: FilePlus2 },
  { label: "Add Client", href: "/clients?new=1", icon: UserPlus },
  { label: "Schedule Follow-Up", href: "/tasks?new=1", icon: CalendarPlus },
  { label: "View Fleet", href: "/fleet", icon: Plane },
];

const EVENT_DOT: Record<string, string> = {
  Consultation: "bg-violet-500",
  "Charter Flight": "bg-navy-500",
  "Follow-up": "bg-sky-500",
  Maintenance: "bg-amber-500",
  "Owner Meeting": "bg-champagne-500",
  "Jet Card Renewal": "bg-emerald-500",
  "Document Expiration": "bg-rose-500",
  "Concierge Deadline": "bg-violet-500",
};

export default async function DashboardPage() {
  const d = await getData();
  const s = d.stats;
  const availMap = Object.fromEntries(d.availabilityGroups.map((g) => [g.availabilityStatus, g._count]));

  return (
    <div>
      <PageHeader
        eyebrow="Legacy Aviation Group"
        title="Legacy Command Center"
        description="Your private aviation operating system — pipeline, trips, fleet, and owner relationships at a glance."
      />

      {/* Quick actions */}
      <div className="mb-6 flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((a) => (
          <Link key={a.label} href={a.href} className="btn-ghost">
            <a.icon className="h-4 w-4 text-navy-500" />
            {a.label}
          </Link>
        ))}
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="New Leads (7 days)" value={s.newLeads} icon={Target} accent="navy" href="/leads" />
        <StatCard label="Active Charter Requests" value={s.activeCharters} icon={PlaneTakeoff} accent="navy" href="/charter-requests" />
        <StatCard label="Open Quotes" value={s.openQuotes} icon={FileText} accent="gold" href="/quotes" sublabel={`${s.awaitingApproval} awaiting approval`} />
        <StatCard label="Upcoming Trips" value={s.upcomingTrips} icon={Route} accent="navy" href="/trips" />
        <StatCard label="Monthly Revenue" value={formatCurrency(s.monthlyRevenue, { compact: true })} icon={DollarSign} accent="green" trend={{ value: "MTD", direction: "up" }} href="/reports" />
        <StatCard label="Pipeline Value" value={formatCurrency(s.pipelineValue, { compact: true })} icon={TrendingUp} accent="gold" href="/reports" />
        <StatCard label="VIP Clients" value={s.vipClients} icon={Crown} accent="gold" sublabel={`${s.vipNeedFollowup} need follow-up`} href="/clients?status=VIP" />
        <StatCard label="Jet Card Hours Left" value={formatNumber(Math.round(s.jetCardHours))} icon={ClipboardCheck} accent="navy" href="/jet-cards" />
        <StatCard label="Aircraft Available" value={s.aircraftAvailable} icon={Plane} accent="green" href="/fleet" />
        <StatCard label="In Maintenance" value={s.aircraftMaintenance} icon={Wrench} accent="amber" href="/fleet?availability=Maintenance" />
        <StatCard label="Owner Alerts" value={s.ownerAlerts} icon={Bell} accent="amber" href="/aircraft-management" />
        <StatCard label="Tasks Due Today" value={s.tasksDueToday} icon={CalendarClock} accent="navy" href="/tasks" />
        <StatCard label="Overdue Follow-Ups" value={s.overdueTasks} icon={Timer} accent="red" href="/tasks?status=Open" />
        <StatCard label="Quotes Awaiting Approval" value={s.awaitingApproval} icon={ClipboardCheck} accent="gold" href="/quotes?status=Sent" />
      </div>

      {/* Main grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Revenue snapshot */}
          <Section title="Revenue Snapshot" description="Paid invoices, trailing 6 months" action={{ label: "Reports", href: "/reports" }}>
            <RevenueAreaChart data={d.revenueByMonth} />
          </Section>

          {/* Active charter requests */}
          <Section title="Active Charter Requests" action={{ label: "View all", href: "/charter-requests" }} bodyClassName="">
            <div className="divide-y divide-ivory-100">
              {d.charterList.map((c) => (
                <Link key={c.id} href={`/charter-requests`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-ivory-100/70">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-600">
                    <PlaneTakeoff className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-charcoal-800">
                      {c.departureAirport} → {c.arrivalAirport}
                      <span className="ml-2 font-normal text-charcoal-600">
                        {c.client ? `${c.client.firstName} ${c.client.lastName}` : "—"}
                      </span>
                    </div>
                    <div className="text-xs text-charcoal-600">
                      {formatDate(c.departureDateTime, "datetime")} · {c.passengerCount} pax
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </Link>
              ))}
              {d.charterList.length === 0 && <p className="px-5 py-6 text-center text-sm text-charcoal-600">No active charter requests.</p>}
            </div>
          </Section>

          {/* Quote pipeline */}
          <Section title="Quote Pipeline" action={{ label: "View all", href: "/quotes" }} bodyClassName="">
            <div className="divide-y divide-ivory-100">
              {d.quoteList.map((q) => (
                <Link key={q.id} href={`/quotes/${q.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-ivory-100/70">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-charcoal-800">
                      {q.quoteNumber} · {q.route}
                    </div>
                    <div className="text-xs text-charcoal-600">
                      {q.client ? `${q.client.firstName} ${q.client.lastName}` : "—"} · expires {formatDate(q.expiresAt)}
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-charcoal-800">{formatCurrency(q.total, { compact: true })}</div>
                  <StatusBadge status={q.status} />
                </Link>
              ))}
            </div>
          </Section>
        </div>

        {/* Side column */}
        <div className="space-y-5">
          {/* Today's schedule */}
          <Section title="Today's Schedule" action={{ label: "Calendar", href: "/calendar" }} bodyClassName="px-5 py-4">
            {d.todaySchedule.length === 0 ? (
              <p className="py-4 text-center text-sm text-charcoal-600">Nothing scheduled today.</p>
            ) : (
              <ol className="space-y-3">
                {d.todaySchedule.map((e) => (
                  <li key={e.id} className="flex items-start gap-3">
                    <span className="w-14 shrink-0 pt-0.5 text-xs font-medium text-charcoal-600">{formatDate(e.startAt, "time")}</span>
                    <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", EVENT_DOT[e.type] ?? "bg-charcoal-400")} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-charcoal-800">{e.title}</div>
                      <div className="text-xs text-charcoal-600">{e.type}{e.location ? ` · ${e.location}` : ""}</div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          {/* Aircraft availability */}
          <Section title="Aircraft Availability" action={{ label: "Fleet", href: "/fleet" }} bodyClassName="px-5 py-4">
            <div className="space-y-2.5">
              {["Available", "On Trip", "Maintenance", "Owner Use", "Unavailable"].map((status) => (
                <div key={status} className="flex items-center justify-between text-sm">
                  <StatusBadge status={status} />
                  <span className="font-semibold text-charcoal-800">{availMap[status] ?? 0}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* High priority tasks */}
          <Section title="High Priority Tasks" action={{ label: "Tasks", href: "/tasks" }} bodyClassName="px-5 py-4">
            {d.priorityTasks.length === 0 ? (
              <p className="py-4 text-center text-sm text-charcoal-600">No high-priority tasks.</p>
            ) : (
              <ul className="space-y-3">
                {d.priorityTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-2.5">
                    <PriorityBadge priority={t.priority} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-charcoal-800">{t.title}</div>
                      <div className="text-xs text-charcoal-600">Due {formatDate(t.dueDate)} · {t.assignedUser?.name ?? "Unassigned"}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* Alerts */}
          <Section title="Alerts & Notifications" bodyClassName="px-5 py-4">
            <ul className="space-y-3">
              {d.alerts.map((a) => (
                <li key={a.id} className="flex items-start gap-2.5">
                  <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", a.type === "alert" ? "text-rose-500" : "text-amber-500")} />
                  <div>
                    <div className="text-sm font-medium text-charcoal-800">{a.title}</div>
                    <div className="text-xs text-charcoal-600">{a.message}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      {/* Upcoming trips + recent activity */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Section title="Upcoming Trips" className="lg:col-span-2" action={{ label: "View all", href: "/trips" }} bodyClassName="">
          <div className="divide-y divide-ivory-100">
            {d.tripList.map((t) => (
              <Link key={t.id} href={`/trips/${t.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-ivory-100/70">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-champagne-50 text-champagne-600">
                  <Route className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-charcoal-800">{t.route}</div>
                  <div className="text-xs text-charcoal-600">
                    {t.client ? `${t.client.firstName} ${t.client.lastName}` : "—"} · {t.aircraft?.model ?? "TBD"} · {formatDate(t.departureDateTime, "datetime")}
                  </div>
                </div>
                <StatusBadge status={t.status} />
              </Link>
            ))}
            {d.tripList.length === 0 && <p className="px-5 py-6 text-center text-sm text-charcoal-600">No upcoming trips.</p>}
          </div>
        </Section>

        <Section title="Recent Client Activity" action={{ label: "Clients", href: "/clients" }} bodyClassName="px-5 py-4">
          <ul className="space-y-3.5">
            {d.recentNotes.map((n) => (
              <li key={n.id} className="flex items-start gap-3">
                <Avatar name={n.author?.name ?? "System"} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm text-charcoal-800">
                    <span className="font-medium">{n.client ? `${n.client.firstName} ${n.client.lastName}` : "Client"}</span>
                  </div>
                  <div className="line-clamp-2 text-xs text-charcoal-600">{n.body}</div>
                  <div className="mt-0.5 text-[11px] text-charcoal-600/70">{relativeDate(n.createdAt)}</div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
