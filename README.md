# Утка

Агрегатор российских новостей на RSS с игрой на заголовках. Проект команды №5 «ЧЕКЛИ».

Сейчас готов каркас: сервер, база данных, пустые страницы и проверка связи между ними. Что дальше — в [плане](docs/plan.md), как всё устроено — в [описании архитектуры](docs/architecture.md).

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

Тесты не требуют запущенной базы данных.

## Структура

| Папка | Что внутри |
|---|---|
| `apps/api` | NestJS, Prisma, миграции |
| `apps/web` | React, Vite, TanStack, Tailwind, shadcn/ui |
| `packages/shared` | общие типы и Zod-схемы |
