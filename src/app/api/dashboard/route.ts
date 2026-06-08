import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const [
    totalLeads,
    leadsBySource,
    leadsByStatus,
    totalConverted,
    opportunities,
    stages,
    overdueTasks,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.groupBy({ by: ["source"], _count: true }),
    prisma.lead.groupBy({ by: ["status"], _count: true }),
    prisma.lead.count({ where: { status: "converted" } }),
    prisma.opportunity.findMany({
      include: { stage: true },
    }),
    prisma.stage.findMany({ orderBy: { order: "asc" } }),
    prisma.activity.count({
      where: {
        type: "task",
        done: false,
        dueDate: { lt: new Date() },
      },
    }),
  ]);

  const pipelineValue = opportunities
    .filter((o) => !["closed_won", "closed_lost"].includes(o.stage.name))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  const wonCount = opportunities.filter((o) => o.stage.name === "closed_won").length;
  const lostCount = opportunities.filter((o) => o.stage.name === "closed_lost").length;
  const totalClosed = wonCount + lostCount;

  const wonLostRatio = totalClosed > 0 ? Math.round((wonCount / totalClosed) * 100) : 0;
  const conversionRate = totalLeads > 0 ? Math.round((totalConverted / totalLeads) * 100) : 0;

  const stagesData = stages.map((stage) => ({
    name: stage.name,
    count: opportunities.filter((o) => o.stageId === stage.id).length,
  }));

  return NextResponse.json({
    totalLeads,
    leadsBySource: leadsBySource.map((g) => ({ source: g.source, count: g._count })),
    leadsByStatus: leadsByStatus.map((g) => ({ status: g.status, count: g._count })),
    pipelineValue,
    opportunitiesByStage: stagesData,
    wonLostRatio,
    conversionRate,
    overdueTasks,
  });
}
