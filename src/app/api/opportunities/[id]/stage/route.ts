import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { StageName } from "@prisma/client";

const FINAL_STAGES: StageName[] = [StageName.closed_won, StageName.closed_lost];

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { stageName } = body;

  if (!stageName) {
    return NextResponse.json({ error: "stageName is required" }, { status: 400 });
  }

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
    include: { account: true, stage: true },
  });

  return NextResponse.json(updated);
}
