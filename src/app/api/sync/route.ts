import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { entityType, entityId, fields } = body as {
      entityType: string;
      entityId: string;
      fields: { name?: string; phone?: string; website?: string; companyName?: string };
    };

    if (entityType === "account") {
      const account = await prisma.account.findUnique({ where: { id: entityId } });
      if (!account) return NextResponse.json({ error: "Account not found" }, { status: 404 });

      const updateData: Record<string, unknown> = {};
      if (fields.name !== undefined) updateData.name = fields.name;
      if (fields.phone !== undefined) updateData.phone = fields.phone;
      if (fields.website !== undefined) updateData.website = fields.website;

      await prisma.account.update({ where: { id: entityId }, data: updateData });

      // Sync to related leads
      const relatedLeads = await prisma.lead.findMany({
        where: { accountId: entityId },
      });
      for (const lead of relatedLeads) {
        const leadUpdate: Record<string, unknown> = {};
        if (fields.name !== undefined) leadUpdate.companyName = fields.name;
        if (fields.phone !== undefined) leadUpdate.phone = fields.phone;
        await prisma.lead.update({ where: { id: lead.id }, data: leadUpdate });
      }

      // Sync to related opportunities
      const relatedOpportunities = await prisma.opportunity.findMany({
        where: { accountId: entityId },
      });
      for (const opp of relatedOpportunities) {
        // Opportunities don't have name/phone fields, but we keep structure for future
      }
    } else if (entityType === "lead") {
      const lead = await prisma.lead.findUnique({ where: { id: entityId } });
      if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

      const updateData: Record<string, unknown> = {};
      if (fields.name !== undefined) updateData.name = fields.name;
      if (fields.phone !== undefined) updateData.phone = fields.phone;
      if (fields.companyName !== undefined) updateData.companyName = fields.companyName;

      await prisma.lead.update({ where: { id: entityId }, data: updateData });

      if (lead.accountId) {
        const accUpdate: Record<string, unknown> = {};
        if (fields.companyName !== undefined) accUpdate.name = fields.companyName;
        if (fields.phone !== undefined) accUpdate.phone = fields.phone;
        if (Object.keys(accUpdate).length > 0) {
          await prisma.account.update({ where: { id: lead.accountId }, data: accUpdate });
        }
      }
    } else if (entityType === "opportunity") {
      const opportunity = await prisma.opportunity.findUnique({
        where: { id: entityId },
        include: { account: true },
      });
      if (!opportunity) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });

      const updateData: Record<string, unknown> = {};
      if (fields.name !== undefined) updateData.name = fields.name;
      if (fields.phone !== undefined && opportunity.account) updateData.account = { update: { phone: fields.phone } };
      if (fields.website !== undefined && opportunity.account) updateData.account = { update: { website: fields.website } };

      await prisma.opportunity.update({ where: { id: entityId }, data: updateData });

      // Sync to related account
      if (opportunity.account) {
        const accUpdate: Record<string, unknown> = {};
        if (fields.name !== undefined) accUpdate.name = fields.name;
        if (fields.phone !== undefined) accUpdate.phone = fields.phone;
        if (fields.website !== undefined) accUpdate.website = fields.website;
        if (Object.keys(accUpdate).length > 0) {
          await prisma.account.update({ where: { id: opportunity.accountId }, data: accUpdate });
        }

        // Sync to related leads
        const relatedLeads = await prisma.lead.findMany({
          where: { accountId: opportunity.accountId },
        });
        for (const lead of relatedLeads) {
          const leadUpdate: Record<string, unknown> = {};
          if (fields.name !== undefined) leadUpdate.companyName = fields.name;
          if (fields.phone !== undefined) leadUpdate.phone = fields.phone;
          await prisma.lead.update({ where: { id: lead.id }, data: leadUpdate });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("POST /api/sync error:", e);
    return NextResponse.json({ error: "Failed to sync" }, { status: 500 });
  }
}
