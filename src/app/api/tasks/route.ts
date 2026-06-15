import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.title?.trim()) return NextResponse.json({ error: "Title required" }, { status: 400 });
    const task = await prisma.task.create({
      data: {
        title: body.title.trim(),
        description: body.description || null,
        type: body.type || null,
        status: body.status || "Open",
        priority: body.priority || "Medium",
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        assignedUserId: body.assignedUserId || null,
        relatedClientId: body.relatedClientId || null,
        relatedLeadId: body.relatedLeadId || null,
        relatedTripId: body.relatedTripId || null,
        relatedQuoteId: body.relatedQuoteId || null,
      },
    });
    return NextResponse.json({ task }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
