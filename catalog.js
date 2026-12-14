'use strict';

const records = window.SEL_CATALOG || [];
const filters = document.querySelector('#filters');
const query = document.querySelector('#query');
const subject = document.querySelector('#subject');
const track = document.querySelector('#track');
const fixedSubject = document.body.dataset.catalogSubject;
const status = document.querySelector('#status');
const results = document.querySelector('#results');
const more = document.querySelector('#show-more');
const printSheet = document.querySelector('#print-sheet');
const subjects = ['生物', '理化', '地球科學', '資優教育', '理論與策略', '通用活動', '生活案例庫', '教師資源', '研發紀錄'];
const statuses = ['候選', '初擬', '已定稿', '已試教', '修訂中', '參考資料'];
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
  if (record.attachment) {
    const attachment = link('下載原始 Word', record.attachment);
    attachment.download = '';
    navigation.append(attachment);
  }
  item.append(navigation);
  if (record.worksheet) item.append(make('h3', '教師教案'));
  renderBlocks(item, record.blocks);
  if (record.worksheet) {
    const worksheet = make('section', null, 'sheet');
    worksheet.append(make('h3', '學生學習單'), link('開啟學習單列印版', `?worksheet=${record.id}`));
    renderBlocks(worksheet, record.worksheet);
    item.append(worksheet);
  }
  return item;
}

const pageRecords = fixedSubject ? records.filter(record => record.subject === fixedSubject) : records;
const searchable = pageRecords.map(record => ({ record, text: JSON.stringify(record).normalize('NFKC').toLowerCase() }));

function appendPage() {
  results.append(...matches.slice(offset, offset + pageSize).map(renderEntry));
  offset = Math.min(matches.length, offset + pageSize);
  more.hidden = offset >= matches.length;
  document.querySelector('#result-count').textContent = matches.length ? `共 ${matches.length} 筆，已顯示 ${offset} 筆。` : '找不到符合條件的教材。';
}

function updateResults() {
  const words = query.value.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean);
  matches = searchable.filter(({ record, text }) => (!subject?.value || record.subject === subject.value)
    && (!track?.value || record.track?.includes(track.value)) && (!status.value || record.status === status.value)
    && words.every(word => text.includes(word))).map(({ record }) => record);
  results.replaceChildren();
  offset = 0;
  appendPage();
}

function openLinkedEntry() {
  const hash = location.hash.slice(1);
  if (!hash.startsWith('material-')) return;
  const record = pageRecords.find(item => `material-${item.id}` === hash);
  if (!record) return;
  query.value = record.id;
  if (subject) subject.value = '';
  if (track) track.value = '';
  status.value = '';
  updateResults();
  const entry = document.getElementById(hash);
  entry.open = true;
  entry.scrollIntoView();
}

if (subject) for (const value of subjects) subject.add(new Option(value, value));
for (const value of statuses) status.add(new Option(value, value));
const progress = document.querySelector('#progress-counts');
if (progress) for (const value of statuses.slice(0, 5)) {
  const count = make('div');
  count.append(make('dt', value), make('dd', String(records.filter(record => record.status === value && record.subject !== '生活案例庫').length)));
  progress.append(count);
}
filters.addEventListener('input', updateResults);
filters.addEventListener('submit', event => { event.preventDefault(); updateResults(); });
filters.addEventListener('reset', () => setTimeout(updateResults, 0));
more.addEventListener('click', appendPage);
window.addEventListener('hashchange', openLinkedEntry);
const worksheetId = new URLSearchParams(location.search).get('worksheet');
const printable = pageRecords.find(record => record.id === worksheetId && record.worksheet);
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
  updateResults();
  openLinkedEntry();
}
