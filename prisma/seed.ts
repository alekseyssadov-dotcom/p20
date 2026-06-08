import { PrismaClient, LeadSource, LeadStatus, StageName, ActivityType } from "@prisma/client";

const prisma = new PrismaClient();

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
  console.log(`Created ${stages.length} stages`);

  const [prospecting, qualification] = stages;

  const alphaAccount = await prisma.account.create({
    data: {
      name: "Альфа Технологии",
      industry: "IT",
      website: "https://alpha-tech.example.com",
      phone: "+7 495 100-00-01",
      address: "Москва, ул. Тверская, 1",
    },
  });

  const betaAccount = await prisma.account.create({
    data: {
      name: "Бета Групп",
      industry: "Строительство",
      website: "https://beta-group.example.com",
      phone: "+7 812 200-00-02",
      address: "Санкт-Петербург, Невский пр., 2",
    },
  });

  console.log(`Created accounts: ${alphaAccount.name}, ${betaAccount.name}`);

  const ivanContact = await prisma.contact.create({
    data: {
      firstName: "Иван",
      lastName: "Петров",
      email: "i.petrov@alpha-tech.example.com",
      phone: "+7 916 111-22-33",
      position: "Директор по маркетингу",
      accountId: alphaAccount.id,
    },
  });

  const mariaContact = await prisma.contact.create({
    data: {
      firstName: "Мария",
      lastName: "Сидорова",
      email: "m.sidorova@beta-group.example.com",
      phone: "+7 921 444-55-66",
      position: "Руководитель отдела закупок",
      accountId: betaAccount.id,
    },
  });

  console.log(`Created contacts: ${ivanContact.firstName} ${ivanContact.lastName}, ${mariaContact.firstName} ${mariaContact.lastName}`);

  const opp1 = await prisma.opportunity.create({
    data: {
      name: "Стенд на ExpoElectronica 2026",
      amount: 1_500_000,
      closeDate: new Date("2027-03-01"),
      accountId: alphaAccount.id,
      stageId: prospecting.id,
    },
  });

  const opp2 = await prisma.opportunity.create({
    data: {
      name: "Бренд-зона на Строительном форуме",
      amount: 2_800_000,
      closeDate: new Date("2027-04-15"),
      accountId: betaAccount.id,
      stageId: qualification.id,
    },
  });

  console.log(`Created opportunities: ${opp1.name}, ${opp2.name}`);

  await prisma.lead.create({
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

  await prisma.lead.create({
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

  const qualifiedLead = await prisma.lead.create({
    data: {
      name: "Почтовый запрос на бренд-зону",
      email: "tender@delta.example.com",
      companyName: "Дельта Корп",
      source: LeadSource.email,
      status: LeadStatus.qualified,
      notes: "Готовы обсуждать бюджет, есть ТЗ",
      budget: 3_200_000,
    },
  });

  await prisma.lead.create({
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

  await prisma.lead.create({
    data: {
      name: "Входящий звонок",
      phone: "+7 901 555-44-33",
      source: LeadSource.phone,
      status: LeadStatus.disqualified,
      notes: "Не наш профиль — ищут полиграфию, а не стенды",
    },
  });

  const convertedLead = await prisma.lead.create({
    data: {
      name: "Запрос с сайта — уже клиент",
      email: "i.petrov@alpha-tech.example.com",
      phone: "+7 916 111-22-33",
      companyName: alphaAccount.name,
      source: LeadSource.site,
      status: LeadStatus.converted,
      notes: "Сконвертирован в существующую компанию",
      budget: 1_500_000,
      accountId: alphaAccount.id,
      contactId: ivanContact.id,
      opportunityId: opp1.id,
    },
  });
  console.log(`Created 6 leads (including converted: ${convertedLead.id})`);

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
      dueDate: new Date("2026-06-15"),
      done: false,
      entityType: "opportunity",
      entityId: opp2.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.task,
      content: "Перезвонить Гамма Инжиниринг",
      dueDate: new Date("2026-05-20"),
      done: false,
      entityType: "lead",
      entityId: qualifiedLead.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: ActivityType.note,
      content: "Отправили портфолио и примеры стендов",
      entityType: "lead",
      entityId: qualifiedLead.id,
    },
  });

  console.log("Created 4 activities");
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
