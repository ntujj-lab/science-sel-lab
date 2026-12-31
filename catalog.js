'use strict';

const curriculum = window.SEL_CURRICULUM || {modules: [], strategies: [], notes: []};
const handbook = window.NTPC_SEL || {units: [], connections: {}};
const handbookById = new Map(handbook.units.flatMap(unit => unit.cases).map(item => [item[0], item]));
const subjects = ['生活', '自然', '生物', '理化', '物理', '地球科學', '核心策略'];
const original = (window.SEL_CATALOG || []).filter(record => subjects.includes(record.subject));
const existingById = new Map(original.map(record => [record.id, record]));
const modules = curriculum.modules.map(row => {
  const id = row.既有教案編號 || row.盤點編號;
  const existing = existingById.get(id);
  const wordLesson = window.SEL_WORD_LESSONS?.[id];
  const draft = !row.既有教案編號 ? window.SEL_SUBJECT_LESSON_DRAFTS?.[row.盤點編號] : null;
  return {
    ...draft, ...existing, ...wordLesson, id, code: row.盤點編號,
    title: row.SEL融入活動, subject: row.學科, stage: row.學習階段,
    unit: row.課程單元, status: existing?.status || (draft ? '初擬' : row.研發狀態),
    priority: row.開發優先 === '優先', inventory: row,
    cases: (handbook.connections[row.盤點編號] || []).map(id => handbookById.get(id)).filter(Boolean),
    source: draft ? `本站依《國小國中自然科SEL課程研發總表》設計・${draft.publishedDate}`
      : '國小國中自然科SEL課程研發總表・220模組總表',
    blocks: wordLesson?.blocks || existing?.blocks || draft?.blocks || []
  };
});
const masterIds = new Set(modules.map(record => record.id));
const strategies = curriculum.strategies.map(row => ({
  id: row.策略編號, title: row.策略, subject: '核心策略', status: '策略參考',
  source: '國小國中自然科SEL課程研發總表・20核心策略',
  blocks: ['具體運用方式', '適合單元', 'CASEL能力'].map(key => ({type: 'paragraph', text: `${key}　${row[key]}`}))
}));
const supplements = original.filter(record => !masterIds.has(record.id)).map(record => ({...record, supplemental: true}));
const kanghsuanRefs = (window.SEL_KANGHSUAN_CATALOG || []).map(item => ({
  id: item.id, title: item.title, stage: item.stage, subject: item.subject,
  status: '外部參考', externalRef: true, casel: item.casel,
  source: '康軒文教 SEL 教學資源網（僅提供外部連結與摘要，版權歸原出版社所有）',
  externalSource: item.source, externalFile: item.file,
  blocks: [{type: 'paragraph', text: item.summary}]
}));
const hanlinRefs = (window.SEL_HANLIN_CATALOG || []).map(item => ({
  id: item.id, title: item.title, stage: item.stage, subject: item.subject,
  status: '外部參考', externalRef: true, provider: '翰林出版', casel: item.casel,
  source: '翰林出版《SEL 幸福共好計畫》（僅提供外部連結與摘要，版權歸原出版社所有）',
  externalSource: item.source, externalFile: item.file,
  blocks: [{type: 'paragraph', text: item.summary}]
}));
const records = [...modules, ...strategies, ...supplements, ...kanghsuanRefs, ...hanlinRefs];
const filters = document.querySelector('#filters');
const query = document.querySelector('#query');
const stage = document.querySelector('#stage');
const subject = document.querySelector('#subject');
const material = document.querySelector('#material');
const subjectField = document.querySelector('#subject-field');
const materialField = document.querySelector('#material-field');
const results = document.querySelector('#results');
const more = document.querySelector('#show-more');
const printSheet = document.querySelector('#print-sheet');
const pageSize = 18;
let offset = 0;
let matches = [];

function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function link(text, href) {
  const anchor = make('a', text);
  anchor.href = href;
  return anchor;
}

function statusLabel(record) {
  return record.status === '候選' && record.cases?.length ? `案例（${record.cases.length}）` : record.status;
}

function lessonCount(record) {
  const lessonIds = new Set();
  if (record.worksheet || existingById.has(record.inventory?.既有教案編號)) lessonIds.add(record.id);
  if (existingById.get(record.related)?.worksheet) lessonIds.add(record.related);
  return lessonIds.size + (record.cases?.length || 0);
}

