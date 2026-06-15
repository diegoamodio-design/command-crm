import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onTripCompleted } from "@/lib/automations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.trip.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    for (const key of ["status", "crewStatus", "cateringStatus", "groundTransportStatus", "documentStatus", "paymentStatus", "internalNotes", "assignedCoordinatorId"]) {
      if (key in body) data[key] = body[key] || null;
    }
    const trip = await prisma.trip.update({ where: { id }, data });

    // Automation 9: trip completed → post-flight follow-up
    if (body.status === "Completed" && existing.status !== "Completed") {
      await onTripCompleted(trip.id);
    }
    return NextResponse.json({ trip });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update trip" }, { status: 500 });
  }
}
