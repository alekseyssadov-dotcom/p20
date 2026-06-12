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

    return NextResponse.json(contacts);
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
