import { PrismaClient, LeadSource, LeadStatus, StageName, ActivityType } from "@prisma/client";

const prisma = new PrismaClient();

const TODAY = new Date();
TODAY.setHours(12, 0, 0, 0);

function daysAgo(days: number): Date {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - days);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding database...");

  await prisma.activity.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.account.deleteMany();
  await prisma.stage.deleteMany();

  const stages = await Promise.all([
    prisma.stage.create({ data: { name: StageName.prospecting, order: 1 } }),
    prisma.stage.create({ data: { name: StageName.qualification, order: 2 } }),
    prisma.stage.create({ data: { name: StageName.proposal, order: 3 } }),
    prisma.stage.create({ data: { name: StageName.negotiation, order: 4 } }),
    prisma.stage.create({ data: { name: StageName.closed_won, order: 5 } }),
    prisma.stage.create({ data: { name: StageName.closed_lost, order: 6 } }),
  ]);
  const [prospecting, qualification, proposal, negotiation, closedWon, closedLost] = stages;
  console.log(`Created ${stages.length} stages`);

  const alpha = await prisma.account.create({
    data: {
      name: "Альфа Технологии",
      industry: "IT и электроника",
      website: "https://alpha-tech.example.com",
      phone: "+7 495 100-00-01",
      address: "Москва, ул. Тверская, 1",
    },
  });

  const beta = await prisma.account.create({
    data: {
      name: "Бета Групп",
      industry: "Строительство и девелопмент",
      website: "https://beta-group.example.com",
      phone: "+7 812 200-00-02",
      address: "Санкт-Петербург, Невский пр., 2",
    },
  });

  const gamma = await prisma.account.create({
    data: {
      name: "Гамма Инжиниринг",
      industry: "Промышленное оборудование",
      website: "https://gamma-eng.example.com",
      phone: "+7 343 300-00-03",
      address: "Екатеринбург, ул. Ленина, 15",
    },
  });

  const delta = await prisma.account.create({
    data: {
      name: "Дельта Корп",
      industry: "Ритейл и FMCG",
      website: "https://delta-corp.example.com",
      phone: "+7 383 400-00-04",
      address: "Новосибирск, Красный пр., 10",
    },
  });

  console.log(`Created 4 accounts: ${alpha.name}, ${beta.name}, ${gamma.name}, ${delta.name}`);

  const ivan = await prisma.contact.create({
    data: {
      firstName: "Иван",
      lastName: "Петров",
      email: "i.petrov@alpha-tech.example.com",
      phone: "+7 916 111-22-33",
      position: "Директор по маркетингу",
      accountId: alpha.id,
    },
  });

  const maria = await prisma.contact.create({
    data: {
      firstName: "Мария",
      lastName: "Сидорова",
      email: "m.sidorova@beta-group.example.com",
      phone: "+7 921 444-55-66",
      position: "Руководитель отдела закупок",
      accountId: beta.id,
    },
  });

  const alexey = await prisma.contact.create({
    data: {
      firstName: "Алексей",
      lastName: "Кузнецов",
      email: "a.kuznetsov@gamma-eng.example.com",
      phone: "+7 922 777-88-99",
      position: "Технический директор",
      accountId: gamma.id,
    },
  });

  const elena = await prisma.contact.create({
    data: {
      firstName: "Елена",
      lastName: "Морозова",
      email: "e.morozova@delta-corp.example.com",
      phone: "+7 923 555-44-33",
      position: "Бренд-менеджер",
      accountId: delta.id,
    },
  });

  const dmitry = await prisma.contact.create({
    data: {
      firstName: "Дмитрий",
      lastName: "Волков",
      email: "d.volkov@beta-group.example.com",
      phone: "+7 921 111-33-55",
      position: "Финансовый директор",
      accountId: beta.id,
    },
  });

  console.log(`Created 5 contacts: ${ivan.firstName}, ${maria.firstName}, ${alexey.firstName}, ${elena.firstName}, ${dmitry.firstName}`);

  const opp1 = await prisma.opportunity.create({
    data: {
      name: "Стенд на ExpoElectronica 2026",
      amount: 1_500_000,
      closeDate: new Date("2027-03-01"),
      accountId: alpha.id,
      stageId: prospecting.id,
      contacts: { connect: [{ id: ivan.id }] },
    },
  });

  const opp2 = await prisma.opportunity.create({
    data: {
      name: "Бренд-зона на Строительном форуме",
      amount: 2_800_000,
      closeDate: new Date("2027-04-15"),
      accountId: beta.id,
      stageId: qualification.id,
      contacts: { connect: [{ id: maria.id }] },
    },
  });

  const opp3 = await prisma.opportunity.create({
    data: {
      name: "Оформление павильона МеталлЭкспо",
      amount: 4_200_000,
      closeDate: new Date("2026-11-20"),
      accountId: gamma.id,
      stageId: proposal.id,
      contacts: { connect: [{ id: alexey.id }] },
    },
  });

  const opp4 = await prisma.opportunity.create({
    data: {
      name: "Корпоративная выставочная программа 2027",
      amount: 5_500_000,
      closeDate: new Date("2027-01-10"),
      accountId: beta.id,
      stageId: negotiation.id,
      contacts: { connect: [{ id: dmitry.id }] },
    },
  });

  const opp5 = await prisma.opportunity.create({
    data: {
      name: "Мобильный стенд для Ритейл-Week 2025",
      amount: 1_200_000,
      closeDate: new Date("2025-12-15"),
      accountId: alpha.id,
      stageId: closedWon.id,
      contacts: { connect: [{ id: ivan.id }] },
    },
  });

  const opp6 = await prisma.opportunity.create({
    data: {
      name: "Концепт зоны отдыха для форума",
      amount: 950_000,
      closeDate: new Date("2026-03-01"),
      accountId: delta.id,
      stageId: closedLost.id,
      contacts: { connect: [{ id: elena.id }] },
    },
  });

  console.log(`Created 6 opportunities (one per stage): ${opp1.stageId}, ${opp2.stageId}, ${opp3.stageId}, ${opp4.stageId}, ${opp5.stageId}, ${opp6.stageId}`);

  const leadNew1 = await prisma.lead.create({
    data: {
      name: "Запрос на выставочный стенд",
      email: "info@new-company.example.com",
      phone: "+7 903 777-88-99",
      companyName: "Новая Компания",
      source: LeadSource.site,
      status: LeadStatus.new,
      notes: "Интересует стенд 6x6 на выставку в Экспоцентре",
      budget: 900_000,
    },
  });

  const leadContacted = await prisma.lead.create({
    data: {
      name: "Звонок от рекомендателя",
      email: "partner@gamma.example.com",
      phone: "+7 985 333-22-11",
      companyName: "Гамма Инжиниринг",
      source: LeadSource.referral,
      status: LeadStatus.contacted,
      notes: "Порекомендовал Алексей из Альфа Технологий",
    },
  });

  const leadQualified = await prisma.lead.create({
    data: {
      name: "Почтовый запрос на бренд-зону",
      email: "tender@delta.example.com",
      companyName: "Дельта Корп",
      source: LeadSource.email,
      status: LeadStatus.qualified,
      notes: "Готовы обсуждать бюджет, есть ТЗ на 3 зоны",
      budget: 3_200_000,
    },
  });

  const leadNew2 = await prisma.lead.create({
    data: {
      name: "Менеджер нашёл на выставке",
      phone: "+7 926 888-77-66",
      companyName: "Эпсилон Дизайн",
      source: LeadSource.manual,
      status: LeadStatus.new,
      notes: "Познакомились на MosBuild, нужен небольшой стенд",
      budget: 400_000,
    },
  });

  const leadDisqualified = await prisma.lead.create({
    data: {
      name: "Входящий звонок — нецелевой",
      phone: "+7 901 555-44-33",
      source: LeadSource.phone,
      status: LeadStatus.disqualified,
      notes: "Не наш профиль — ищут полиграфию, а не стенды",
    },
  });

  const leadConverted = await prisma.lead.create({
    data: {
      name: "Запрос с сайта — уже клиент",
      email: "i.petrov@alpha-tech.example.com",
      phone: "+7 916 111-22-33",
      companyName: alpha.name,
      source: LeadSource.site,
      status: LeadStatus.converted,
      notes: "Сконвертирован в существующую компанию Альфа Технологии",
      budget: 1_500_000,
      accountId: alpha.id,
      contactId: ivan.id,
      opportunityId: opp1.id,
    },
  });

  console.log(`Created 6 leads: new x2, contacted, qualified, disqualified, converted`);

  await prisma.activity.create({
    data: {
      type: ActivityType.note,
      content: "Клиент попросил 3 варианта дизайна стенда. Отправить до пятницы.",
      entityType: "opportunity",
      entityId: opp1.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Подготовить КП для Бета Групп",
      dueDate: daysFromNow(7),
      done: false,
      entityType: "opportunity",
      entityId: opp2.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Перезвонить Гамма Инжиниринг — уточнить потребности",
      dueDate: daysAgo(19),
      done: false,
      entityType: "lead",
      entityId: leadContacted.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.note,
      content: "Отправили портфолио и примеры стендов. Ждём обратную связь.",
      entityType: "lead",
      entityId: leadQualified.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Согласовать макет павильона с заказчиком",
      dueDate: daysAgo(68),
      done: false,
      entityType: "opportunity",
      entityId: opp3.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Подготовить финальную смету по корпоративной программе",
      dueDate: TODAY,
      done: false,
      entityType: "opportunity",
      entityId: opp4.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Встреча с командой дизайнеров по итогам проекта",
      dueDate: TODAY,
      done: false,
      entityType: "opportunity",
      entityId: opp5.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.note,
      content: "Клиент выбрал другого подрядчика. Причина: цена ниже на 15%. Учтём в будущих КП.",
      entityType: "opportunity",
      entityId: opp6.id,
    },
  });

  console.log("Created 8 activities (5 tasks + 3 notes)");
  console.log(`  Overdue tasks: 2 (${daysAgo(19).toISOString().slice(0, 10)}, ${daysAgo(68).toISOString().slice(0, 10)})`);
  console.log(`  Tasks due today: 2 (${TODAY.toISOString().slice(0, 10)})`);
  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
