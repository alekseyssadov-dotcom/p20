import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { StageName } from "@prisma/client";
import { z } from "zod";

const stageChangeSchema = z.object({
  stageName: z.enum(["prospecting", "qualification", "proposal", "negotiation", "closed_won", "closed_lost"]),
});

const FINAL_STAGES: StageName[] = [StageName.closed_won, StageName.closed_lost];

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { stageName } = stageChangeSchema.parse(body);

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: { stage: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    if (FINAL_STAGES.includes(opportunity.stage.name as StageName)) {
      return NextResponse.json(
        { error: "Cannot change stage of a closed opportunity" },
        { status: 400 }
      );
    }

    if (
      FINAL_STAGES.includes(stageName as StageName) &&
      opportunity.stage.name !== StageName.negotiation
    ) {
      return NextResponse.json(
        { error: "Can only close from negotiation stage" },
        { status: 400 }
      );
    }

    const targetStage = await prisma.stage.findUnique({
      where: { name: stageName as StageName },
    });

    if (!targetStage) {
      return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
    }

    const updated = await prisma.opportunity.update({
      where: { id },
      data: { stageId: targetStage.id },
      include: { account: true, stage: true, contacts: true },
    });

    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("PATCH /api/opportunities/[id]/stage error:", e);
    return NextResponse.json({ error: "Failed to change stage" }, { status: 500 });
  }
}
