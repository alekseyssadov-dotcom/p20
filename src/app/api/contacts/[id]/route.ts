import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const contact = await prisma.contact.findUnique({
      where: { id },
      include: { account: true, opportunities: { select: { id: true, name: true, amount: true } } },
    });

    if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Also get ALL opportunities from the same account to ensure sync with Deals tab
    const accountOpportunities = await prisma.opportunity.findMany({
      where: { accountId: contact.accountId },
      select: { id: true, name: true, amount: true },
    });

    // Merge M2M opportunities + account opportunities (no duplicates)
    const seenIds = new Set(contact.opportunities.map((o) => o.id));
    const merged = [...contact.opportunities, ...accountOpportunities.filter((o) => !seenIds.has(o.id))];

    return NextResponse.json({ ...contact, opportunities: merged });
  } catch (e) {
    console.error("GET /api/contacts/[id] error:", e);
    return NextResponse.json({ error: "Failed to fetch contact" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = contactSchema.partial().parse(body);

    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const contact = await prisma.contact.update({ where: { id }, data: parsed });

    return NextResponse.json(contact);
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("PATCH /api/contacts/[id] error:", e);
    return NextResponse.json({ error: "Failed to update contact" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.contact.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/contacts/[id] error:", e);
    return NextResponse.json({ error: "Failed to delete contact" }, { status: 500 });
  }
}
