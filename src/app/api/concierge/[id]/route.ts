import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const key of ["status", "priority", "assignedUserId", "vendorId", "notes"]) {
      if (key in body) data[key] = body[key] || null;
    }
    const request = await prisma.conciergeRequest.update({ where: { id }, data });
    return NextResponse.json({ request });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update request" }, { status: 500 });
  }
}
