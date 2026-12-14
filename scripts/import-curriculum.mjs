import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [filename, dependencies] = process.argv.slice(2);
if (!filename || !dependencies) throw Error('Usage: node scripts/import-curriculum.mjs <xlsx> <bundled node_modules>');
const require = createRequire(resolve(dependencies, 'entry.js'));
const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(require.resolve('@oai/artifact-tool')));
const book = await SpreadsheetFile.importXlsx(await FileBlob.load(filename));

function read(name, columns) {
  const [header, ...rows] = book.worksheets.getItem(name).getUsedRange(true).values;
  for (const field of columns) if (!header.includes(field)) throw Error(`${name}: missing ${field}`);
  return rows.filter(row => row.some(value => value != null && value !== ''))
    .map(row => Object.fromEntries(columns.map(field => [field, row[header.indexOf(field)] ?? ''])));
}

const moduleColumns = ['盤點編號', '學習階段', '學科', '學期', '課程單元', 'SEL融入活動', '運用策略', '能力代碼', 'CASEL能力', '開發優先', '研發狀態', '既有教案編號', '融入軌道', '課綱代碼（待核）'];
const modules = read('220模組總表', moduleColumns);
const priorities = read('24優先主題', moduleColumns.slice(0, 12));
const strategies = read('20核心策略', ['策略編號', '策略', '具體運用方式', '適合單元', '能力代碼', 'CASEL能力']);
const notes = read('能力與使用說明', ['項目', '說明']).filter(item => !/^[A-E]$/.test(item.項目));
const byCode = new Map(modules.map(row => [row.盤點編號, row]));
if (byCode.size !== modules.length || modules.some(row => !row.盤點編號 || !row.學科 || !row.SEL融入活動)) throw Error('Blank or duplicate module identifier');
const priorityCodes = new Set(priorities.map(row => row.盤點編號));
if (priorityCodes.size !== priorities.length || priorities.some(row => !byCode.has(row.盤點編號)
  || Object.keys(row).some(key => row[key] !== byCode.get(row.盤點編號)[key]))
  || modules.some(row => (row.開發優先 === '優先') !== priorityCodes.has(row.盤點編號))) throw Error('Priority sheet and master sheet differ');

const output = { modules, strategies, notes };
await writeFile(new URL('../curriculum.js', import.meta.url), '// 由 scripts/import-curriculum.mjs 轉錄。\nwindow.SEL_CURRICULUM = '+JSON.stringify(output)+';\n', 'utf8');
console.log(`模組 ${modules.length}，優先 ${priorities.length}，核心策略 ${strategies.length}`);
