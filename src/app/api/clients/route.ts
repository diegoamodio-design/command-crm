import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseNonNegativeMoney } from "@/lib/money";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.firstName?.trim() || !body.lastName?.trim())
      return NextResponse.json({ error: "Name required" }, { status: 400 });
    const lifetimeValue = parseNonNegativeMoney(body.lifetimeValue, "Lifetime value");
    if ("error" in lifetimeValue) return NextResponse.json({ error: lifetimeValue.error }, { status: 400 });
    const client = await prisma.client.create({
      data: {
        firstName: body.firstName.trim(),
        lastName: body.lastName.trim(),
        email: body.email || null,
        phone: body.phone || null,
        companyId: body.companyId || null,
        clientType: body.clientType || "Prospect",
        status: body.status || "Prospect",
        homeAirport: body.homeAirport || null,
        preferredAircraftClass: body.preferredAircraftClass || null,
        assignedUserId: body.assignedUserId || null,
        lifetimeValue: lifetimeValue.value,
      },
    });
    return NextResponse.json({ client }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
