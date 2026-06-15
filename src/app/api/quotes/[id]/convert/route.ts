import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertQuoteToTrip } from "@/lib/automations";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const trip = await convertQuoteToTrip(params.id);
    if (!trip) return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    await prisma.quote.update({ where: { id: params.id }, data: { status: "Approved" } });
    return NextResponse.json({ ok: true, redirect: `/trips/${trip.id}`, tripId: trip.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to convert quote" }, { status: 500 });
  }
}