function renderGradeSevenProgress() {
  const gradeSeven = modules.filter(record => record.stage === '國中七年級' && record.subject === '生物');
  const completed = gradeSeven.filter(record => record.worksheet);
  const next = gradeSeven.find(record => !record.worksheet);
  document.querySelector('#grade-seven-count').textContent =
    `共 ${gradeSeven.length} 個主題，${completed.length} 個已有本站教案，${gradeSeven.length - completed.length} 個待開發。`;
  const nextTopic = document.querySelector('#grade-seven-next');
  if (next) {
    nextTopic.append('下一個待開發主題　', link(`${next.code} ${next.unit}`, `#material-${next.id}`));
  } else {
    nextTopic.textContent = '七年級生物主題已全數收錄本站教案。';
  }
  const list = document.querySelector('#grade-seven-topics');
  for (const record of gradeSeven) {
    const item = make('li');
    item.append(link(`${record.code} ${record.unit}`, `#material-${record.id}`),
      make('span', record.worksheet ? '教案已上架' : '待開發', record.worksheet ? 'progress-drafted' : ''));
    list.append(item);
  }
}

function renderCurriculumProgress() {
  const completed = modules.filter(record => record.worksheet).length;
  document.querySelector('#curriculum-progress').textContent =
    `研發總表共 ${modules.length} 個主題，${completed} 個已有本站教案。`;
}

