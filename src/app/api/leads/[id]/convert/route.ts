import { prisma } from "@/lib/prisma";
import { convertLeadSchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { LeadStatus } from "@prisma/client";
import { ZodError } from "zod";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = convertLeadSchema.parse(body);
    const { createOpportunity, opportunityName, opportunityAmount } = parsed;

    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const result = await prisma.$transaction(async (tx) => {
      const account = await tx.account.create({
        data: {
          name: lead.companyName || lead.name,
          phone: lead.phone,
        },
      });

      const contact = await tx.contact.create({
        data: {
          firstName: lead.name.split(" ")[0] || lead.name,
          lastName: lead.name.split(" ").slice(1).join(" ") || "",
          email: lead.email,
          phone: lead.phone,
          accountId: account.id,
        },
      });

      let opportunity = null;
      if (createOpportunity) {
        const prospectingStage = await tx.stage.findFirst({
          where: { name: "prospecting" },
        });

        if (prospectingStage) {
          opportunity = await tx.opportunity.create({
            data: {
              name: opportunityName || `Сделка по лиду: ${lead.name}`,
              amount: opportunityAmount || lead.budget || 0,
              accountId: account.id,
              stageId: prospectingStage.id,
            },
          });
        }
      }

      const updatedLead = await tx.lead.update({
        where: { id },
        data: {
          status: LeadStatus.converted,
          accountId: account.id,
          contactId: contact.id,
          opportunityId: opportunity?.id || null,
        },
        include: { account: true, contact: true, opportunity: true },
      });

      return { lead: updatedLead, account, contact, opportunity };
    });

    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/leads/[id]/convert error:", e);
    return NextResponse.json({ error: "Failed to convert lead" }, { status: 500 });
  }
}
