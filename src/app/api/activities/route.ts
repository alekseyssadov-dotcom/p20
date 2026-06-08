import { prisma } from "@/lib/prisma";
import { activitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const entityType = url.searchParams.get("entityType") || "";
  const entityId = url.searchParams.get("entityId") || "";

  const where: Record<string, unknown> = {};

  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = entityId;

  const activities = await prisma.activity.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(activities);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = activitySchema.parse(body);

  const activity = await prisma.activity.create({ data: parsed });

  return NextResponse.json(activity, { status: 201 });
}
