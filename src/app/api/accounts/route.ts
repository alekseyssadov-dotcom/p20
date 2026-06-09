import { prisma } from "@/lib/prisma";
import { accountSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  try {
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
  } catch (e) {
    console.error("GET /api/accounts error:", e);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = accountSchema.parse(body);

    const account = await prisma.account.create({ data: parsed });

    return NextResponse.json(account, { status: 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/accounts error:", e);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
