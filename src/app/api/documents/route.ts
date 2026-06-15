import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.fileName?.trim()) return NextResponse.json({ error: "File name is required" }, { status: 400 });

    // Fall back to a seeded user as uploader if none specified.
    const uploadedById =
      body.uploadedById ||
      (await prisma.user.findFirst({ where: { role: "Admin" } }))?.id ||
      (await prisma.user.findFirst())?.id ||
      null;

    const fileName = body.fileName.trim();
    // NOTE: real file bytes are NOT uploaded. This stores metadata only and a
    // mock placeholder URL until S3 (src/lib/aws/s3.ts) is wired in a later pass.
    const fileUrl = body.fileUrl?.trim() || `https://mock-s3.local/documents/${Date.now()}/${encodeURIComponent(fileName)}`;

    const document = await prisma.document.create({
      data: {
        fileName,
        type: body.type || "Other",
        status: body.status || "Current",
        linkedClientId: body.linkedClientId || null,
        linkedTripId: body.linkedTripId || null,
        linkedAircraftId: body.linkedAircraftId || null,
        linkedQuoteId: body.linkedQuoteId || null,
        expirationDate: body.expirationDate ? new Date(body.expirationDate) : null,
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
