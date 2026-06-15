import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertQuoteToTrip } from "@/lib/automations";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const trip = await convertQuoteToTrip(id);
    if (!trip) return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    await prisma.quote.update({ where: { id }, data: { status: "Approved" } });
    return NextResponse.json({ ok: true, redirect: `/trips/${trip.id}`, tripId: trip.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to convert quote" }, { status: 500 });
  }
}
