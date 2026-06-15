import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onLeadCreated } from "@/lib/automations";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lead = await prisma.lead.create({
      data: {
        clientId: body.clientId || null,
        contactName: body.contactName || null,
        companyId: body.companyId || null,
        leadType: body.leadType || "Charter",
        source: body.source || "Manual",
        stage: body.stage || "New Inquiry",
        priority: body.priority || "Medium",
        estimatedValue: Number(body.estimatedValue) || 0,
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
