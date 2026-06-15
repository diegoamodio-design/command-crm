import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const EDITABLE = [
  "firstName", "lastName", "email", "phone", "companyId", "clientType", "status",
  "homeAirport", "preferredAircraftClass", "preferredContactMethod",
  "assistantName", "assistantEmail", "assistantPhone",
  "travelPreferences", "cateringPreferences", "beveragePreferences",
  "groundTransportPreferences", "hotelPreferences", "petTravelNotes",
  "privacyNotes", "importantDates", "frequentDestinations", "assignedUserId",
];

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const key of EDITABLE) if (key in body) data[key] = body[key] || null;
    if ("lifetimeValue" in body) data.lifetimeValue = Number(body.lifetimeValue) || 0;
    if ("nextFollowUpAt" in body) data.nextFollowUpAt = body.nextFollowUpAt ? new Date(body.nextFollowUpAt) : null;
    const client = await prisma.client.update({ where: { id }, data });
    return NextResponse.json({ client });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update client" }, { status: 500 });
  }
}
