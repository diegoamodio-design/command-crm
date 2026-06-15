import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if ("status" in body) data.status = body.status;
    if ("internalNotes" in body) data.internalNotes = body.internalNotes || null;
    if ("margin" in body) data.margin = Number(body.margin) || 0;
    const quote = await prisma.quote.update({ where: { id }, data });
    return NextResponse.json({ quote });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update quote" }, { status: 500 });
  }
}
