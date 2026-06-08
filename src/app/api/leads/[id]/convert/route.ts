import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { LeadStatus, LeadSource } from "@prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { createOpportunity, opportunityName, opportunityAmount } = body;

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const account = await prisma.account.create({
    data: {
      name: lead.companyName || lead.name,
      phone: lead.phone,
    },
  });

  const contact = await prisma.contact.create({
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
    const prospectingStage = await prisma.stage.findFirst({
      where: { name: "prospecting" },
    });

    if (prospectingStage) {
      opportunity = await prisma.opportunity.create({
        data: {
          name: opportunityName || `Сделка по лиду: ${lead.name}`,
          amount: opportunityAmount || lead.budget || 0,
          accountId: account.id,
          stageId: prospectingStage.id,
        },
      });
    }
  }

  const updatedLead = await prisma.lead.update({
    where: { id },
    data: {
      status: LeadStatus.converted,
      accountId: account.id,
      contactId: contact.id,
      opportunityId: opportunity?.id || null,
    },
    include: { account: true, contact: true, opportunity: true },
  });

  return NextResponse.json({ lead: updatedLead, account, contact, opportunity });
}
