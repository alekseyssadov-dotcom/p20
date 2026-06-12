import { prisma } from "@/lib/prisma";
import { leadSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const source = url.searchParams.get("source") || "";
    const status = url.searchParams.get("status") || "";

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { companyName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (source) where.source = source;
    if (status) where.status = status;

    const leads = await prisma.lead.findMany({
      where: where as any,
      orderBy: { createdAt: "desc" },
      include: {
        account: { select: { id: true, name: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        opportunity: { select: { id: true, name: true } },
      },
    });

    // Check canConvert for each lead
    const companyNameList = leads.map(l => (l.companyName || l.name).trim()).filter(Boolean);
    const existingAccounts = companyNameList.length > 0
      ? await prisma.account.findMany({
          where: { name: { in: companyNameList, mode: "insensitive" } },
          select: { name: true },
        })
      : [];
    const existingNames = new Set(existingAccounts.map(a => a.name.toLowerCase()));

    const result = leads.map(lead => ({
      ...lead,
      canConvert: lead.status !== "converted" && lead.status !== "disqualified" && !existingNames.has((lead.companyName || lead.name).trim().toLowerCase()),
    }));

    return NextResponse.json(result);
  } catch (e) {
    console.error("GET /api/leads error:", e);
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = leadSchema.parse(body);

    const lead = await prisma.lead.create({ data: parsed });

    return NextResponse.json(lead, { status: 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/leads error:", e);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}
