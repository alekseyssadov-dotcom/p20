import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const stages = await prisma.stage.findMany({
      orderBy: { order: "asc" },
    });
    return NextResponse.json(stages);
  } catch (e) {
    console.error("GET /api/stages error:", e);
    return NextResponse.json({ error: "Failed to fetch stages" }, { status: 500 });
  }
}