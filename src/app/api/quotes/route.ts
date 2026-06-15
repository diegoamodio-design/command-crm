import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onQuoteCreated } from "@/lib/automations";
import { QUOTE_STATUSES } from "@/lib/constants";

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

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const parseDate = (value: unknown) => {
  const raw = text(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
};
const parseNonNegative = (value: unknown, label: string, fallback = 0) => {
  if (value === undefined || value === null || value === "") return { value: fallback };
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return { error: `${label} must be a non-negative number` };
  return { value: number };
};
const parseNonNegativeInt = (value: unknown, label: string, fallback = 0) => {
  const parsed = parseNonNegative(value, label, fallback);
  if ("error" in parsed) return parsed;
  if (!Number.isInteger(parsed.value)) return { error: `${label} must be a whole number` };
  return parsed;
};

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Derive client + route from the linked charter request when possible.
    let clientId: string | null = text(body.clientId) || null;
    let route: string | null = text(body.route) || null;
    let charterRequestId: string | null = text(body.charterRequestId) || null;

    if (charterRequestId) {
      const cr = await prisma.charterRequest.findUnique({ where: { id: charterRequestId } });
      if (!cr) return NextResponse.json({ error: "Charter request not found" }, { status: 400 });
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
    if (clientId) {
      const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
      if (!client) return NextResponse.json({ error: "Client not found" }, { status: 400 });
    }

    const options: OptionInput[] = Array.isArray(body.options) ? body.options : [];
    const validOptions = options.filter((o) => text(o.aircraftModel));
    if (validOptions.length === 0)
      return NextResponse.json({ error: "At least one aircraft option is required" }, { status: 400 });

    const subtotalResult = parseNonNegative(body.subtotal, "Subtotal");
    if ("error" in subtotalResult) return NextResponse.json({ error: subtotalResult.error }, { status: 400 });
    const taxesFeesResult = parseNonNegative(body.taxesFees, "Taxes and fees");
    if ("error" in taxesFeesResult) return NextResponse.json({ error: taxesFeesResult.error }, { status: 400 });
    const conciergeResult = parseNonNegative(body.conciergeAddOns, "Concierge add-ons");
    if ("error" in conciergeResult) return NextResponse.json({ error: conciergeResult.error }, { status: 400 });
    const marginResult = parseNonNegative(body.margin, "Margin");
    if ("error" in marginResult) return NextResponse.json({ error: marginResult.error }, { status: 400 });
    const hoursResult = parseNonNegative(body.estimatedFlightHours, "Estimated flight hours", NaN);
    if ("error" in hoursResult) return NextResponse.json({ error: hoursResult.error }, { status: 400 });

    const expiresAt = text(body.expiresAt) ? parseDate(body.expiresAt) : null;
    if (text(body.expiresAt) && !expiresAt) return NextResponse.json({ error: "Expiration date is invalid" }, { status: 400 });

    const status = text(body.status) || "Draft";
    if (!QUOTE_STATUSES.includes(status as (typeof QUOTE_STATUSES)[number]))
      return NextResponse.json({ error: "Invalid quote status" }, { status: 400 });

    const normalizedOptions = [];
    for (const o of validOptions) {
      const passengers = parseNonNegativeInt(o.passengers, "Option passengers");
      if ("error" in passengers) return NextResponse.json({ error: passengers.error }, { status: 400 });
      const rangeNm = parseNonNegativeInt(o.rangeNm, "Option range");
      if ("error" in rangeNm) return NextResponse.json({ error: rangeNm.error }, { status: 400 });
      const estimatedPrice = parseNonNegative(o.estimatedPrice, "Option estimated price");
      if ("error" in estimatedPrice) return NextResponse.json({ error: estimatedPrice.error }, { status: 400 });
      normalizedOptions.push({
        aircraftId: text(o.aircraftId) || null,
        aircraftModel: text(o.aircraftModel),
        category: text(o.category) || "Mid Jet",
        passengers: passengers.value,
        rangeNm: rangeNm.value,
        cabinHighlights: text(o.cabinHighlights) || null,
        estimatedPrice: estimatedPrice.value,
        selected: Boolean(o.selected),
      });
    }

    const subtotal = subtotalResult.value;
    const taxesFees = taxesFeesResult.value;
    const conciergeAddOns = conciergeResult.value;
    const total = subtotal + taxesFees + conciergeAddOns; // server-authoritative

    const quoteNumber = await nextQuoteNumber();

    const quote = await prisma.quote.create({
      data: {
        quoteNumber,
        clientId,
        charterRequestId,
        route,
        estimatedFlightHours: Number.isNaN(hoursResult.value) ? null : hoursResult.value,
        subtotal,
        taxesFees,
        conciergeAddOns,
        total,
        margin: marginResult.value,
        expiresAt,
        status,
        internalNotes: text(body.internalNotes) || null,
      },
    });

    // Ensure exactly one option is marked selected.
    const hasSelected = normalizedOptions.some((o) => o.selected);
    await prisma.quoteAircraftOption.createMany({
      data: normalizedOptions.map((o, i) => ({
        quoteId: quote.id,
        aircraftId: o.aircraftId,
        aircraftModel: o.aircraftModel,
        category: o.category,
        passengers: o.passengers,
        rangeNm: o.rangeNm,
        cabinHighlights: o.cabinHighlights,
        estimatedPrice: o.estimatedPrice,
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
