import { prisma } from "@/lib/prisma";
import { opportunitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      account: true,
      stage: true,
    },
  });

  if (!opportunity) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(opportunity);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = opportunitySchema.partial().parse(body);

  const opportunity = await prisma.opportunity.update({
    where: { id },
    data: parsed,
  });

  return NextResponse.json(opportunity);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.opportunity.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
