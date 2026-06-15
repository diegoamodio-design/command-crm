import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.body?.trim()) return NextResponse.json({ error: "Empty note" }, { status: 400 });
    const author = await prisma.user.findFirst({ where: { role: "Admin" } });
    const note = await prisma.note.create({
      data: {
        body: body.body.trim(),
        authorId: body.authorId || author?.id || null,
        clientId: body.clientId || null,
        leadId: body.leadId || null,
        quoteId: body.quoteId || null,
        tripId: body.tripId || null,
        aircraftId: body.aircraftId || null,
      },
    });
    // mirror onto lead activity feed
    if (body.leadId) {
      await prisma.leadActivity.create({
        data: { leadId: body.leadId, userId: note.authorId, type: "Note", summary: note.body },
      });
    }
    if (body.clientId) {
      await prisma.client.update({ where: { id: body.clientId }, data: { lastContactAt: new Date() } });
    }
    return NextResponse.json({ note }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to add note" }, { status: 500 });
  }
}
