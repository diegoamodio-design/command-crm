import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const EDITABLE = [
  "status", "urgency", "aircraftClassPreference", "budgetRange",
  "baggageNotes", "cateringNotes", "groundTransportNotes", "specialRequests",
  "assignedUserId",
];

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const key of EDITABLE) if (key in body) data[key] = body[key] || null;
    if ("pets" in body) data.pets = Boolean(body.pets);
    const request = await prisma.charterRequest.update({ where: { id }, data });
    return NextResponse.json({ request });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update charter request" }, { status: 500 });
  }
}
