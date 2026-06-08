import { prisma } from "@/lib/prisma";
import { leadSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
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
    where: where as never,
    orderBy: { createdAt: "desc" },
    include: { account: true, contact: true, opportunity: true },
  });

  return NextResponse.json(leads);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = leadSchema.parse(body);

  const lead = await prisma.lead.create({ data: parsed });

  return NextResponse.json(lead, { status: 201 });
}
