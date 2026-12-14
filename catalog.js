'use strict';

const subjects = ['生物', '理化', '地球科學'];
const records = (window.SEL_CATALOG || []).filter(record => subjects.includes(record.subject))
  .map(record => ({ ...record, ...window.SEL_WORD_LESSONS?.[record.id] }));
const filters = document.querySelector('#filters');
const query = document.querySelector('#query');
const subject = document.querySelector('#subject');
const material = document.querySelector('#material');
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

function renderEntry(record) {
  const item = make('details', null, 'entry');
  item.id = `material-${record.id}`;
  item.append(make('summary', `${record.id} · ${record.title}`));
  const tags = make('p');
  for (const value of [record.subject, record.status, record.grade, record.unit, record.track, record.duration].filter(Boolean)) {
    tags.append(make('span', value, 'tag'));
  }
  item.append(tags);
  if (record.casel?.length) item.append(make('p', record.casel.join('、')));
  item.append(make('p', `來源　${record.source}`));
  const navigation = make('nav');
  navigation.setAttribute('aria-label', `${record.id} 教材連結`);
  navigation.append(link('此教材的連結', `#material-${record.id}`));
  if (record.related) navigation.append(link('查看對應教案', `#material-${record.related}`));
  item.append(navigation);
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

function updateResults() {
  const words = query.value.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const available = searchable.filter(({ record, text }) => (!subject.value || record.subject === subject.value)
    && words.every(word => text.includes(word))).map(({ record }) => record);
  const previous = material.value;
  material.replaceChildren(new Option('選擇教材', ''));
  if (subject.value || words.length) {
    for (const record of available) material.add(new Option(`${record.title}（${record.status}）`, record.id));
  }
  material.disabled = material.options.length === 1;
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
    document.querySelector('#result-count').textContent = subject.value ? '請從教材選單開啟一份教材。' : '';
  }
}

function openLinkedEntry() {
  const hash = location.hash.slice(1);
  if (!hash.startsWith('material-')) return;
  const record = records.find(item => `material-${item.id}` === hash);
  if (!record) return;
  query.value = '';
  subject.value = record.subject;
  updateResults();
  material.value = record.id;
  updateResults();
  const entry = document.getElementById(hash);
  entry.scrollIntoView();
}

for (const value of subjects) subject.add(new Option(value, value));
filters.addEventListener('input', event => {
  if (event.target !== material) material.value = '';
  updateResults();
});
filters.addEventListener('submit', event => { event.preventDefault(); updateResults(); });
filters.addEventListener('reset', () => setTimeout(updateResults, 0));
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
  document.title = `${printable.id} 學生學習單｜自然科課程研發室`;
  document.body.classList.add('worksheet-page');
  printSheet.hidden = false;
} else {
  const initialSubject = new URLSearchParams(location.search).get('subject');
  if (subjects.includes(initialSubject)) subject.value = initialSubject;
  updateResults();
  openLinkedEntry();
}
