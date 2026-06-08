import { prisma } from "@/lib/prisma";
import { accountSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const search = url.searchParams.get("search") || "";

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { industry: { contains: search, mode: "insensitive" } },
    ];
  }

  const accounts = await prisma.account.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { contacts: true, opportunities: true } } },
  });

  return NextResponse.json(accounts);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = accountSchema.parse(body);

  const account = await prisma.account.create({ data: parsed });

  return NextResponse.json(account, { status: 201 });
}
