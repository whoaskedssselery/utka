# API-документация «Утка»

## 1. Общие правила
Префикс: `/api/v1`. Формат: JSON, UTF-8. Интерактивная документация Swagger: `/api/docs`.

Вход выполняется cookie `session`, которую выдают методы регистрации и входа. Срок действия — 7 дней.

Ошибки отдаются в формате Problem Details (RFC 9457), тип `application/problem+json`:

```
{ "type": "about:blank", "title": "Not Found", "status": 404, "detail": "News not found" }
```

| Код | Значение |
|---|---|
| 400 | неверные данные |
| 401 | нужен вход |
| 404 | не найдено |
| 409 | имя занято или на вопрос уже ответили |
| 413 | слишком большое тело запроса |
| 429 | слишком частые запросы |
| 503 | недоступна база данных |

Списки разбиты на страницы по курсору: параметр `limit` (по умолчанию 20, максимум 50), в ответе `items` и `nextCursor`; пустой `nextCursor` означает последнюю страницу.

## 2. Источники и рубрики
| Код | Издание | RSS |
|---|---|---|
| lenta | Lenta.ru | `https://lenta.ru/rss` |
| rbc | РБК | `https://rssexport.rbc.ru/rbcnews/news/30/full.rss` |
| tass | ТАСС | `https://tass.ru/rss/v2.xml` |
| kommersant | Коммерсантъ | `https://www.kommersant.ru/rss/news.xml` |
| habr | Хабр | `https://habr.com/ru/rss/articles/?fl=ru` |
| nplus1 | N+1 | `https://nplus1.ru/rss` |

Рубрики: politics, society, economy, world, incidents, sport, science, tech, culture, other. Режимы игры: ending (закончи заголовок: ответ — одна из трёх концовок, до 300 символов), category, fake.

## 3. Методы
| Метод и путь | Вход | Параметры | Успешный ответ |
|---|---|---|---|
| `GET /health` | нет | — | 200 `{status, database}` |
| `GET /news` | нет | source, category, q, cursor, limit | 200 `{items, nextCursor}` |
| `GET /news/{id}` | нет | id (UUID) | 200 новость |
| `POST /news/{id}/read` | не обязателен | id | 204 |
| `POST /auth/register` | нет | username, password | 201 пользователь и cookie |
| `POST /auth/login` | нет | username, password | 200 пользователь и cookie |
| `POST /auth/logout` | нет | — | 204 |
| `GET /auth/me` | да | — | 200 `{id, username}` |
| `GET /favorites` | да | cursor, limit | 200 `{items, nextCursor}` |
| `GET /favorites/ids` | да | — | 200 `{ids}` |
| `PUT /favorites/{newsId}` | да | newsId | 204 |
| `DELETE /favorites/{newsId}` | да | newsId | 204 |
| `POST /game/questions` | да | mode | 200 `{id, mode, title, options}` |
| `POST /game/questions/{id}/answer` | да | answer | 200 `{correct, correctAnswer, news, stats}` |
| `GET /game/stats` | да | — | 200 `{score, answered, streak, bestStreak}` |
| `GET /game/leaderboard` | нет | mode, limit | 200 `{items}` |
| `GET /analytics` | нет | — | 200 `{totals, bySource, byCategory, topRead, accuracy}` |

Имя пользователя: 3–24 символа (буквы, цифры, подчёркивание), регистр не различается. Пароль: от 8 символов, не длиннее 72 байт.

Ограничения частоты: вход и регистрация — 10 запросов в минуту с одного адреса, отметка о прочтении — 120.

## 4. Объект «новость»
```
{
  "id": "UUID",
  "source": "tass",
  "url": "https://...",
  "title": "Заголовок",
  "summary": "Анонс или null",
  "category": "economy",
  "imageUrl": "https://... или null",
  "publishedAt": "2026-12-01T10:44:30.000Z"
}
```

## 5. Преобразование RSS в JSON
Из элемента `item` берутся `title`, `link`, `description`, `category`, `enclosure` с картинкой и `pubDate`. HTML-разметка удаляется, анонс сокращается до 500 символов, принимаются только ссылки `http` и `https`. Элементы без ссылки, заголовка или даты пропускаются.
