# webmegamoll

Платформа оголошень (товари та послуги) для Молдови, України та країн ЄС.

## Стек

- `apps/web` — Next.js 15 (React 19, TypeScript), сайт і кабінет користувача
- `apps/api` — NestJS 11 (TypeScript), REST API за адресою `/api`
- PostgreSQL 16 + Drizzle ORM, Redis, Meilisearch (пошук), MinIO (S3-сумісне сховище для фото) — через Docker

## Перший запуск на Mac

Потрібні: Node.js 22+, pnpm (`npm i -g pnpm`), Docker Desktop.

```bash
cd ~/websites/webmegamoll
pnpm install
docker compose up -d                 # PostgreSQL, Redis, Meilisearch, MinIO
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm db:migrate                      # створює таблиці
pnpm dev                             # API на :4000, сайт на :3000
```

Відкрийте http://localhost:3000 → «Подати оголошення» → введіть номер.
SMS поки не надсилаються: **код друкується в терміналі API** (рядок `SMS -> +373...: webmegamoll: ваш код 123456`).

## Тести

```bash
pnpm --filter api test:e2e           # потрібна запущена база (docker compose up -d)
```

## Що вже зроблено (спринт 1)

- Реєстрація та вхід за номером телефону з SMS-кодом:
  код 6 цифр, діє 5 хв, повтор не раніше ніж через 60 с, не більше 5 кодів на годину, 5 спроб на код.
- Дві окремі обовʼязкові згоди: правила сайту і обробка персональних даних.
  Зберігаються з версією документа, часом, IP та браузером. Якщо версію документа змінено
  (`TERMS_VERSION` / `PRIVACY_VERSION` у `.env`), користувач підтверджує згоду знову під час наступного входу.
- Кабінет: профіль, імʼя, список згод, вихід.
- Компонент `AdSlot` — рекламні зони з фіксованими розмірами (верстка не ламається), мобільні формати.

## API

| Метод | Шлях | Опис |
|---|---|---|
| GET | `/api/health` | перевірка роботи |
| POST | `/api/auth/otp/request` | `{phone}` → надіслати код |
| POST | `/api/auth/otp/verify` | `{phone, code, acceptTerms?, acceptPersonalData?}` → `{accessToken, isNewUser}`; помилка `CONSENT_REQUIRED`, якщо бракує згод |
| GET | `/api/me` | профіль (Bearer-токен) |
| PATCH | `/api/me` | `{name?, email?, locale?}` |

## Відомі TODO

- Токен зберігається в `localStorage` — перед продакшном перенести в httpOnly cookie.
- Реальний SMS-провайдер (зараз `SMS_PROVIDER=console`).
- Тексти правил і політики конфіденційності — від юриста.
- Відкликання згоди на обробку даних (GDPR) → видалення акаунта.

## Демо-публікація (Render + Neon)

| Що | Де | Адреса |
|---|---|---|
| Сайт | Render, `webmegamoll-web` (Frankfurt, free) | https://webmegamoll-web.onrender.com |
| API | Render, `webmegamoll-api` (Frankfurt, free) | https://webmegamoll-api.onrender.com/api/health |
| База | Neon, проєкт `webmegamoll` (aws-eu-central-1) | — |

- Кожен push у `main` автоматично розгортає обидва сервіси. Міграції бази запускаються при старті API.
- `DEMO_SHOW_OTP=true` на API: SMS-код показується на сторінці входу. **Вимкнути перед запуском для реальних користувачів.**
- Безкоштовний план Render засинає після простою; перший запит після паузи йде ~1 хв.
