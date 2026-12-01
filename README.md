# Утка

Агрегатор российских новостей на RSS с игрой на заголовках. Проект команды №5 «ЧЕКЛИ».

Готовы лента новостей из шести источников, вход, избранное, три режима игры таблица лидеров, поиск и страница со статистикой. Что дальше — в [плане](docs/plan.md), как всё устроено — в [описании архитектуры](docs/architecture.md).

## Что нужно

- Node.js 24 или новее
- Docker (для базы данных)

## Запуск

Команды выполняются в корне репозитория (PowerShell).

```powershell
npm install
Copy-Item .env.example .env
npm run db:up
npm run build
npm run db:migrate
npm start
```

- Сайт: http://localhost:3000
- Документация API (Swagger): http://localhost:3000/api/docs

## Разработка

В двух окнах терминала:

```powershell
npm run dev -w @utka/api
```

```powershell
npm run dev -w @utka/web
```

Фронт откроется на http://localhost:5173 и будет ходить в API на порту 3000. API после правок нужно перезапустить.

## Проверки

```powershell
npm test
npm run typecheck
```

Тестам нужна запущенная база (`npm run db:up`): они создают в ней отдельную базу `utka_test`.

## Переменные окружения

Образец — [.env.example](.env.example). Новости собираются при запуске и каждые `INGEST_INTERVAL_MINUTES` минут. На сервере задайте свой `JWT_SECRET` и `NODE_ENV=production`.

## Структура

| Папка | Что внутри |
|---|---|
| `apps/api` | NestJS, Prisma, миграции |
| `apps/web` | React, Vite, TanStack, Tailwind, shadcn/ui |
| `packages/shared` | общие типы и Zod-схемы |

Нагрузочный прогон по запущенному локальному серверу: `npm run load` (результаты — в [docs/load-test.md](docs/load-test.md)).

## Документы

Файлы по заданию разложены по неделям в [docs/reports](docs/reports). Тексты — в `docs/reports/src`; после правок пересоберите:

```powershell
npm run docs
```

```powershell
npm run slides
```

Файлы Word и презентация перезаписываются при сборке, поэтому правьте исходники.
