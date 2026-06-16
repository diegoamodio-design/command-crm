import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseNonNegativeMoney } from "@/lib/money";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    for (const key of ["leadType", "source", "stage", "priority", "routeOrMission", "preferredAircraftClass", "budgetRange", "assignedUserId", "notes"]) {
      if (key in body) data[key] = body[key] || null;
    }
    if ("estimatedValue" in body) {
      const estimatedValue = parseNonNegativeMoney(body.estimatedValue, "Estimated value");
      if ("error" in estimatedValue) return NextResponse.json({ error: estimatedValue.error }, { status: 400 });
      data.estimatedValue = estimatedValue.value;
    }
    if ("passengerCount" in body) data.passengerCount = body.passengerCount ? Number(body.passengerCount) : null;
    if ("nextFollowUpAt" in body) data.nextFollowUpAt = body.nextFollowUpAt ? new Date(body.nextFollowUpAt) : null;

    const lead = await prisma.lead.update({ where: { id }, data });

    // log stage changes
    if (body.stage && body.stage !== existing.stage) {
      await prisma.leadActivity.create({
        data: { leadId: lead.id, userId: lead.assignedUserId, type: "Stage Change", summary: `Stage changed from ${existing.stage} to ${body.stage}.` },
      });
    }
    return NextResponse.json({ lead });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await prisma.note.deleteMany({ where: { leadId: id } });
    await prisma.leadActivity.deleteMany({ where: { leadId: id } });
    await prisma.task.updateMany({ where: { relatedLeadId: id }, data: { relatedLeadId: null } });
    await prisma.lead.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete lead" }, { status: 500 });
  }
}
