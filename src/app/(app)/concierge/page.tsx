import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { ConciergeBoard, type ConciergeCard } from "@/components/concierge/ConciergeBoard";
import { ConciergeBell, Clock, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ConciergePage() {
  const requests = await prisma.conciergeRequest.findMany({
    include: { client: true, vendor: true, assignedUser: true },
    orderBy: { deadline: "asc" },
  });

  const open = requests.filter((r) => !["Completed", "Cancelled"].includes(r.status)).length;
  const overdue = requests.filter((r) => r.deadline && r.deadline < new Date() && !["Completed", "Cancelled"].includes(r.status)).length;
  const confirmed = requests.filter((r) => r.status === "Confirmed").length;

  const cards: ConciergeCard[] = requests.map((r) => ({
    id: r.id,
    requestType: r.requestType,
    status: r.status,
    priority: r.priority,
    clientId: r.clientId,
    clientName: r.client ? `${r.client.firstName} ${r.client.lastName}` : null,
    vendorName: r.vendor?.name ?? null,
    assignedName: r.assignedUser?.name ?? null,
    deadline: r.deadline?.toISOString() ?? null,
    notes: r.notes,
  }));

  return (
    <div>
      <PageHeader eyebrow="Service & Ops" title="Concierge & Lifestyle" description="Catering, ground, hotels, experiences, security, and the bespoke requests that define the Legacy experience." />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Requests" value={requests.length} accent="navy" icon={ConciergeBell} />
        <StatCard label="Open" value={open} accent="gold" />
        <StatCard label="Overdue" value={overdue} accent="red" icon={Clock} />
        <StatCard label="Confirmed" value={confirmed} accent="green" icon={CheckCircle2} />
      </div>

      <ConciergeBoard requests={cards} />
    </div>
  );
}
