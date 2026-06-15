import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.clientId) return NextResponse.json({ error: "Client is required" }, { status: 400 });
    if (!body.departureAirport?.trim() || !body.arrivalAirport?.trim())
      return NextResponse.json({ error: "Departure and arrival airports are required" }, { status: 400 });
    if (!body.departureDateTime) return NextResponse.json({ error: "Departure date/time is required" }, { status: 400 });

    const request = await prisma.charterRequest.create({
      data: {
        clientId: body.clientId,
        tripType: body.tripType || "Round Trip",
        departureAirport: body.departureAirport.trim().toUpperCase(),
        arrivalAirport: body.arrivalAirport.trim().toUpperCase(),
        departureDateTime: new Date(body.departureDateTime),
        returnDateTime: body.returnDateTime ? new Date(body.returnDateTime) : null,
        passengerCount: Number(body.passengerCount) || 1,
        aircraftClassPreference: body.aircraftClassPreference || null,
        baggageNotes: body.baggageNotes || null,
        pets: Boolean(body.pets),
        cateringNotes: body.cateringNotes || null,
        groundTransportNotes: body.groundTransportNotes || null,
        specialRequests: body.specialRequests || null,
        budgetRange: body.budgetRange || null,
        urgency: body.urgency || "Standard",
        status: body.status || "Intake",
        assignedUserId: body.assignedUserId || null,
      },
    });
    return NextResponse.json({ request }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create charter request" }, { status: 500 });
  }
}
