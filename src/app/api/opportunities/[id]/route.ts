import { prisma } from "@/lib/prisma";
import { opportunitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: {
        account: true,
        stage: true,
        contacts: true,
      },
    });

    if (!opportunity) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json(opportunity);
  } catch (e) {
    console.error("GET /api/opportunities/[id] error:", e);
    return NextResponse.json({ error: "Failed to fetch opportunity" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = opportunitySchema.partial().parse(body);

    const existing = await prisma.opportunity.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { contactIds, ...data } = parsed;

    const updateData: any = { ...data };
    if (contactIds !== undefined) {
      updateData.contacts = {
        set: contactIds.map((cid: string) => ({ id: cid })),
      };
    } else if (data.accountId) {
      // When account changes without explicit contactIds, auto-connect contacts from new account
      const accountContacts = await prisma.contact.findMany({
        where: { accountId: data.accountId },
        select: { id: true },
      });
      updateData.contacts = {
        set: accountContacts.map((c) => ({ id: c.id })),
      };
    }

    const opportunity = await prisma.opportunity.update({
      where: { id },
      data: updateData,
      include: { account: true, stage: true, contacts: true },
    });

    return NextResponse.json(opportunity);
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("PATCH /api/opportunities/[id] error:", e);
    return NextResponse.json({ error: "Failed to update opportunity" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.opportunity.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/opportunities/[id] error:", e);
    return NextResponse.json({ error: "Failed to delete opportunity" }, { status: 500 });
  }
}
