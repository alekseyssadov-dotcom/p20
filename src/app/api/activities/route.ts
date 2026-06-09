import { prisma } from "@/lib/prisma";
import { activitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  try {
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
  } catch (e) {
    console.error("GET /api/activities error:", e);
    return NextResponse.json({ error: "Failed to fetch activities" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = activitySchema.parse(body);

    const activity = await prisma.activity.create({ data: parsed });

    return NextResponse.json(activity, { status: 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/activities error:", e);
    return NextResponse.json({ error: "Failed to create activity" }, { status: 500 });
  }
}
