import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { StageName } from "@prisma/client";
import { z } from "zod";

const stageChangeSchema = z.object({
  stageName: z.enum(["prospecting", "qualification", "proposal", "negotiation", "closed_won", "closed_lost"]),
  lostReason: z.string().optional(),
  contractAmount: z.number().optional().nullable(),
  contractData: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { stageName, lostReason, contractAmount, contractData } = stageChangeSchema.parse(body);

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: { stage: true, contacts: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    // Cannot change stage of already closed opportunity
    if (
      opportunity.stage.name === StageName.closed_won ||
      opportunity.stage.name === StageName.closed_lost
    ) {
      return NextResponse.json(
        { error: "Нельзя изменить стадию закрытой сделки" },
        { status: 400 }
      );
    }

    // Validation: closed_won requires amount and at least one contact
    if (stageName === "closed_won") {
      if (!opportunity.amount || Number(opportunity.amount) <= 0) {
        return NextResponse.json(
          { error: "Для закрытия в «Победа» необходимо указать сумму сделки" },
          { status: 400 }
        );
      }
      if (!opportunity.contacts || opportunity.contacts.length === 0) {
        return NextResponse.json(
          { error: "Для закрытия в «Победа» необходимо связать хотя бы один контакт со сделкой" },
          { status: 400 }
        );
      }
    }

    // Validation: closed_lost requires a reason
    if (stageName === "closed_lost") {
      if (!lostReason || !lostReason.trim()) {
        return NextResponse.json(
          { error: "Для закрытия в «Проигрыш» необходимо указать причину отказа" },
          { status: 400 }
        );
      }
    }

    const targetStage = await prisma.stage.findUnique({
      where: { name: stageName as StageName },
    });

    if (!targetStage) {
      return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
    }

    const updateData: any = { stageId: targetStage.id };
    if (stageName === "closed_lost" && lostReason) {
      updateData.lostReason = lostReason.trim();
    }
    if (stageName === "closed_won") {
      if (contractAmount !== undefined && contractAmount !== null) {
        updateData.amount = contractAmount;
      }
      if (contractData !== undefined && contractData.trim() !== "") {
        updateData.contractData = contractData.trim();
      }
    }

    const updated = await prisma.opportunity.update({
      where: { id },
      data: updateData,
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