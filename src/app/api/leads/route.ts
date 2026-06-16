import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onLeadCreated } from "@/lib/automations";
import { parseNonNegativeMoney } from "@/lib/money";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const estimatedValue = parseNonNegativeMoney(body.estimatedValue, "Estimated value");
    if ("error" in estimatedValue) return NextResponse.json({ error: estimatedValue.error }, { status: 400 });
    const lead = await prisma.lead.create({
      data: {
        clientId: body.clientId || null,
        contactName: body.contactName || null,
        companyId: body.companyId || null,
        leadType: body.leadType || "Charter",
        source: body.source || "Manual",
        stage: body.stage || "New Inquiry",
        priority: body.priority || "Medium",
        estimatedValue: estimatedValue.value,
        routeOrMission: body.routeOrMission || null,
        preferredAircraftClass: body.preferredAircraftClass || null,
        passengerCount: body.passengerCount ? Number(body.passengerCount) : null,
        budgetRange: body.budgetRange || null,
        assignedUserId: body.assignedUserId || null,
        nextFollowUpAt: body.nextFollowUpAt ? new Date(body.nextFollowUpAt) : null,
        notes: body.notes || null,
      },
    });
    // Automation 1: auto-create follow-up task
    await onLeadCreated(lead.id);
    return NextResponse.json({ lead }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}
