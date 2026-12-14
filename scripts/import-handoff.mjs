import { readFileSync, writeFileSync } from 'node:fs';

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/import-handoff.mjs <handoff.md>');
const original = readFileSync(input, 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
const documents = [...original.matchAll(/^## 來源：(.+)\n([\s\S]*?)(?=^## 來源：|$(?![\s\S]))/gm)];
const labels = ['自我覺察', '自我管理', '社會覺察', '人際技巧', '負責任的決定'];

function blocks(markdown) {
  const lines = markdown.split('\n').map(line => line.trim());
  const output = [];
  const cells = line => line.slice(1, -1).split('|').map(cell => cell.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line === '---') continue;
    if (line.startsWith('|') && /^\|\s*---/.test(lines[i + 1] || '')) {
      const rows = [];
      i++;
      while (lines[i + 1]?.startsWith('|')) rows.push(cells(lines[++i]));
      output.push({ type: 'table', headers: cells(line), rows });
    } else {
      const heading = line.match(/^###\s+(.+)$/);
      output.push(heading ? { type: 'heading', text: heading[1] } : { type: 'paragraph', text: line });
    }
  }
  return output;
}

const lessons = [];
const candidates = [];
const resources = [];
const plans = ['生物', '理化', '地球科學', '資優教育'];
const categories = [null, null, null, '理論與策略', '理論與策略', ...plans, '理論與策略', '理論與策略', '教師資源', '生物', '理論與策略', '研發紀錄', '研發紀錄'];

for (const [index, [, source, body]] of documents.entries()) {
  if (index < 3) {
    const id = source.slice(0, 7);
    const boundary = body.search(/^學生學習單｜/m);
    if (boundary < 0) throw new Error(`Missing worksheet: ${source}`);
    const [title] = body.trim().split('\n');
    const teaching = blocks(body.slice(0, boundary).trim().slice(title.length));
    const worksheet = blocks(body.slice(boundary)).filter(block => !block.text?.startsWith('教師備註：'));
    teaching.push(...blocks(body.slice(boundary)).filter(block => block.text?.startsWith('教師備註：')));
    const cases = [];
    let inCases = false;
    for (const block of teaching) {
      if (block.type === 'heading') inCases = block.text.includes('案例庫');
      if (inCases && block.type === 'table') cases.push(block);
    }
    lessons.push({ id, title, source, subject: '生物', grade: '七年級', status: '初擬', track: '融入法・學科內容導向', duration: index === 2 ? '15–20 分鐘' : '15 分鐘', blocks: teaching, worksheet, cases, attachment: `materials/${source}` });
    continue;
  }

  const subject = categories[index];
  resources.push({ id: `REF-${index - 2}`, title: source.replace(/\.docx$/, ''), subject, source, status: '參考資料', blocks: blocks(body) });
  if (index < 5 || index > 8) continue;
  for (const block of blocks(body).filter(item => item.type === 'table')) {
    for (const row of block.rows) {
      const match = row[0]?.match(/^((?:[EPGC]|EC|EP)\d{2})(?:\s+(.+))?$/);
      if (!match) continue;
      const [, code, concept] = match;
      const prefix = ['BIO', 'PHY', 'EARTH', 'GIFT'][index - 5];
      const content = /^(C|EC)/.test(code);
      const title = ({ BIO: content ? row[3] : row[2], PHY: content ? row[2] : row[1], EARTH: row[1], GIFT: row[2] })[prefix];
      const unit = concept || ({ BIO: content ? row[2] : row[1], PHY: content ? row[1] : row[2], GIFT: row[1] })[prefix];
      const casel = prefix === 'GIFT' ? [] : [...row.at(-1)].filter(x => /^[A-E]$/.test(x)).map(x => labels[x.charCodeAt(0) - 65]);
      candidates.push({ id: `${prefix}-PLAN-${code}`, code, title, unit, subject, source, status: '候選', track: prefix === 'GIFT' ? unit : content ? '學科內容導向' : '課程活動導向', casel, blocks: [{ ...block, rows: [row] }] });
    }
  }
}

const pendingNeuro = original.split('## 4. ')[1].split('## 5. ')[0];
const pendingTable = blocks(pendingNeuro).find(item => item.type === 'table');
for (const [i, row] of pendingTable.rows.entries()) {
  candidates.push({ id: `BIO-NEURO-${i + 1}`, title: row[0], unit: '神經系統後續規劃', subject: '生物', status: '候選', source: '交接資料第 4 節', blocks: [{ ...pendingTable, rows: [row] }] });
}

const activities = ['課前情緒報到', '實驗小組角色輪替', '實驗失敗再出發', '科學觀點交流', '實驗安全與責任決定', '課後學習與情緒反思'];
activities.forEach((title, index) => resources.push({ id: `GENERAL-G0${index + 1}`, title, subject: '通用活動', status: '候選', source: '交接資料第 5 節與教師研習架構', blocks: [{ type: 'paragraph', text: `活動索引 G0${index + 1}。教師可參考教師研習架構與自然科班級經營規劃，選定技能、示範、練習與蒐集學習證據。` }] }));
for (const lesson of lessons) {
  resources.push({ id: `${lesson.id}-CASES`, title: `${lesson.title}｜生活與科學案例`, subject: '生活案例庫', status: '初擬', source: lesson.source, blocks: lesson.cases, related: lesson.id });
}
resources.push({ id: 'TEACHER-ASSESSMENT', title: '學習證據與成效檢核', subject: '教師資源', status: '參考資料', source: '自然科SEL十大面向與資源補全規劃.docx', blocks: resources.find(item => item.id === 'REF-12').blocks.filter((_, index, list) => {
  const start = list.findIndex(block => block.text?.startsWith('10 學習證據'));
  const end = list.findIndex((block, i) => i > start && block.type === 'heading');
  return start >= 0 && index >= start && (end < 0 || index < end);
}) });

const records = [...lessons, ...candidates, ...resources];
if (documents.length !== 16 || lessons.length !== 3 || candidates.length !== 122 || new Set(records.map(item => item.id)).size !== records.length || records.some(item => !item.title || !item.subject || !item.blocks.length)) {
  throw new Error(`Unexpected input or extraction: ${documents.length} sources, ${lessons.length} lessons, ${candidates.length} candidates, ${records.length} records. Empty blocks: ${records.filter(item => !item.blocks.length).map(item => item.id).join(', ')}`);
}
writeFileSync(new URL('../data.js', import.meta.url), `// Generated from the approved source with scripts/import-handoff.mjs.\nwindow.SEL_CATALOG = ${JSON.stringify(records, null, 2)};\n`);