function renderBlocks(target, blocks) {
  for (const block of blocks) {
    if (block.type !== 'table') {
      target.append(make(block.type === 'heading' ? 'h4' : 'p', block.text));
      continue;
    }
    const frame = make('div', null, 'table-frame');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', block.headers.join('、'));
    const table = make('table');
    const head = table.createTHead().insertRow();
    for (const title of block.headers) {
      const cell = make('th', title);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for (const values of block.rows) {
      const row = body.insertRow();
      for (const value of values) row.insertCell().textContent = value.replace(/^；+$/, '\u00a0');
    }
    frame.append(table);
    target.append(frame);
  }
}

function renderAnalysis(item, analysis) {
  item.append(make('h3', '課例對照與備課分析'));
  item.append(make('p', analysis.comparison), make('p', analysis.strategy), make('p', analysis.track));
  const competencies = make('dl', null, 'inventory');
  for (const [name, evidence] of analysis.competencies) competencies.append(make('dt', name), make('dd', evidence));
  item.append(competencies, make('h3', '建議活動流程（30 分鐘）'));
  const steps = make('ol');
  for (const [title, description] of analysis.steps) {
    const step = make('li');
    const summary = make('strong', title);
    step.append(summary, '　', description);
    steps.append(step);
  }
  item.append(steps, make('h3', '學習證據與評量'), make('p', analysis.assessment));
  item.append(link('教育部 115 年度學校地震避難掩護演練實施計畫（轉知）', analysis.guidance));
}

const evidenceByAbility = {
  A: '說出一項感受或卡點，並分清楚感受與觀察。',
  B: '記下一個困難和一次策略調整，再說明下一步。',
  C: '重述一項不同的觀點或需求，指出理解它所用的線索。',
  D: '說明自己的分工，再向同伴提出一句澄清、求助或回饋。',
  E: '用一項證據支持選擇，並解釋可能後果。'
};

function activityFlow(record) {
  if (record.worksheet) {
    const table = record.blocks.find(block => block.type === 'table' && block.headers.some(header => /^教學(內容|活動)$/.test(header)));
    return {heading: '原教案活動流程', steps: table?.rows.map(([time, task]) => `${time}：${task}`) || []};
  }
  if (record.subject === '核心策略') {
    const method = record.blocks[0].text.replace(/^具體運用方式\s+/, '');
    const topics = record.blocks[1].text.replace(/^適合單元\s+/, '');
    return {heading: '策略練習步驟', steps: [
      `選一個適合的單元（${topics}），說明這次要完成的學科任務。`,
      `示範並請學生試做「${record.title}」：${method}。`,
      '請學生用一句話或一筆作品記錄說明用了什麼策略、哪裡有效，以及下次想怎麼調整。'
    ]};
  }
  const row = record.inventory;
  const topic = record.unit || record.title;
  const strategy = row?.運用策略 || record.track || '探究與學習反思';
  const task = window.SEL_ACTIVITY_TASKS?.[record.code];
  let start = `用「${topic}」的圖卡、情境或預備資料帶出「${record.title}」，請學生先說出一項觀察或提問。`;
  if (/預測|POE/.test(strategy)) start = `呈現「${topic}」的現象或資料，先各自預測並寫下理由，保留原始想法供後續比對。`;
  else if (/同理|利害關係人|角色扮演|SSI/.test(strategy)) start = `提供「${topic}」的情境和不同角色資料，先確認各角色在意的事及可能受到的影響。`;
  else if (/目標|SMART|自我監控/.test(strategy)) start = `說明「${record.title}」任務與記錄方式，請學生先設定一項能檢查的目標。`;
  const backup = record.blocks.find(block => block.type === 'table');
  const descriptor = backup?.headers.findIndex(header => /練習|學習證據|策略/.test(header));
  const detail = descriptor >= 0 ? backup.rows[0]?.[descriptor] : null;
  const practice = task || (detail ? `以「${record.title}」為任務，教師示範「${detail}」，學生依據教材資料完成一次練習，記下理由或調整。`
    : `依「${record.title}」的候選設計，請學生比較兩筆「${topic}」的資料或兩種作法，選一項證據和同伴交換想法。`);
  const codes = row?.能力代碼?.match(/[A-E]/g) || [];
  const evidence = codes.length ? evidenceByAbility[codes.at(-1)] : '用一項資料或作品說明今天試了什麼，以及下次會保留或調整的地方。';
  return {heading: '建議活動流程（供備課）', steps: [start, practice, evidence]};
}

function renderEntry(record) {
  const item = make('details', null, 'entry');
  item.id = `material-${record.id}`;
  const code = record.code && record.code !== record.id ? `${record.code} / ${record.id}` : record.id;
  item.append(make('summary', `${code} · ${record.title}`));
  const tags = make('p');
  for (const value of [record.stage, record.subject, statusLabel(record), record.priority && '優先開發', record.supplemental && '補充盤點', record.unit, record.track, record.duration].filter(Boolean)) {
    tags.append(make('span', value, 'tag'));
  }
  item.append(tags);
  if (record.casel?.length) item.append(make('p', record.casel.join('、')));
  item.append(make('p', `來源　${record.source}`));
  const navigation = make('nav');
  navigation.setAttribute('aria-label', `${record.id} 教材連結`);
  navigation.append(link('此教材的連結', `#material-${record.id}`));
  if (record.related) navigation.append(link('查看對應教案', `#material-${record.related}`));
  if (record.externalSource) navigation.append(link('康軒來源頁', record.externalSource));
  if (record.externalFile) navigation.append(link('來源網站 PDF', record.externalFile));
  item.append(navigation);
  if (record.supplemental && record.status === '候選') {
    item.append(make('p', '適用年段待確認。此筆為供備課參考的候選活動。'));
  }
  if (record.inventory) {
    const row = record.inventory;
    const inventory = make('dl', null, 'inventory');
    for (const [label, value] of [
      ['策略', row.運用策略], ['CASEL 能力', row.CASEL能力], ['總表學期', row.學期],
      ['總表研發狀態', row.研發狀態], ['融入軌道', row.融入軌道], ['課綱代碼', row['課綱代碼（待核）'] || '待核對']
    ]) inventory.append(make('dt', label), make('dd', value));
    item.append(inventory);
    if (!record.blocks.length && !window.SEL_LESSON_ANALYSIS?.[record.id]) item.append(make('p', record.cases?.length ? '可先參考下列外部課例。本項的教案與學習單待補。' : '本項為候選模組，教案與學習單待補。'));
  }
  if (record.cases?.length) {
    item.append(make('h3', '新北市 AI × SEL 參考課例（原授課年級）'));
    const list = make('ul');
    for (const [id, title, grade] of record.cases) {
      const entry = make('li');
      entry.append(link(`${title}（${grade}）`, `ntpc-cases.html#ntpc-${id}`));
      list.append(entry);
    }
    item.append(list);
  }
  const analysis = window.SEL_LESSON_ANALYSIS?.[record.id];
  if (analysis) renderAnalysis(item, analysis);
  else {
    const flow = activityFlow(record);
    if (flow.steps.length) {
      const list = make('ol');
      for (const step of flow.steps) list.append(make('li', step));
      item.append(make('h3', flow.heading), list);
    }
  }
  if (record.worksheet) item.append(make('h3', '教師教案'));
  renderBlocks(item, record.blocks);
  if (record.worksheet) {
    const worksheet = make('details', null, 'sheet');
    worksheet.append(make('summary', '學生學習單'), link('開啟學習單列印版', `?worksheet=${record.id}`));
    renderBlocks(worksheet, record.worksheet);
    item.append(worksheet);
  }
  return item;
}

const searchable = records.map(record => ({ record, text: JSON.stringify(record).normalize('NFKC').toLowerCase() }));

function appendPage() {
  results.append(...matches.slice(offset, offset + pageSize).map(renderEntry));
  offset = Math.min(matches.length, offset + pageSize);
  more.hidden = offset >= matches.length;
  document.querySelector('#result-count').textContent = matches.length ? `共 ${matches.length} 筆，已顯示 ${offset} 筆。` : '找不到符合條件的教材。';
}

function updateSubjects() {
  const previous = subject.value;
  const available = stage.value ? [...new Set(records.filter(record => record.stage === stage.value).map(record => record.subject))] : [];
  subject.replaceChildren(new Option('選擇學科', ''));
  for (const name of available) subject.add(new Option(name, name));
  if (available.includes(previous)) subject.value = previous;
  subject.disabled = !available.length;
  subjectField.hidden = subject.disabled;
}

function updateResults() {
  const words = query.value.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const available = searchable.filter(({ record, text }) => (!subject.value || record.subject === subject.value)
    && (!stage.value || record.stage === stage.value)
    && words.every(word => text.includes(word))).map(({ record }) => record);
  const previous = material.value;
  material.replaceChildren(new Option('選擇教材', ''));
  if (subject.value) {
    const primary = make('optgroup');
    const extra = make('optgroup');
    const external = make('optgroup');
    const hanlin = make('optgroup');
    primary.label = '研發總表與核心策略';
    extra.label = '歷次補充盤點';
    external.label = '康軒外部參考（版權歸原出版社）';
    hanlin.label = '翰林外部參考（版權歸原出版社）';
    for (const record of available) {
      const total = lessonCount(record);
      const option = new Option(record.externalRef
        ? `${record.id}　${record.title}（外部連結）`
        : `${record.code || record.id}　${record.title}${record.priority ? '　優先開發　' : ''}（${total}）`, record.id);
      if (!total && !record.externalRef) option.dataset.empty = '';
      (record.externalRef ? (record.provider === '翰林出版' ? hanlin : external) : record.supplemental ? extra : primary).append(option);
    }
    for (const group of [primary, extra, external, hanlin]) if (group.children.length) material.append(group);
  }
  material.disabled = material.options.length === 1;
  materialField.hidden = material.disabled;
  if (available.some(record => record.id === previous)) material.value = previous;
  results.replaceChildren();
  offset = 0;
  if (material.value) {
    const item = renderEntry(available.find(record => record.id === material.value));
    item.open = true;
    results.append(item);
    more.hidden = true;
    document.querySelector('#result-count').textContent = '已開啟教材。';
  } else if (words.length) {
    matches = available;
    appendPage();
  } else {
    more.hidden = true;
    document.querySelector('#result-count').textContent = subject.value ? '請從教材選單開啟一份教材。'
      : stage.value ? '請選擇這個學習階段的學科。' : '';
  }
}

function openLinkedEntry() {
  const hash = location.hash.slice(1);
  if (!hash.startsWith('material-')) return;
  const record = records.find(item => `material-${item.id}` === hash || (item.code && `material-${item.code}` === hash));
  if (!record) return;
  stage.value = record.stage || '';
  updateSubjects();
  if (record.stage) {
    query.value = '';
    subject.value = record.subject;
    updateResults();
    material.value = record.id;
    updateResults();
  } else {
    query.value = record.id;
    updateResults();
  }
  const entry = document.getElementById(`material-${record.id}`);
  if (entry) {
    entry.open = true;
    entry.scrollIntoView();
  }
}

for (const value of new Set(modules.map(record => record.stage))) stage.add(new Option(value, value));
const noteList = document.querySelector('#curriculum-notes');
for (const note of curriculum.notes) noteList.append(make('dt', note.項目), make('dd', note.說明));
renderGradeSevenProgress();
renderCurriculumProgress();
filters.addEventListener('input', event => {
  if (event.target === stage) {
    subject.value = '';
    updateSubjects();
  }
  if (event.target !== material) material.value = '';
  updateResults();
});
filters.addEventListener('submit', event => { event.preventDefault(); updateResults(); });
filters.addEventListener('reset', () => setTimeout(() => { updateSubjects(); updateResults(); }, 0));
more.addEventListener('click', appendPage);
window.addEventListener('hashchange', openLinkedEntry);
const worksheetId = new URLSearchParams(location.search).get('worksheet');
const printable = records.find(record => record.id === worksheetId && record.worksheet);
if (printable) {
  const actions = make('div', null, 'print-actions');
  const print = make('button', '列印學生學習單');
  print.type = 'button';
  print.addEventListener('click', () => window.print());
  const currentPage = location.href.split(/[?#]/)[0];
  actions.append(print, link('返回教師教案', `${currentPage}#material-${printable.id}`));
  printSheet.append(actions, make('h1', `${printable.id} · ${printable.title}`));
  renderBlocks(printSheet, printable.worksheet);
  document.title = `${printable.id} 學生學習單｜自然科課程SEL融入實驗室`;
  document.body.classList.add('worksheet-page');
  printSheet.hidden = false;
} else {
  const initialSubject = new URLSearchParams(location.search).get('subject');
  const matchingStages = [...new Set(modules.filter(record => record.subject === initialSubject).map(record => record.stage))];
  if (matchingStages.length === 1) stage.value = matchingStages[0];
  updateSubjects();
  if (matchingStages.length === 1) subject.value = initialSubject;
  updateResults();
  openLinkedEntry();
}

