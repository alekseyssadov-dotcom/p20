import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") || "";

  if (!q || q.length < 2) {
    return NextResponse.json({ leads: [], accounts: [], contacts: [], opportunities: [] });
  }

  const [leads, accounts, contacts, opportunities] = await Promise.all([
    prisma.lead.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { companyName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, companyName: true, status: true, source: true },
      take: 5,
    }),
    prisma.account.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { industry: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, industry: true },
      take: 5,
    }),
    prisma.contact.findMany({
      where: {
        OR: [
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { account: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      select: { id: true, firstName: true, lastName: true, email: true, account: { select: { name: true } } },
      take: 5,
    }),
    prisma.opportunity.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { account: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      select: { id: true, name: true, amount: true, account: { select: { name: true } } },
      take: 5,
    }),
  ]);

  return NextResponse.json({ leads, accounts, contacts, opportunities });
}
