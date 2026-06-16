import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DOCUMENT_STATUSES, DOCUMENT_TYPES } from "@/lib/constants";
import { requireCapability, canManageDocuments } from "@/lib/auth/session";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const parseDate = (value: unknown) => {
  const raw = text(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
};

export async function POST(req: Request) {
  try {
    // RBAC: managing documents requires the manage-documents capability.
    const guard = await requireCapability(canManageDocuments);
    if (guard instanceof NextResponse) return guard;

    const body = await req.json();
    const fileName = text(body.fileName);
    if (!fileName) return NextResponse.json({ error: "File name is required" }, { status: 400 });

    const type = text(body.type) || "Other";
    if (!DOCUMENT_TYPES.includes(type as (typeof DOCUMENT_TYPES)[number]))
      return NextResponse.json({ error: "Invalid document type" }, { status: 400 });
    const status = text(body.status) || "Current";
    if (!DOCUMENT_STATUSES.includes(status as (typeof DOCUMENT_STATUSES)[number]))
      return NextResponse.json({ error: "Invalid document status" }, { status: 400 });

    const expirationDate = text(body.expirationDate) ? parseDate(body.expirationDate) : null;
    if (text(body.expirationDate) && !expirationDate)
      return NextResponse.json({ error: "Expiration date is invalid" }, { status: 400 });

    const linkedClientId = text(body.linkedClientId) || null;
    const linkedTripId = text(body.linkedTripId) || null;
    const linkedAircraftId = text(body.linkedAircraftId) || null;
    const linkedQuoteId = text(body.linkedQuoteId) || null;

    const [client, trip, aircraft, quote] = await Promise.all([
      linkedClientId ? prisma.client.findUnique({ where: { id: linkedClientId }, select: { id: true } }) : null,
      linkedTripId ? prisma.trip.findUnique({ where: { id: linkedTripId }, select: { id: true } }) : null,
      linkedAircraftId ? prisma.aircraft.findUnique({ where: { id: linkedAircraftId }, select: { id: true } }) : null,
      linkedQuoteId ? prisma.quote.findUnique({ where: { id: linkedQuoteId }, select: { id: true } }) : null,
    ]);
    if (linkedClientId && !client) return NextResponse.json({ error: "Linked client not found" }, { status: 400 });
    if (linkedTripId && !trip) return NextResponse.json({ error: "Linked trip not found" }, { status: 400 });
    if (linkedAircraftId && !aircraft) return NextResponse.json({ error: "Linked aircraft not found" }, { status: 400 });
    if (linkedQuoteId && !quote) return NextResponse.json({ error: "Linked quote not found" }, { status: 400 });

    // Fall back to a seeded user as uploader if none specified.
    const providedUploaderId = text(body.uploadedById);
    const uploadedById =
      providedUploaderId ||
      (await prisma.user.findFirst({ where: { role: "Admin" } }))?.id ||
      (await prisma.user.findFirst())?.id ||
      null;
    if (providedUploaderId) {
      const uploader = await prisma.user.findUnique({ where: { id: providedUploaderId }, select: { id: true } });
      if (!uploader) return NextResponse.json({ error: "Uploader not found" }, { status: 400 });
    }

    // NOTE: real file bytes are NOT uploaded. This stores metadata only and a
    // mock placeholder URL until S3 (src/lib/aws/s3.ts) is wired in a later pass.
    const fileUrl = text(body.fileUrl) || `https://mock-s3.local/documents/${Date.now()}/${encodeURIComponent(fileName)}`;

    const document = await prisma.document.create({
      data: {
        fileName,
        type,
        status,
        linkedClientId,
        linkedTripId,
        linkedAircraftId,
        linkedQuoteId,
        expirationDate,
        uploadedById,
        fileUrl,
      },
    });
    return NextResponse.json({ document }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create document record" }, { status: 500 });
  }
}
