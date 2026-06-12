import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const accountId = url.searchParams.get("accountId") || "";

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (accountId) {
      where.accountId = accountId;
    }

    const contacts = await prisma.contact.findMany({
      where: where as never,
      orderBy: { createdAt: "desc" },
      include: { account: true, opportunities: { select: { id: true, name: true, amount: true } } },
    });

    // For each contact, also include ALL opportunities from the same account
    // to ensure sync with Deals tab even if M2M links are missing
    const enrichedContacts = await Promise.all(
      contacts.map(async (contact) => {
        const accountOpportunities = await prisma.opportunity.findMany({
          where: { accountId: contact.accountId },
          select: { id: true, name: true, amount: true },
        });
        // Merge M2M opportunities + account opportunities (no duplicates)
        const seenIds = new Set(contact.opportunities.map((o) => o.id));
        const merged = [...contact.opportunities, ...accountOpportunities.filter((o) => !seenIds.has(o.id))];
        return { ...contact, opportunities: merged };
      })
    );

    return NextResponse.json(enrichedContacts);
  } catch (e) {
    console.error("GET /api/contacts error:", e);
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = contactSchema.parse(body);

    const contact = await prisma.contact.create({ data: parsed });

    return NextResponse.json(contact, { status: 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/contacts error:", e);
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 });
  }
}
