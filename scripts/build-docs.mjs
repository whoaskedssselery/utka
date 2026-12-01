// Builds docs/reports/Неделя_N/ from docs/reports/src/*.md: npm run docs
// Supported Markdown: headings, paragraphs, lists, tables, images, code blocks, **bold**, `code`.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, LevelFormat, Packer, PageBreak,
  PageNumber, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';

const SRC = 'docs/reports/src';
const OUT = 'docs/reports';
// what is handed in each week
const WEEKS = {
  1: ['ТЗ', 'API_документация', 'Тест-кейсы_и_баги', 'Недельный_отчет_1'],
  2: ['Test_Plan', 'Deploy_Guide', 'CI_CD_Report', 'Monitoring_Report', 'Отчет_по_тестированию', 'Недельный_отчет_2'],
  3: ['Analytics_Report', 'Отчет_по_улучшениям', 'Недельный_отчет_3'],
  4: ['User_Guide', 'Отчет_по_безопасности', 'Недельный_отчет_4'],
};
const weekDir = (week) => join(OUT, `Неделя_${week}`);
const WIDTH = 9355; // A4 with a 30 mm left and 15 mm right margin, in twips
const FONT = 'Times New Roman';

const runs = (text, extra = {}) =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return new TextRun({ ...extra, text: part.slice(2, -2), bold: true });
    if (part.startsWith('`')) return new TextRun({ ...extra, text: part.slice(1, -1), font: 'Consolas' });
    return new TextRun({ ...extra, text: part });
  });

function table(lines) {
  const rows = lines
    .filter((l) => !/^\|[\s\-:|]+\|$/.test(l))
    .map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
  // columns get room in proportion to their longest cell, within limits
  const weight = rows[0].map((_, i) => Math.min(40, Math.max(6, ...rows.map((r) => (r[i] ?? '').length))));
  const total = weight.reduce((a, b) => a + b, 0);
  const widths = weight.map((w) => Math.floor((w / total) * WIDTH));
  widths[widths.length - 1] += WIDTH - widths.reduce((a, b) => a + b, 0);

  return new Table({
    width: { size: WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((cells, r) => new TableRow({
      tableHeader: r === 0,
      cantSplit: true,
      children: widths.map((w, i) => new TableCell({
        width: { size: w, type: WidthType.DXA },
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        children: [new Paragraph({ style: 'Cell', children: runs(cells[i] ?? '', r === 0 ? { bold: true } : {}) })],
      })),
    })),
  });
}

function image(file) {
  const data = readFileSync(file);
  const [w, h] = [data.readUInt32BE(16), data.readUInt32BE(20)]; // PNG header
  const scale = Math.min(600 / w, 560 / h, 1);
  const line = { style: BorderStyle.SINGLE, size: 4, color: '999999' };
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: true,
    spacing: { line: 240 },
    border: { top: line, bottom: line, left: line, right: line },
    children: [new ImageRun({ type: 'png', data, transformation: { width: w * scale, height: h * scale } })],
  });
}

function convert(markdown, base) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  const out = [];
  let list = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    if (line.startsWith('```')) {
      while (!lines[++i].startsWith('```')) out.push(new Paragraph({ style: 'Code', children: [new TextRun(lines[i])] }));
    } else if ((m = /^(#{1,3}) (.*)/.exec(line))) {
      const level = [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2][m[1].length - 1];
      out.push(new Paragraph({ heading: level, children: runs(m[2]) }));
    } else if (line.startsWith('|')) {
      const block = [line];
      while (lines[i + 1]?.startsWith('|')) block.push(lines[++i]);
      out.push(table(block), new Paragraph({ style: 'Cell', children: [] }));
    } else if ((m = /^!\[(.*)\]\((.*)\)/.exec(line))) {
      out.push(image(resolve(base, m[2])), new Paragraph({ style: 'Caption', children: runs(m[1]) }));
    } else if (line.startsWith('- ')) {
      out.push(new Paragraph({ numbering: { reference: 'dash', level: 0 }, children: runs(line.slice(2)) }));
    } else if ((m = /^(\d+)\. (.*)/.exec(line))) {
      if (m[1] === '1') list++;
      out.push(new Paragraph({ numbering: { reference: 'num', level: 0, instance: list }, children: runs(m[2]) }));
    } else if (line.trim()) {
      out.push(new Paragraph({ children: runs(line) }));
    }
  }
  return out;
}

