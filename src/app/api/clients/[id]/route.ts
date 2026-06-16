import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AIRCRAFT_CATEGORIES, CLIENT_STATUSES, CLIENT_TYPES } from "@/lib/constants";
import { parseNonNegativeMoney } from "@/lib/money";

type RouteContext = { params: Promise<{ id: string }> };

const EDITABLE = [
  "firstName", "lastName", "email", "phone", "companyId", "clientType", "status",
  "homeAirport", "preferredAircraftClass", "preferredContactMethod",
  "assistantName", "assistantEmail", "assistantPhone",
  "travelPreferences", "cateringPreferences", "beveragePreferences",
  "groundTransportPreferences", "hotelPreferences", "petTravelNotes",
  "privacyNotes", "importantDates", "frequentDestinations", "assignedUserId",
];

const OPTIONAL_TEXT_FIELDS = EDITABLE.filter(
  (key) => !["firstName", "lastName", "email", "companyId", "clientType", "status", "preferredAircraftClass", "assignedUserId"].includes(key),
);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isAllowed = (value: string, allowed: readonly string[]) => allowed.includes(value);

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};

    const existing = await prisma.client.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "Client not found" }, { status: 404 });

    if ("firstName" in body) {
      const firstName = text(body.firstName);
      if (!firstName) return NextResponse.json({ error: "First name is required" }, { status: 400 });
      data.firstName = firstName;
    }
    if ("lastName" in body) {
      const lastName = text(body.lastName);
      if (!lastName) return NextResponse.json({ error: "Last name is required" }, { status: 400 });
      data.lastName = lastName;
    }
    if ("email" in body) {
      const email = text(body.email);
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        return NextResponse.json({ error: "Invalid email" }, { status: 400 });
      data.email = email || null;
    }
    if ("clientType" in body) {
      const clientType = text(body.clientType);
      if (!clientType || !isAllowed(clientType, CLIENT_TYPES)) return NextResponse.json({ error: "Invalid client type" }, { status: 400 });
      data.clientType = clientType;
    }
    if ("status" in body) {
      const status = text(body.status);
      if (!status || !isAllowed(status, CLIENT_STATUSES)) return NextResponse.json({ error: "Invalid client status" }, { status: 400 });
      data.status = status;
    }
    if ("preferredAircraftClass" in body) {
      const preferredAircraftClass = text(body.preferredAircraftClass);
      if (preferredAircraftClass && !isAllowed(preferredAircraftClass, AIRCRAFT_CATEGORIES))
        return NextResponse.json({ error: "Invalid preferred aircraft class" }, { status: 400 });
      data.preferredAircraftClass = preferredAircraftClass || null;
    }
    if ("companyId" in body) {
      const companyId = text(body.companyId) || null;
      if (companyId) {
        const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
        if (!company) return NextResponse.json({ error: "Company not found" }, { status: 400 });
      }
      data.companyId = companyId;
    }
    if ("assignedUserId" in body) {
      const assignedUserId = text(body.assignedUserId) || null;
      if (assignedUserId) {
        const user = await prisma.user.findUnique({ where: { id: assignedUserId }, select: { id: true } });
        if (!user) return NextResponse.json({ error: "Assigned user not found" }, { status: 400 });
      }
      data.assignedUserId = assignedUserId;
    }
    for (const key of OPTIONAL_TEXT_FIELDS) if (key in body) data[key] = text(body[key]) || null;
    if ("lifetimeValue" in body) {
      const lifetimeValue = parseNonNegativeMoney(body.lifetimeValue, "Lifetime value");
      if ("error" in lifetimeValue) return NextResponse.json({ error: lifetimeValue.error }, { status: 400 });
      data.lifetimeValue = lifetimeValue.value;
    }
    if ("nextFollowUpAt" in body) {
      const raw = text(body.nextFollowUpAt);
      const nextFollowUpAt = raw ? new Date(raw) : null;
      if (raw && nextFollowUpAt && Number.isNaN(nextFollowUpAt.getTime()))
        return NextResponse.json({ error: "Next follow-up date is invalid" }, { status: 400 });
      data.nextFollowUpAt = nextFollowUpAt;
    }
    const client = await prisma.client.update({ where: { id }, data });
    return NextResponse.json({ client });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update client" }, { status: 500 });
  }
}
