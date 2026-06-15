import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onQuoteCreated } from "@/lib/automations";

type OptionInput = {
  aircraftId?: string;
  aircraftModel?: string;
  category?: string;
  passengers?: number | string;
  rangeNm?: number | string;
  cabinHighlights?: string;
  estimatedPrice?: number | string;
  selected?: boolean;
};

/** Next sequential quote number, e.g. LQ-2631. */
async function nextQuoteNumber() {
  const quotes = await prisma.quote.findMany({ select: { quoteNumber: true } });
  let max = 2600;
  for (const q of quotes) {
    const n = parseInt((q.quoteNumber.match(/(\d+)/)?.[1] ?? "0"), 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `LQ-${max + 1}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Derive client + route from the linked charter request when possible.
    let clientId: string | null = body.clientId || null;
    let route: string | null = body.route?.trim() || null;
    let charterRequestId: string | null = body.charterRequestId || null;

    if (charterRequestId) {
      const cr = await prisma.charterRequest.findUnique({ where: { id: charterRequestId } });
      if (cr) {
        clientId = clientId || cr.clientId;
        if (!route) {
          route = cr.tripType === "Round Trip"
            ? `${cr.departureAirport} → ${cr.arrivalAirport} → ${cr.departureAirport}`
            : `${cr.departureAirport} → ${cr.arrivalAirport}`;
        }
      }
    }

    if (!route) return NextResponse.json({ error: "Route is required" }, { status: 400 });

    const options: OptionInput[] = Array.isArray(body.options) ? body.options : [];
    const validOptions = options.filter((o) => o.aircraftModel?.trim());
    if (validOptions.length === 0)
      return NextResponse.json({ error: "At least one aircraft option is required" }, { status: 400 });

    const subtotal = Number(body.subtotal) || 0;
    const taxesFees = Number(body.taxesFees) || 0;
    const conciergeAddOns = Number(body.conciergeAddOns) || 0;
    const total = subtotal + taxesFees + conciergeAddOns; // server-authoritative

    const quoteNumber = await nextQuoteNumber();

    const quote = await prisma.quote.create({
      data: {
        quoteNumber,
        clientId,
        charterRequestId,
        route,
        estimatedFlightHours: body.estimatedFlightHours ? Number(body.estimatedFlightHours) : null,
        subtotal,
        taxesFees,
        conciergeAddOns,
        total,
        margin: Number(body.margin) || 0,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        status: body.status || "Draft",
        internalNotes: body.internalNotes || null,
      },
    });

    // Ensure exactly one option is marked selected.
    const hasSelected = validOptions.some((o) => o.selected);
    await prisma.quoteAircraftOption.createMany({
      data: validOptions.map((o, i) => ({
        quoteId: quote.id,
        aircraftId: o.aircraftId || null,
        aircraftModel: (o.aircraftModel ?? "").trim(),
        category: o.category || "Mid Jet",
        passengers: Number(o.passengers) || 0,
        rangeNm: Number(o.rangeNm) || 0,
        cabinHighlights: o.cabinHighlights || null,
        estimatedPrice: Number(o.estimatedPrice) || 0,
        selected: hasSelected ? Boolean(o.selected) : i === 0,
      })),
    });

    // Automation 2: new quote → follow-up task in 2 days.
    await onQuoteCreated(quote.id);

    return NextResponse.json({ quote }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create quote" }, { status: 500 });
  }
}
