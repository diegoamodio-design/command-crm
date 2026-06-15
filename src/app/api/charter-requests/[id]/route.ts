import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AIRCRAFT_CATEGORIES, CHARTER_STATUSES } from "@/lib/constants";

type RouteContext = { params: Promise<{ id: string }> };

const URGENCY = ["Low", "Standard", "High", "Urgent"] as const;
const EDITABLE = [
  "status", "urgency", "aircraftClassPreference", "budgetRange",
  "baggageNotes", "cateringNotes", "groundTransportNotes", "specialRequests",
  "assignedUserId",
];

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isAllowed = (value: string, allowed: readonly string[]) => allowed.includes(value);

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};

    const existing = await prisma.charterRequest.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "Charter request not found" }, { status: 404 });

    if ("status" in body) {
      const status = text(body.status);
      if (!status || !isAllowed(status, CHARTER_STATUSES)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      data.status = status;
    }
    if ("urgency" in body) {
      const urgency = text(body.urgency);
      if (urgency && !isAllowed(urgency, URGENCY)) return NextResponse.json({ error: "Invalid urgency" }, { status: 400 });
      data.urgency = urgency || null;
    }
    if ("aircraftClassPreference" in body) {
      const aircraftClassPreference = text(body.aircraftClassPreference);
      if (aircraftClassPreference && !isAllowed(aircraftClassPreference, AIRCRAFT_CATEGORIES))
        return NextResponse.json({ error: "Invalid aircraft class" }, { status: 400 });
      data.aircraftClassPreference = aircraftClassPreference || null;
    }
    for (const key of EDITABLE.filter((key) => !["status", "urgency", "aircraftClassPreference", "assignedUserId"].includes(key))) {
      if (key in body) data[key] = text(body[key]) || null;
    }
    if ("assignedUserId" in body) {
      const assignedUserId = text(body.assignedUserId) || null;
      if (assignedUserId) {
        const user = await prisma.user.findUnique({ where: { id: assignedUserId }, select: { id: true } });
        if (!user) return NextResponse.json({ error: "Assigned user not found" }, { status: 400 });
      }
      data.assignedUserId = assignedUserId;
    }
    if ("pets" in body) data.pets = body.pets === true || body.pets === "true";

    const request = await prisma.charterRequest.update({ where: { id }, data });
    return NextResponse.json({ request });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update charter request" }, { status: 500 });
  }
}
