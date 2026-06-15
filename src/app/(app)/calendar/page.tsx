import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { formatDate, cn } from "@/lib/utils";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  isSameMonth, isSameDay, addMonths, format,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

const TYPE_COLOR: Record<string, string> = {
  Consultation: "bg-violet-100 text-violet-700",
  "Charter Flight": "bg-navy-100 text-navy-700",
  "Follow-up": "bg-sky-100 text-sky-700",
  Maintenance: "bg-amber-100 text-amber-700",
  "Owner Meeting": "bg-champagne-100 text-champagne-700",
  "Jet Card Renewal": "bg-emerald-100 text-emerald-700",
  "Document Expiration": "bg-rose-100 text-rose-700",
  "Concierge Deadline": "bg-violet-100 text-violet-700",
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; view?: string }> }) {
  const params = await searchParams;
  const offset = Number(params.m ?? 0) || 0;
  const view = params.view === "agenda" ? "agenda" : "month";
  const base = addMonths(new Date(), offset);
  const monthStart = startOfMonth(base);
  const monthEnd = endOfMonth(base);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const events = await prisma.calendarEvent.findMany({
    where: { startAt: { gte: gridStart, lte: gridEnd } },
    orderBy: { startAt: "asc" },
  });

  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const eventsFor = (d: Date) => events.filter((e) => isSameDay(e.startAt, d));

  const agendaEvents = await prisma.calendarEvent.findMany({
    where: { startAt: { gte: new Date() } },
    orderBy: { startAt: "asc" },
    take: 30,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Service & Ops"
        title="Calendar"
        description="Consultations, flights, maintenance, owner meetings, renewals, and deadlines."
        actions={
          <div className="inline-flex rounded-lg border border-ivory-300 bg-white p-0.5">
            <Link href="/calendar" className={cn("rounded-md px-3 py-1.5 text-sm font-medium", view === "month" ? "bg-navy-600 text-white" : "text-charcoal-600")}>Month</Link>
            <Link href="/calendar?view=agenda" className={cn("rounded-md px-3 py-1.5 text-sm font-medium", view === "agenda" ? "bg-navy-600 text-white" : "text-charcoal-600")}>Agenda</Link>
          </div>
        }
      />

      {view === "month" ? (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-3">
            <h2 className="text-lg font-semibold text-charcoal-900">{format(base, "MMMM yyyy")}</h2>
            <div className="flex items-center gap-1">
              <Link href={`/calendar?m=${offset - 1}`} className="rounded-lg border border-ivory-300 p-1.5 hover:bg-ivory-100"><ChevronLeft className="h-4 w-4" /></Link>
              <Link href="/calendar" className="btn-subtle text-xs">Today</Link>
              <Link href={`/calendar?m=${offset + 1}`} className="rounded-lg border border-ivory-300 p-1.5 hover:bg-ivory-100"><ChevronRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-ivory-200 bg-ivory-50">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-charcoal-600">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const dayEvents = eventsFor(day);
              const inMonth = isSameMonth(day, base);
              const today = isSameDay(day, new Date());
              return (
                <div key={day.toISOString()} className={cn("min-h-[104px] border-b border-r border-ivory-100 p-1.5", !inMonth && "bg-ivory-50/50")}>
                  <div className={cn("mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium", today ? "bg-navy-600 text-white" : inMonth ? "text-charcoal-700" : "text-charcoal-600/40")}>
                    {format(day, "d")}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((e) => (
                      <div key={e.id} className={cn("truncate rounded px-1.5 py-0.5 text-[11px] font-medium", TYPE_COLOR[e.type] ?? "bg-ivory-200 text-charcoal-700")}>
                        {e.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && <div className="px-1.5 text-[11px] text-charcoal-600">+{dayEvents.length - 3} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <Section title="Upcoming Agenda" bodyClassName="">
          <ul className="divide-y divide-ivory-100">
            {agendaEvents.map((e) => (
              <li key={e.id} className="flex items-center gap-4 px-5 py-3">
                <div className="w-24 shrink-0 text-sm">
                  <div className="font-medium text-charcoal-800">{formatDate(e.startAt)}</div>
                  <div className="text-xs text-charcoal-600">{formatDate(e.startAt, "time")}</div>
                </div>
                <span className={cn("rounded px-2 py-0.5 text-xs font-medium", TYPE_COLOR[e.type] ?? "bg-ivory-200 text-charcoal-700")}>{e.type}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-charcoal-800">{e.title}</div>
                  {e.location && <div className="text-xs text-charcoal-600">{e.location}</div>}
                </div>
              </li>
            ))}
            {agendaEvents.length === 0 && <li className="px-5 py-6 text-center text-sm text-charcoal-600">No upcoming events.</li>}
          </ul>
        </Section>
      )}
    </div>
  );
}
