// Builds the defence presentation: npm run slides
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import pptxgen from 'pptxgenjs';

const INK = '1B1914';
const YELLOW = 'FFC629';
const GREY = '5C574C';
const HEAD = 'Georgia';
const BODY = 'Calibri';
const SHOTS = 'docs/screenshots';
const OUT = 'docs/reports/Неделя_4/Презентация.pptx';

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
pptx.title = 'Утка';

function slide(title) {
  const s = pptx.addSlide();
  s.background = { color: 'FFFFFF' };
  s.addText(title, { x: 0.5, y: 0.35, w: 9, h: 0.7, fontFace: HEAD, fontSize: 30, bold: true, color: INK, margin: 0 });
  s.addShape(pptx.ShapeType.rect, { x: 0.5, y: 1.12, w: 0.9, h: 0.08, fill: { color: YELLOW }, line: { type: 'none' } });
  return s;
}

const bullets = (s, items, box) =>
  s.addText(items.map((text) => ({ text, options: { bullet: true, breakLine: true } })), {
    fontFace: BODY, fontSize: 18, color: INK, valign: 'top', margin: 0, paraSpaceAfter: 10, ...box,
  });

const shot = (s, file, x, y, w, ratio = 800 / 1100) =>
  s.addImage({ path: `${SHOTS}/${file}`, x, y, w, h: w * ratio });

const title = pptx.addSlide();
title.background = { color: YELLOW };
title.addText('Утка', { x: 0.7, y: 1.3, w: 8.6, h: 1.3, fontFace: HEAD, fontSize: 72, bold: true, color: INK, margin: 0 });
title.addText('Агрегатор российских новостей на RSS с игрой на заголовках', { x: 0.7, y: 2.75, w: 8.6, h: 0.8, fontFace: BODY, fontSize: 24, color: INK, margin: 0 });
title.addText('Команда №5 «ЧЕКЛИ»: Карчевский Л.О., Коржнев М.Д., Панов В.О.', { x: 0.7, y: 4.5, w: 8.6, h: 0.5, fontFace: BODY, fontSize: 16, color: INK, margin: 0 });

let s = slide('Что умеет');
bullets(s, [
  'Лента из шести источников, фильтры и поиск',
  'Избранное и вход без почты',
  'Игра: закончи заголовок, рубрика, правда или фейк',
  'Очки, серии и таблица лидеров',
  'Страница со статистикой без имён',
], { x: 0.5, y: 1.5, w: 4.1, h: 3.6 });
shot(s, '01-feed.png', 4.9, 1.45, 4.6);

s = slide('Игра на живых новостях');
shot(s, '04-game.png', 0.5, 1.45, 4.9);
bullets(s, [
  'Вопросы строятся из свежих заголовков',
  'Фейк: меняется число в настоящем заголовке',
  'Политика и происшествия в фейки не попадают',
  'Правильный ответ до выбора не виден',
], { x: 5.7, y: 1.5, w: 3.8, h: 3.6 });

s = slide('Технологии');
const rows = [
  ['Интерфейс', 'React, TanStack (Router, Query, Table, Redact), Tailwind, shadcn/ui'],
  ['Сервер', 'NestJS, Zod, JWT в cookie'],
  ['Данные', 'PostgreSQL, Prisma, 5 таблиц'],
  ['Качество', '158 автотестов, GitHub Actions'],
  ['Развёртывание', 'Docker-образ, workflow Deploy'],
];
s.addTable(
  rows.map(([a, b]) => [{ text: a, options: { bold: true } }, { text: b }]),
  { x: 0.5, y: 1.55, w: 9, colW: [2.2, 6.8], rowH: 0.55, fontFace: BODY, fontSize: 16, color: INK, valign: 'middle', border: { type: 'solid', color: 'D9D5C9', pt: 1 } },
);
s.addText('Весь проект написан на TypeScript', { x: 0.5, y: 4.65, w: 9, h: 0.4, fontFace: BODY, fontSize: 14, color: GREY, margin: 0 });

s = slide('Что было сложно');
bullets(s, [
  'Ленты разные: у одной нет анонсов, у другой рубрик',
  'Защитные заголовки блокировали картинки изданий',
  'Автоматический фейк выдавал нелепости вроде «скидка 102 процентов»',
  'Репозиторий на SHA-256: CI не мог его скачать',
  'Новые версии библиотек ещё не совместимы друг с другом',
], { x: 0.5, y: 1.55, w: 9, h: 3.6 });

s = slide('Итоги и что дальше');
bullets(s, [
  '158 тестов проходят; 3000 запросов под нагрузкой без ошибок (локально)',
  'Код и документы по плану подготовлены, деплоя ещё нет',
  'Осталось: развернуть на хостинге и получить ссылки',
  'Идеи: «вызов дня», дуэль по ссылке, новые виды фейков',
], { x: 0.5, y: 1.55, w: 5.9, h: 3.6 });
shot(s, '08-game-mobile.png', 7.4, 1.35, 1.8, 812 / 375);

mkdirSync(dirname(OUT), { recursive: true });
await pptx.writeFile({ fileName: OUT });
console.log(OUT);
