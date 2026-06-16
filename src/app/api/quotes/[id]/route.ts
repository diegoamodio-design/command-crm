import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, requireCapability, canApproveQuotes } from "@/lib/auth/session";
import { parseNonNegativeMoney } from "@/lib/money";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    // RBAC: approving a quote requires the approve-quotes capability; other
    // edits just require an authenticated user. (Auth is also enforced by middleware.)
    const guard = body?.status === "Approved"
      ? await requireCapability(canApproveQuotes)
      : await requireApiAuth();
    if (guard instanceof NextResponse) return guard;

    const data: Record<string, unknown> = {};
    if ("status" in body) data.status = body.status;
    if ("internalNotes" in body) data.internalNotes = body.internalNotes || null;
    if ("margin" in body) {
      const margin = parseNonNegativeMoney(body.margin, "Margin");
      if ("error" in margin) return NextResponse.json({ error: margin.error }, { status: 400 });
      data.margin = margin.value;
    }
    const quote = await prisma.quote.update({ where: { id }, data });
    return NextResponse.json({ quote });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update quote" }, { status: 500 });
  }
}