const centred = (text, before = 0, extra = {}) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before }, children: [new TextRun({ text, ...extra })] });

const titlePage = (title) => [
  centred('Команда №5 «ЧЕКЛИ»'),
  centred(title, 3600, { bold: true, size: 36 }),
  centred('Проект «Утка»: агрегатор российских новостей на RSS', 240),
  ...['Панов В.О. — тимлид, тестировщик', 'Карчевский Л.О. — аналитик, фронтенд', 'Коржнев М.Д. — бэкенд'].map(
    (member, i) => new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: i ? 0 : 2800 }, children: [new TextRun(member)] }),
  ),
  centred('2026', 2400),
  new Paragraph({ children: [new PageBreak()] }),
];

const heading = (size) => ({
  run: { font: FONT, size, bold: true, color: '000000' },
  paragraph: { spacing: { before: 240, after: 120 }, keepNext: true },
});
const list = (format, text) => ({
  levels: [{ level: 0, format, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1069, hanging: 360 } } } }],
});
const style = (id, size, paragraph, font) => ({
  id, name: id, basedOn: 'Normal', run: { size, ...(font && { font }) }, paragraph,
});

Object.keys(WEEKS).forEach((week) => mkdirSync(weekDir(week), { recursive: true }));
for (const name of readdirSync(SRC).filter((f) => f.endsWith('.md'))) {
  const file = join(SRC, name);
  const markdown = readFileSync(file, 'utf8');
  // weekly reports keep the short format the course uses, without a title page
  const covered = !name.startsWith('Недельный');
  const cover = covered ? titlePage(/^# (.*)/m.exec(markdown)[1].trim()) : [];
  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: FONT, size: 28 }, paragraph: { spacing: { line: 360 } } },
        title: { ...heading(32), paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 240 } } },
        heading1: heading(28),
        heading2: heading(28),
      },
      paragraphStyles: [
        style('Cell', 22, { spacing: { line: 240 } }),
        style('Code', 20, { spacing: { line: 240 } }, 'Consolas'),
        style('Caption', 24, { alignment: AlignmentType.CENTER, spacing: { after: 240 } }),
      ],
    },
    numbering: {
      config: [
        { reference: 'dash', ...list(LevelFormat.BULLET, '–') },
        { reference: 'num', ...list(LevelFormat.DECIMAL, '%1.') },
      ],
    },
    sections: [{
      properties: { titlePage: covered, page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 850 } } },
      footers: {
        // no page number on the title page
        first: new Footer({ children: [new Paragraph({})] }),
        default: new Footer({
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 24 })] })],
        }),
      },
      children: [...cover, ...convert(markdown, dirname(file))],
    }],
  });
  const title = name.replace(/\.md$/, '');
  const week = Object.keys(WEEKS).find((n) => WEEKS[n].includes(title));
  if (!week) throw new Error(`${name} belongs to no week`);
  const target = join(weekDir(week), `${title}.docx`);
  writeFileSync(target, await Packer.toBuffer(doc));
  console.log(target);
}

// files the assignment asks for besides the documents
const copy = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
};
for (const shot of readdirSync('docs/screenshots')) copy(join('docs/screenshots', shot), join(weekDir(1), 'Скриншоты', shot));
copy('.github/workflows/ci.yml', join(weekDir(2), 'ci.yml'));
copy('.github/workflows/deploy.yml', join(weekDir(2), 'deploy.yml'));
