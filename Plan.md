# Plan.md — CRM-lite для агентства выставочных стендов

## Легенда проекта

CRM-lite собирается для агентства выставочных стендов, пространств и бренд-зон. Агентство получает входящие запросы с сайта, по почте, телефону, через рекомендации и вручную от менеджеров. Продажа редко закрывается сразу: менеджер квалифицирует лид, связывает его с компанией и контактным лицом, оценивает бюджет, уточняет площадку, сроки и формат работ, а затем ведёт сделку по стадиям до победы или отказа.

Пользователи — менеджеры, которые не хотят терять входящие запросы, хотят видеть воронку сделок, помнить ответственных людей у клиента, отслеживать просроченные задачи и понимать, сколько потенциальной выручки находится в работе.

## Ход выполнения

### Фаза 1. Зафиксировать легенду, границу MVP и план

- [x] Легенда проекта отражена в README
- [x] Перечислены обязательные сущности CRM-lite
- [x] Зафиксированы статусы лидов и стадии сделок
- [x] Зафиксированы быстрые действия и показатели Dashboard
- [x] Создан Plan.md

### Фаза 2. Подготовить воспроизводимый локальный запуск

- [x] package.json с prisma@6.19.3, @prisma/client@6.19.3, chart.js@4.5.1, react-chartjs-2@5.3.1, zod, next@15
- [x] tsconfig.json, next.config.js, .gitignore
- [x] .env.example (DATABASE_URL через env)
- [x] Prisma schema со всеми 6 сущностями и enum'ами
- [x] Не используются @prisma/adapter-pg, PrismaPg и prisma.config.ts
- [x] README с блоком воспроизводимого локального запуска
- [x] Prisma Client singleton (src/lib/prisma.ts)
- [x] npm install успешно, npx tsc --noEmit без ошибок
- [x] npm run build успешно (все 16 роутов)

**Проблемы и решения:**
- **Prisma schema validation error**: поле `activities Activity[]` в модели `Opportunity` требовало обратное отношение в `Activity`, но Activity использует полиморфную связь (entityType + entityId). Решение: удалено поле `activities` из `Opportunity`.
- **Deprecation warning**: `package.json#prisma` для seed будет удалён в Prisma 7. Поскольку проект использует Prisma 6.19.3, оставлено как есть (prisma.config.ts запрещён требованиями).
- **next.config.js warning**: `experimental.serverComponentsExternalPackages` перемещён в `serverExternalPackages` для Next.js 15.5.

### Фаза 3. Собрать модель данных и контрольные данные

- [x] Реализованы Lead, Account, Contact, Opportunity, Stage, Activity
- [x] У лида обязательное поле source (site, email, phone, referral, manual)
- [x] Activity разделяется на note и task
- [x] У task есть dueDate и done
- [x] Контакт связан с компанией (accountId)
- [x] Сделка связана со стадией воронки (stageId)
- [x] Seed создаёт: 6 лидов, 4 компании, 5 контактов, 6 сделок, 8 активностей
- [x] ≥2 просроченные задачи (dueDate < сегодня)
- [x] ≥2 задачи на сегодня (dueDate = сегодня)
- [x] Лиды распределены по 5 статусам, сделки по 6 стадиям

### Фаза 4. CRUD и связи в интерфейсе

- [ ] CRUD для лидов
- [ ] CRUD для компаний
- [ ] CRUD для контактов
- [ ] CRUD для сделок
- [ ] Списки и карточки сущностей с корректными связями
- [ ] Поиск и фильтры
- [ ] Convert Lead (лид → Account + Contact + опционально Opportunity)
- [ ] Воронка сделок с переходами по стадиям
- [ ] Activity: note и task с привязкой к сущностям
- [ ] Быстрые действия: создать сделку, сменить стадию, добавить note/task, convert lead
- [ ] Dashboard с KPI-карточками и диаграммами

### Фаза 5. Сквозной сценарий и валидация

- [ ] Сквозной пользовательский сценарий
- [ ] Dashboard обновляется при изменении данных
- [ ] Проверка всех переходов воронки (включая запрет переходов из closed)
- [ ] Поиск и фильтры работают корректно

## Граница MVP

### Обязательные сущности

| Сущность    | Назначение                                              |
|-------------|---------------------------------------------------------|
| Lead        | Входящий запрос (лид)                                   |
| Account     | Компания-клиент                                         |
| Contact     | Контактное лицо                                         |
| Opportunity | Сделка (потенциальная продажа)                          |
| Stage       | Стадия воронки сделки                                   |
| Activity    | Активность (заметка или задача), привязанная к сущности |

### Статусы лидов

| Статус        | Описание                                         |
|---------------|--------------------------------------------------|
| new           | Новый, не обработан                               |
| contacted     | Связались, ждём ответа                           |
| qualified     | Квалифицирован, готов к конвертации               |
| disqualified  | Дисквалифицирован, не целевой                     |
| converted     | Сконвертирован в Account / Contact / Opportunity |

