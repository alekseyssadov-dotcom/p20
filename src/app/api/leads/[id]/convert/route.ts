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
    if (!lead) return NextResponse.json({ error: "Лид не найден" }, { status: 404 });

    // Prevent double conversion
    if (lead.status === LeadStatus.converted) {
      return NextResponse.json({ error: "Лид уже сконвертирован. Повторная конвертация невозможна." }, { status: 400 });
    }

    // Block disqualified leads
    if (lead.status === LeadStatus.disqualified) {
      return NextResponse.json({ error: "Дисквалифицированный лид нельзя конвертировать." }, { status: 400 });
    }

    // Validate required data for conversion
    const companyName = (lead.companyName || lead.name || "").trim();
    if (!companyName) {
      return NextResponse.json({ error: "У лида отсутствует название компании. Укажите название компании или название лида." }, { status: 400 });
    }

    // Check if a company with this name already exists
    const existingAccount = await prisma.account.findFirst({
      where: { name: { equals: companyName, mode: "insensitive" } },
    });
    if (existingAccount) {
      return NextResponse.json({ error: `Компания «${companyName}» уже существует. Конвертация невозможна.` }, { status: 400 });
    }

    // Validate opportunity name when creating opportunity
    if (createOpportunity && opportunityName !== undefined && !opportunityName.trim()) {
      return NextResponse.json({ error: "Название сделки не может быть пустым." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const account = await tx.account.create({
        data: {
          name: companyName,
          phone: lead.phone,
        },
      });

      const contactFirstName = (lead.firstName || lead.name || "").trim();
      const contactLastName = (lead.lastName || "").trim();

      const contact = await tx.contact.create({
        data: {
          firstName: contactFirstName,
          lastName: contactLastName,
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
              name: (opportunityName && opportunityName.trim()) || `Сделка по лиду: ${lead.name}`,
              amount: opportunityAmount || lead.budget || 0,
              accountId: account.id,
              stageId: prospectingStage.id,
              contacts: {
                connect: { id: contact.id },
              },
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
    return NextResponse.json({ error: "Ошибка при конвертации лида" }, { status: 500 });
  }
}
