import { prisma } from "@/lib/prisma";
import { opportunitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const search = url.searchParams.get("search") || "";
  const stage = url.searchParams.get("stage") || "";

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
    ];
  }

  if (stage) where.stage = { name: stage };

  const opportunities = await prisma.opportunity.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
    include: { account: true, stage: true },
  });

  return NextResponse.json(opportunities);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = opportunitySchema.parse(body);

  const opportunity = await prisma.opportunity.create({ data: parsed });

  return NextResponse.json(opportunity, { status: 201 });
}
