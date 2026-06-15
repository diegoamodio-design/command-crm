import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.firstName?.trim() || !body.lastName?.trim())
      return NextResponse.json({ error: "Name required" }, { status: 400 });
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
        lifetimeValue: Number(body.lifetimeValue) || 0,
      },
    });
    return NextResponse.json({ client }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
