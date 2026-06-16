import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertQuoteToTrip } from "@/lib/automations";
import { canApproveQuotes, requireCapability } from "@/lib/auth/session";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    // Converting a quote approves it and creates trip operations, so it must
    // use the same capability gate as explicit quote approval.
    const guard = await requireCapability(canApproveQuotes);
    if (guard instanceof NextResponse) return guard;

    const trip = await convertQuoteToTrip(id);
    if (!trip) return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    await prisma.quote.update({ where: { id }, data: { status: "Approved" } });
    return NextResponse.json({ ok: true, redirect: `/trips/${trip.id}`, tripId: trip.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to convert quote" }, { status: 500 });
  }
}
