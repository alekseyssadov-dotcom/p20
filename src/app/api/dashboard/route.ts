import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const [
    totalLeads,
    leadsBySource,
    leadsByStatus,
    totalConverted,
    openDealsAgg,
    overdueTasksCount,
    recentLeads,
    overdueTasksList,
    stages,
    opportunities,
    stuckDeals,
  ] = await Promise.all([
    // Total leads count
    prisma.lead.count(),

    // Leads grouped by source
    prisma.lead.groupBy({
      by: ["source"],
      _count: true,
    }),

    // Leads grouped by status
    prisma.lead.groupBy({
      by: ["status"],
      _count: true,
    }),

    // Converted leads count
    prisma.lead.count({ where: { status: "converted" } }),

    // Open deals: aggregate count + sum of amounts
    prisma.opportunity.aggregate({
      _count: true,
      _sum: { amount: true },
      where: {
        stage: { name: { notIn: ["closed_won", "closed_lost"] } },
      },
    }),

    // Overdue tasks count
    prisma.activity.count({
      where: {
        type: "task",
        done: false,
        dueDate: { lt: new Date() },
      },
    }),

    // Recent leads (last 10)
    prisma.lead.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        companyName: true,
        source: true,
        status: true,
        createdAt: true,
      },
    }),

    // Overdue tasks list
    prisma.activity.findMany({
      where: {
        type: "task",
        done: false,
        dueDate: { lt: new Date() },
      },
      orderBy: { dueDate: "asc" },
      select: {
        id: true,
        content: true,
        dueDate: true,
        entityType: true,
        entityId: true,
      },
    }),

    // All stages ordered
    prisma.stage.findMany({ orderBy: { order: "asc" } }),

    // All opportunities with stage info
    prisma.opportunity.findMany({
      include: { stage: true, account: { select: { name: true } } },
    }),

    // Stuck deals: open deals with no activity in last 14 days
    prisma.$queryRaw<Array<{ id: string; name: string; stageName: string; accountName: string; daysSinceActivity: bigint }>>`
      SELECT o.id, o.name, s.name as "stageName", a.name as "accountName",
             EXTRACT(DAY FROM NOW() - MAX(act."createdAt"))::bigint as "daysSinceActivity"
      FROM "Opportunity" o
      JOIN "Stage" s ON o."stageId" = s.id
      JOIN "Account" a ON o."accountId" = a.id
      LEFT JOIN "Activity" act ON act."entityId" = o.id AND act."entityType" = 'opportunity'
      WHERE s.name NOT IN ('closed_won', 'closed_lost')
      GROUP BY o.id, o.name, s.name, a.name
      HAVING MAX(act."createdAt") IS NULL OR EXTRACT(DAY FROM NOW() - MAX(act."createdAt")) > 14
      ORDER BY "daysSinceActivity" DESC NULLS FIRST
      LIMIT 10
    `,
  ]);

  // Pipeline value = sum of open deals amounts
  const openDealsCount = openDealsAgg._count;
  const openDealsSum = Number(openDealsAgg._sum.amount) || 0;

  // Pipeline value (same as openDealsSum but for all open opportunities via findMany)
  const pipelineValue = opportunities
    .filter((o) => !["closed_won", "closed_lost"].includes(o.stage.name))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // Won/lost ratio
  const wonCount = opportunities.filter((o) => o.stage.name === "closed_won").length;
  const lostCount = opportunities.filter((o) => o.stage.name === "closed_lost").length;
  const totalClosed = wonCount + lostCount;
  const wonLostRatio = totalClosed > 0 ? Math.round((wonCount / totalClosed) * 100) : 0;
  const conversionRate = totalLeads > 0 ? Math.round((totalConverted / totalLeads) * 100) : 0;

  // Opportunities grouped by stage
  const opportunitiesByStage = stages.map((stage) => ({
    name: stage.name,
    count: opportunities.filter((o) => o.stageId === stage.id).length,
    totalAmount: opportunities
      .filter((o) => o.stageId === stage.id)
      .reduce((sum, o) => sum + (Number(o.amount) || 0), 0),
  }));

  // All sources for consistent ordering
  const allSources = ["site", "email", "phone", "referral", "manual"];
  const allStatuses = ["new", "contacted", "qualified", "disqualified", "converted"];

  const leadsBySourceComplete = allSources.map((source) => ({
    source,
    count: leadsBySource.find((g) => g.source === source)?._count || 0,
  }));

  const leadsByStatusComplete = allStatuses.map((status) => ({
    status,
    count: leadsByStatus.find((g) => g.status === status)?._count || 0,
  }));

  // Convert stuck deals bigint to number
  const stuckDealsList = stuckDeals.map((d) => ({
    ...d,
    daysSinceActivity: Number(d.daysSinceActivity),
  }));

  return NextResponse.json({
    // KPI metrics
    totalLeads,
    openDealsCount,
    openDealsSum,
    overdueTasksCount,
    pipelineValue,
    wonLostRatio,
    conversionRate,

    // Chart data
    leadsBySource: leadsBySourceComplete,
    leadsByStatus: leadsByStatusComplete,
    opportunitiesByStage,

    // Working lists
    recentLeads,
    overdueTasksList,
    stuckDeals: stuckDealsList,
  });
}