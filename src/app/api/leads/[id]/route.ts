import { prisma } from "@/lib/prisma";
import { leadSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        account: true,
        contact: true,
        opportunity: true,
      },
    });

    if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Check canConvert
    const companyName = (lead.companyName || lead.name).trim();
    const existingAccount = companyName
      ? await prisma.account.findFirst({
          where: { name: { equals: companyName, mode: "insensitive" } },
          select: { id: true },
        })
      : null;

    const canConvert = lead.status !== "converted" && lead.status !== "disqualified" && !existingAccount;

    return NextResponse.json({ ...lead, canConvert });
  } catch (e) {
    console.error("GET /api/leads/[id] error:", e);
    return NextResponse.json({ error: "Failed to fetch lead" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = leadSchema.partial().parse(body);

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const lead = await prisma.lead.update({ where: { id }, data: parsed });

    return NextResponse.json(lead);
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("PATCH /api/leads/[id] error:", e);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.lead.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/leads/[id] error:", e);
    return NextResponse.json({ error: "Failed to delete lead" }, { status: 500 });
  }
}
