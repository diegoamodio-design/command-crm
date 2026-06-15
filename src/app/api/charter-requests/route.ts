import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AIRCRAFT_CATEGORIES, CHARTER_STATUSES, CHARTER_TRIP_TYPES } from "@/lib/constants";

const URGENCY = ["Low", "Standard", "High", "Urgent"] as const;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isAllowed = (value: string, allowed: readonly string[]) => allowed.includes(value);
const parseDate = (value: unknown) => {
  const raw = text(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
};

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const clientId = text(body.clientId);
    if (!clientId) return NextResponse.json({ error: "Client is required" }, { status: 400 });
    const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
    if (!client) return NextResponse.json({ error: "Client not found" }, { status: 400 });

    const departureAirport = text(body.departureAirport).toUpperCase();
    const arrivalAirport = text(body.arrivalAirport).toUpperCase();
    if (!departureAirport || !arrivalAirport)
      return NextResponse.json({ error: "Departure and arrival airports are required" }, { status: 400 });
    if (!/^[A-Z0-9]{3,4}$/.test(departureAirport) || !/^[A-Z0-9]{3,4}$/.test(arrivalAirport))
      return NextResponse.json({ error: "Airports must be 3-4 character codes" }, { status: 400 });
    if (departureAirport === arrivalAirport)
      return NextResponse.json({ error: "Departure and arrival airports must differ" }, { status: 400 });

    const departureDateTime = parseDate(body.departureDateTime);
    if (!departureDateTime) return NextResponse.json({ error: "Valid departure date/time is required" }, { status: 400 });
    const returnDateTime = text(body.returnDateTime) ? parseDate(body.returnDateTime) : null;
    if (text(body.returnDateTime) && !returnDateTime)
      return NextResponse.json({ error: "Return date/time is invalid" }, { status: 400 });
    if (returnDateTime && returnDateTime < departureDateTime)
      return NextResponse.json({ error: "Return date/time must be after departure" }, { status: 400 });

    const passengerCount = Number(body.passengerCount ?? 1);
    if (!Number.isInteger(passengerCount) || passengerCount < 1)
      return NextResponse.json({ error: "Passenger count must be a positive whole number" }, { status: 400 });

    const tripType = text(body.tripType) || "Round Trip";
    if (!isAllowed(tripType, CHARTER_TRIP_TYPES))
      return NextResponse.json({ error: "Invalid trip type" }, { status: 400 });

    const aircraftClassPreference = text(body.aircraftClassPreference) || null;
    if (aircraftClassPreference && !isAllowed(aircraftClassPreference, AIRCRAFT_CATEGORIES))
      return NextResponse.json({ error: "Invalid aircraft class" }, { status: 400 });

    const urgency = text(body.urgency) || "Standard";
    if (!isAllowed(urgency, URGENCY)) return NextResponse.json({ error: "Invalid urgency" }, { status: 400 });

    const status = text(body.status) || "Intake";
    if (!isAllowed(status, CHARTER_STATUSES)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

    const assignedUserId = text(body.assignedUserId) || null;
    if (assignedUserId) {
      const user = await prisma.user.findUnique({ where: { id: assignedUserId }, select: { id: true } });
      if (!user) return NextResponse.json({ error: "Assigned user not found" }, { status: 400 });
    }

    const request = await prisma.charterRequest.create({
      data: {
        clientId,
        tripType,
        departureAirport,
        arrivalAirport,
        departureDateTime,
        returnDateTime,
        passengerCount,
        aircraftClassPreference,
        baggageNotes: text(body.baggageNotes) || null,
        pets: body.pets === true || body.pets === "true",
        cateringNotes: text(body.cateringNotes) || null,
        groundTransportNotes: text(body.groundTransportNotes) || null,
        specialRequests: text(body.specialRequests) || null,
        budgetRange: text(body.budgetRange) || null,
        urgency,
        status,
        assignedUserId,
      },
    });
    return NextResponse.json({ request }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create charter request" }, { status: 500 });
  }
}
