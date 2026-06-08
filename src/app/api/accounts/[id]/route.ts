import { prisma } from "@/lib/prisma";
import { accountSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const account = await prisma.account.findUnique({
    where: { id },
    include: {
      contacts: true,
      opportunities: { include: { stage: true } },
    },
  });

  if (!account) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(account);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = accountSchema.partial().parse(body);

  const account = await prisma.account.update({ where: { id }, data: parsed });

  return NextResponse.json(account);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.account.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
