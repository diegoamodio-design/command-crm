import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const key of ["title", "description", "type", "status", "priority", "assignedUserId"]) {
      if (key in body) data[key] = body[key] || null;
    }
    if ("dueDate" in body) data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    const task = await prisma.task.update({ where: { id: params.id }, data });
    return NextResponse.json({ task });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.task.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