### Источники лидов

`site`, `email`, `phone`, `referral`, `manual`

### Стадии воронки сделок (Opportunity Stage)

| Стадия        | Порядок | Описание                                  |
|---------------|---------|-------------------------------------------|
| prospecting   | 1       | Поиск и первичный контакт                |
| qualification | 2       | Квалификация потребностей                |
| proposal      | 3       | Коммерческое предложение                 |
| negotiation   | 4       | Переговоры и согласование                |
| closed_won    | 5       | Закрыто успешно                          |
| closed_lost   | 6       | Закрыто с отказом                        |

#### Правила переходов
- `closed_won` и `closed_lost` — конечные стадии, дальнейшие переходы запрещены
- Переход в `closed_won` или `closed_lost` возможен только из `negotiation`
- Перемещение между промежуточными стадиями (`prospecting` → `qualification` → `proposal` → `negotiation`) разрешено в любом направлении

### Быстрые действия

| Действие              | Контекст             | Результат                                            |
|-----------------------|----------------------|------------------------------------------------------|
| Convert Lead          | Карточка лида        | Создаёт Account + Contact, опционально Opportunity   |
| Create Opportunity    | Карточка Account     | Создаёт сделку для компании                          |
| Change Stage          | Карточка Opportunity | Перемещает сделку на следующую / предыдущую стадию   |
| Add Note              | Любая карточка       | Добавляет заметку (Activity type=note)               |
| Add Task              | Любая карточка       | Добавляет задачу (Activity type=task) с dueDate       |

### Метрики Dashboard

| Метрика                  | Тип           | Описание                                          |
|--------------------------|---------------|---------------------------------------------------|
| Total Leads              | KPI-карточка  | Общее количество лидов                           |
| Leads by Source          | Круговая д.   | Распределение лидов по источникам                 |
| Leads by Status          | Столбчатая д. | Количество лидов по статусам                      |
| Pipeline Value           | KPI-карточка  | Сумма сделок в активных стадиях (₽)               |
| Opportunities by Stage   | Гориз. столб. | Воронка: количество сделок по стадиям             |
| Won/Lost Ratio           | KPI-карточка  | Процент выигранных сделок                         |
| Conversion Rate          | KPI-карточка  | Процент сконвертированных лидов                   |
| Overdue Tasks            | KPI-карточка  | Количество просроченных задач                     |

## План реализации по слоям

### Database (Prisma + PostgreSQL)

1. Спроектировать Prisma schema со всеми 6 сущностями и связями
2. Настроить enum'ы LeadSource, LeadStatus, StageName, ActivityType
3. Создать миграцию и применить к локальной PostgreSQL
4. Написать seed-скрипт с контрольными данными (6 лидов, 4 компании, 5 контактов, 6 сделок, 8 активностей)
5. Описать reset-процедуру (сброс БД + пересоздание + seed)

### Backend (Next.js API Routes)

1. CRUD API для Lead (`/api/leads`)
2. CRUD API для Account (`/api/accounts`)
3. CRUD API для Contact (`/api/contacts`)
4. CRUD API для Opportunity (`/api/opportunities`)
5. CRUD API для Activity (`/api/activities`)
6. Convert Lead endpoint (`/api/leads/[id]/convert`)
7. Change Stage endpoint (`/api/opportunities/[id]/stage`)
8. Dashboard metrics endpoint (`/api/dashboard`)
9. Search endpoint (`/api/search`)
10. Валидация всех входных данных через Zod

### Frontend (Next.js App Router + React)

1. Layout с навигацией (Leads, Accounts, Contacts, Opportunities, Dashboard)
2. Страница лидов: таблица + поиск + фильтры + карточка лида
3. Страница компаний: таблица + поиск + карточка
4. Страница контактов: таблица + поиск + карточка
5. Страница сделок: воронка + таблица + поиск + карточка
6. Карточки сущностей с историей активностей и быстрыми действиями
7. Convert Lead — форма конвертации с опциональным созданием сделки
8. Dashboard с KPI-карточками и диаграммами (chart.js + react-chartjs-2)
9. Компоненты: LeadForm, AccountForm, ContactForm, OpportunityForm, ActivityList, StagePipeline, SearchBar, FilterBar, KPICard

### Интеграция и проверки

1. Сквозной сценарий пользователя (lead → convert → opportunity → stages → dashboard)
2. Валидация всех связей между сущностями
3. Проверка обновления Dashboard при изменении данных

## Стек

| Слой          | Технология                            |
|---------------|---------------------------------------|
| Runtime       | Node.js 20+                           |
| Framework     | Next.js 15 (App Router)               |
| Language      | TypeScript 5                          |
| Database      | PostgreSQL 16+                        |
| ORM           | Prisma 6.19.3 (`prisma` + `@prisma/client`) |
| Validation    | Zod 3                                 |
| Charts        | chart.js 4.5.1 + react-chartjs-2 5.3.1 |
| Styling       | CSS Modules / Tailwind CSS            |
