#!/usr/bin/env bash
# Збірка для Render (демо-публікація).
# - створює/оновлює таблиці в базі (drizzle-kit push)
# - якщо SEED_ON_BUILD=true — ОЧИЩАЄ базу і заливає демо-дані (лише для першого розгортання!)
# - кладе демо-зображення оголошень у storage/uploads (на безкоштовному Render диск не зберігається між деплоями)
set -euo pipefail

PNPM="npx -y pnpm@10.28.0"

$PNPM install --frozen-lockfile
$PNPM db:push

if [ "${SEED_ON_BUILD:-false}" = "true" ]; then
  echo "SEED_ON_BUILD=true → заливаю демо-дані"
  $PNPM exec tsx src/db/seed.ts
fi

$PNPM build

mkdir -p storage/uploads
cp -rn demo-uploads/. storage/uploads/
