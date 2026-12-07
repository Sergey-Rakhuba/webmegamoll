# webmegamoll

Платформа оголошень (як 999.md / olx.ua) для Молдови, України та країн ЄС. Дохід — платне розміщення, просування оголошень і реклама на сайті.
Мова спілкування з власником проєкту — українська. Інтерфейс сайту — ro / ru / uk.

@AGENTS.md

## Стек
- Next.js 16 (App Router, React 19, Turbopack), TypeScript, Tailwind CSS 4
- PostgreSQL 16 + Drizzle ORM (`postgres` драйвер), міграції через `drizzle-kit push`
- framer-motion (анімації), recharts (графіки), sharp (конвертація всіх зображень у WebP), jose (сесія JWT у cookie), zod (валідація)
- Менеджер пакетів — pnpm

## Команди
```bash
pnpm install
cp .env.example .env.local      # потім заповнити SESSION_SECRET (openssl rand -hex 32)
pnpm db:push                    # створити/оновити таблиці за src/db/schema.ts
pnpm db:seed                    # ОЧИЩАЄ базу і заливає демо-дані (категорії, 33 оголошення, рекламні місця, 30 днів аналітики)
pnpm dev                        # http://localhost:3000
pnpm typecheck                  # next typegen + tsc
pnpm lint
pnpm build && pnpm start        # продакшен-збірка
```
Postgres локально на Mac: `brew install postgresql@16 && brew services start postgresql@16`, потім
`createuser -s wm; psql -d postgres -c "alter user wm password 'wm'"; createdb -O wm webmegamoll`.

Демо-входи (SMS у режимі `SMS_PROVIDER=console`: код показується на екрані входу і в лозі сервера):
- адміністратор: `+37300000001`
- перевірений бізнес-продавець з аналітикою: `+37369000003` (AutoLux SRL)
- приватний продавець: `+37369000001`

## Структура
- `src/app/[locale]/` — усі сторінки з префіксом мови (`ro` за замовчуванням). `src/proxy.ts` (у Next 16 це колишній middleware) перенаправляє `/` → `/{locale}` за cookie `wm_locale` або Accept-Language.
  - `page.tsx` — анімована головна (Hero: рулетка + діамант + «мармурові колони»)
  - `c/[slug]` категорія, `search` пошук (спільний `components/CatalogView.tsx` з динамічними фільтрами з полів категорії), `l/[id]` оголошення
  - `login` — вхід/реєстрація через SMS-код + дві окремі згоди (правила і персональні дані, зберігаються в `consents` з IP, UA та версією)
  - `account/*` — кабінет: мої оголошення, створення/редагування, аналітика (до 5 оголошень на графіку, період, рейтинг, рекомендації), гаманець, обране, кабінет рекламодавця, профіль
  - `admin/*` — дашборд (дохід, трафік, категорії, пошукові запити), модерація оголошень і банерів, оголошення, користувачі (ролі, блок, «Перевірений продавець», коригування балансу), категорії (ціни, поля JSON), рекламні місця й розміщення (Google Ads вручну)
- `src/app/actions/` — server actions: `auth.ts`, `account.ts`, `admin.ts`, `listing-public.ts`
- `src/app/api/ad/[id]` — клік по банеру (рахує кліки і редиректить); `src/app/uploads/[...path]` — віддача завантажених файлів
- `src/db/schema.ts` — уся схема БД; `src/db/seed.ts` — демо-дані
- `src/lib/` — `data.ts` (запити каталогу), `analytics.ts` і `admin-stats.ts` (аналітика), `wallet.ts` (атомарні списання/зарахування), `images.ts` (WebP), `session.ts`, `sms.ts`, `payments.ts`, `ads.ts`, `config.ts` (ціни просування, країни, мови), `i18n/` (словники ro/ru/uk)
- `src/components/` — UI: Header, Footer, AdSlot, ListingCard, Hero, Charts, Gallery, ListingForm тощо

## Бізнес-логіка
- Статуси оголошення: `pending_payment` → (оплата з гаманця) → `pending_moderation` → (модератор) → `active` на 30 днів / `rejected`. Редагування активного оголошення повертає його на модерацію без продовження терміну.
- Ціна розміщення задається в категорії (`placement_price_cents`), просування — у `PROMOTIONS` у `src/lib/config.ts`.
- Усі гроші зберігаються в євроцентах (`balance_cents`, `amount_cents`). Ціни оголошень — у цілих одиницях валюти оголошення (EUR/MDL/UAH).
- Події для аналітики пишуться в `events` (`view`, `phone_view`, `favorite`, `search`, `signup`, `promotion`). «Продажі» на етапі 1 вимірюються запитами телефону; реальні продажі з'являться з B2B-CRM.
- Рекламні місця (`ad_slots`) мають граничні розміри ПК/мобільний і ліміт KB. Контейнер на сайті має фіксоване співвідношення сторін, банер вписується `object-contain`, тому верстка не ламається. Банери рекламодавців конвертуються у WebP і йдуть на модерацію; при відхиленні гроші повертаються.
- Телефон продавця не віддається в HTML — лише через server action «Показати телефон» (захист від парсерів).

## Важливі рішення та підводні камені
- `cacheComponents: false` у `next.config.ts` свідомо: сайт динамічний, кешування вмикатимемо точково пізніше.
- Drizzle `sql\`\`` не серіалізує `Date` — використовувати `ts(date)` з `src/lib/analytics.ts` або `.toISOString()::timestamptz`.
- Константи з файлів з `"use client"` не можна імпортувати в серверні компоненти (приходить client reference) — спільні константи тримати в `src/lib/` (приклад: `src/lib/palette.ts`).
- Server actions файли (`"use server"`) можуть експортувати лише async-функції.
- Завантаження лежать у `storage/uploads` (не в `public/`: Next не віддає файли, додані в `public` після збірки). На продакшені `/uploads/` краще віддавати nginx/CDN.
- Типи `PageProps<"/[locale]/...">`, `LayoutProps`, `RouteContext` генеруються `next typegen` (входить у `pnpm typecheck`).
- Адмінка поки лише українською.

## Заглушки етапу 1 (замінити перед запуском)
- `src/lib/sms.ts` — `SMS_PROVIDER=console`. Підключити SMS-шлюз (MD/UA або Twilio).
- `src/lib/payments.ts` — `PAYMENT_PROVIDER=stub`, поповнення зараховується одразу. Після оформлення ФОП: plata by mono / LiqPay / WayForPay (UA), MAIB / Paynet (MD); інтерфейс `createPayment → redirect → webhook → credit()` вже закладений.
- Внутрішній чат: перемикач `chatEnabled` і платна опція є, сам чат — етап 2.
- Рекомендації в аналітиці — алгоритм правил (`recommend()` в `src/lib/analytics.ts`); ШІ-агент — етап 2.
- Тексти правил і політики конфіденційності — чернетки, погодити з юристом.

## Етап 2 (план)
B2B-сторінка для компаній: масове завантаження XML/CSV/API, CRM з залишками й аналітикою продажів, бізнес-підписки, оренда власного магазину з реквізитами продавця; внутрішній чат; ШІ-агент рекомендацій; мобільний застосунок (API вже відокремлене в server actions/`src/lib`).
