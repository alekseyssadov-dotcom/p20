import { prisma } from "@/lib/prisma";
import { opportunitySchema } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const stage = url.searchParams.get("stage") || "";
    const status = url.searchParams.get("status") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
      ];
    }

    if (stage) {
      where.stage = {
        name: stage
      };
    }
    if (status === "open") {
      where.stage = {
        ...(where.stage || {}),
        name: { notIn: ["closed_won", "closed_lost"] },
      };
    } else if (status === "closed") {
      where.stage = {
        ...(where.stage || {}),
        name: { in: ["closed_won", "closed_lost"] },
      };
    }

    const opportunities = await prisma.opportunity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { account: true, stage: true, contacts: true },
    });

    return NextResponse.json(opportunities);
  } catch (e) {
    console.error("GET /api/opportunities error:", e);
    return NextResponse.json({ error: "Failed to fetch opportunities" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = opportunitySchema.parse(body);

    const { contactIds, contactFirstName, contactLastName, ...data } = parsed;

    // If contactFirstName and contactLastName are provided, create a new contact
    let finalContactIds = contactIds || [];
    if (contactFirstName && contactLastName) {
      const newContact = await prisma.contact.create({
        data: {
          firstName: contactFirstName,
          lastName: contactLastName,
          accountId: data.accountId,
        },
      });
      finalContactIds = [newContact.id];
    }

    // If no contactIds and no new contact created, auto-connect all contacts from the account
    if (finalContactIds.length === 0) {
      const accountContacts = await prisma.contact.findMany({
        where: { accountId: data.accountId },
        select: { id: true },
      });
      finalContactIds = accountContacts.map((c) => c.id);
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        ...data,
        ...(finalContactIds.length > 0
          ? { contacts: { connect: finalContactIds.map((id: string) => ({ id })) } }
          : {}),
      },
    });

    return NextResponse.json(opportunity, { status: 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: e.errors.map((err) => err.message).join(", ") }, { status: 400 });
    }
    console.error("POST /api/opportunities error:", e);
    return NextResponse.json({ error: "Failed to create opportunity" }, { status: 500 });
  }
}
