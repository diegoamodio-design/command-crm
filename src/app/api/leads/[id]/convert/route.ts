import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Convert a lead to a downstream record: client | charter | sales | jetcard
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { to } = await req.json();
    const lead = await prisma.lead.findUnique({ where: { id: params.id }, include: { client: true } });
    if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let clientId = lead.clientId;

    // ensure a client exists
    if (!clientId) {
      const [firstName, ...rest] = (lead.contactName ?? "New Client").split(" ");
      const client = await prisma.client.create({
        data: {
          firstName: firstName || "New",
          lastName: rest.join(" ") || "Client",
          clientType: "Prospect",
          status: "Prospect",
          companyId: lead.companyId,
          assignedUserId: lead.assignedUserId,
          preferredAircraftClass: lead.preferredAircraftClass,
          lifetimeValue: 0,
        },
      });
      clientId = client.id;
      await prisma.lead.update({ where: { id: lead.id }, data: { clientId } });
    }

    let redirect = `/clients/${clientId}`;

    if (to === "charter") {
      const [dep, arr] = (lead.routeOrMission ?? "TBD → TBD").split("→").map((s) => s.trim());
      const cr = await prisma.charterRequest.create({
        data: {
          clientId,
          tripType: "Round Trip",
          departureAirport: dep || "TBD",
          arrivalAirport: arr || "TBD",
          departureDateTime: lead.nextFollowUpAt ?? new Date(Date.now() + 7 * 864e5),
          passengerCount: lead.passengerCount ?? 2,
          aircraftClassPreference: lead.preferredAircraftClass,
          budgetRange: lead.budgetRange,
          urgency: "Standard",
          status: "Intake",
          assignedUserId: lead.assignedUserId,
        },
      });
      redirect = `/charter-requests`;
      void cr;
    } else if (to === "sales") {
      await prisma.aircraftSalesDeal.create({
        data: {
          clientId,
          dealType: "Acquisition",
          aircraftType: lead.preferredAircraftClass ?? "TBD",
          budgetOrAskingPrice: lead.estimatedValue,
          stage: "New Interest",
          assignedBrokerId: lead.assignedUserId,
          nextStep: "Source candidate aircraft",
        },
      });
      redirect = `/aircraft-sales`;
    } else if (to === "jetcard") {
      await prisma.fractionalOwnershipOpportunity.create({
        data: {
          clientId,
          shareSize: "1/8",
          aircraftInterest: lead.preferredAircraftClass ?? "TBD",
          budget: lead.estimatedValue,
          stage: "New Interest",
          assignedUserId: lead.assignedUserId,
          nextStep: "Schedule consultation",
        },
      });
      redirect = `/fractional`;
    }

    // mark lead won
    await prisma.lead.update({ where: { id: lead.id }, data: { stage: "Won" } });
    await prisma.leadActivity.create({
      data: { leadId: lead.id, userId: lead.assignedUserId, type: "Stage Change", summary: `Converted to ${to}.` },
    });

    return NextResponse.json({ ok: true, redirect, clientId });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to convert lead" }, { status: 500 });
  }
}
