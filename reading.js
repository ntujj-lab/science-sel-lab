'use strict';

const readings = window.SEL_READINGS;
const grade = document.querySelector('#reading-grade');
const subject = document.querySelector('#reading-subject');
const topic = document.querySelector('#reading-topic');
const titles = document.querySelector('#reading-titles');
const count = document.querySelector('#reading-count');
const content = document.querySelector('#reading-content');

function node(tag, value = '', className = '') {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  return el;
}

function anchor(label, href) {
  const link = node('a', label);
  link.href = href;
  return link;
}

const gradeNames = ['', '國小一年級', '國小二年級', '國小三年級', '國小四年級', '國小五年級', '國小六年級', '國中七年級', '國中八年級', '國中九年級', '高中一年級', '高中二年級', '高中三年級'];
const availableGrades = [...new Set(readings.flatMap(item => item.grades))].sort((a, b) => a - b);
const elementaryScienceSubjects = new Set(['生物', '理化', '地球科學']);

function subjectForGrade(reading, year) {
  if (year >= 3 && year <= 6 && elementaryScienceSubjects.has(reading.subject)) return '自然';
  return reading.subject;
}

function setOptions(select, placeholder, options, selected) {
  select.replaceChildren(new Option(placeholder, ''));
  for (const [value, label] of options) select.add(new Option(label, value));
  if (options.some(([value]) => String(value) === String(selected))) select.value = selected;
}

function renderFilters(selection = {}) {
  setOptions(grade, '請選年級', availableGrades.map(value => [value, gradeNames[value]]), selection.grade);
  const year = Number(grade.value);
  const gradeMatches = readings.filter(item => item.grades.includes(year));
  const subjects = [...new Set(gradeMatches.map(item => subjectForGrade(item, year)))];
  setOptions(subject, '請選科目', subjects.map(value => [value, value]), selection.subject);
  subject.parentElement.hidden = !grade.value;
  const subjectMatches = gradeMatches.filter(item => subjectForGrade(item, year) === subject.value);
  const topicCounts = new Map();
  for (const item of subjectMatches) topicCounts.set(item.topic, (topicCounts.get(item.topic) || 0) + 1);
  setOptions(topic, '請選主題', [...topicCounts].map(([name, total]) => [name, `${name}（${total}）`]), selection.topic);
  topic.parentElement.hidden = !subject.value;
  const matches = subjectMatches.filter(item => item.topic === topic.value);
  count.textContent = topic.value ? `共 ${matches.length} 篇閱讀教材` : '';
  titles.replaceChildren();
  for (const reading of matches) {
    const item = node('li');
    item.append(anchor(reading.title, `#reading-${reading.id}`));
    titles.append(item);
  }
}

function quiz(reading) {
  const form = node('form', '', 'reading-test');
  form.setAttribute('aria-label', '閱讀測驗');
  const questions = [];
  reading.questions.forEach(([prompt, options], index) => {
    const fieldset = node('fieldset');
    fieldset.append(node('legend', `${index + 1}. ${prompt}`));
    const labels = options.map((text, choice) => {
      const label = node('label', '', 'reading-choice');
      const input = node('input');
      input.type = 'radio';
      input.name = `q${index}`;
      input.value = String(choice);
      const choiceText = reading.table ? `(${'ABCD'[choice]}) ${text}` : text;
      label.append(input, node('span', choiceText));
      fieldset.append(label);
      return label;
    });
    const result = node('p', '', 'reading-feedback');
    questions.push({labels, result});
    fieldset.append(result);
    form.append(fieldset);
  });
  const answer = node('button', '查看得分與解析');
  answer.type = 'submit';
  const reset = node('button', '重新作答');
  reset.type = 'reset';
  const score = node('p', '', 'reading-score');
  score.setAttribute('role', 'status');
  form.append(answer, reset, score);
  function clearFeedback() {
    score.textContent = '';
    questions.forEach(({labels, result}) => {
      result.textContent = '';
      labels.forEach(label => delete label.dataset.result);
    });
  }
  form.addEventListener('reset', clearFeedback);
  form.addEventListener('change', clearFeedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(form);
    const answers = reading.questions.map((_, index) => values.get(`q${index}`));
    const blank = answers.indexOf(null);
    if (blank >= 0) {
      score.textContent = `請先完成全部題目。第 ${blank + 1} 題尚未作答。`;
      form.querySelector(`input[name="q${blank}"]`).focus();
      return;
    }
    let correct = 0;
    reading.questions.forEach(([, options, key, explanation], index) => {
      const selected = Number(answers[index]);
      const right = selected === key;
      if (right) correct++;
      const {labels, result} = questions[index];
      labels.forEach(label => delete label.dataset.result);
      labels[key].dataset.result = 'correct';
      if (!right) labels[selected].dataset.result = 'incorrect';
      const answerText = reading.table ? `(${'ABCD'[key]}) ${options[key]}` : options[key];
      result.replaceChildren(node('strong', right ? '答對了' : '答錯了', right ? 'result-correct' : 'result-incorrect'),
        document.createTextNode(' 正確答案 '), node('mark', answerText), document.createTextNode(`。解析：${explanation}`));
    });
    score.textContent = `答對 ${correct} 題，共 ${answers.length} 題。各題下方有解析。`;
  });
  return form;
}

function evidenceTable({caption, headers, rows}) {
  const frame = node('div', '', 'reading-table-frame');
  const table = node('table');
  const headings = node('tr');
  const head = node('thead');
  const body = node('tbody');
  for (const title of headers) {
    const heading = node('th', title);
    heading.scope = 'col';
    headings.append(heading);
  }
  head.append(headings);
  for (const cells of rows) {
    const row = node('tr');
    row.append(...cells.map(cell => node('td', cell)));
    body.append(row);
  }
  table.append(node('caption', caption), head, body);
  frame.append(table);
  return frame;
}

function openReading() {
  const entry = readings.find(item => `#reading-${item.id}` === location.hash);
  if (entry) {
    const selectedGrade = Number(grade.value);
    const year = entry.grades.includes(selectedGrade) ? selectedGrade : entry.grades[0];
    renderFilters({grade: year, subject: subjectForGrade(entry, year), topic: entry.topic});
  }
  for (const link of titles.querySelectorAll('a')) {
    if (entry && link.hash === location.hash) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  content.replaceChildren();
  if (!entry) return;
  const currentGrade = Number(grade.value);
  const practice = currentGrade >= 7 && currentGrade <= 9 ? window.SEL_MIDDLE_READINGS?.[entry.id] : null;
  const reading = {...entry, ...practice, grade: gradeNames[currentGrade]};
  const article = node('article');
  article.id = `reading-${reading.id}`;
  const heading = node('h2', reading.title);
  heading.tabIndex = -1;
  article.append(heading, node('p', `${reading.grade}｜SEL：${reading.skill}`));
  const passage = node('div', '', 'reading-passage');
  const paragraphs = node('div', '', 'reading-paragraphs');
  paragraphs.append(...reading.text.map(value => node('p', value)));
  passage.append(node('h3', '閱讀短文'), paragraphs);
  if (reading.table) passage.append(evidenceTable(reading.table));
  article.append(passage, node('h3', currentGrade <= 2 ? '閱讀測驗' : '自然科素養題組'));
  if (reading.focus) article.append(node('p', `評量重點｜${reading.focus}`));
  article.append(quiz(reading));
  if (reading.reasoning) {
    const [prompt, response] = reading.reasoning;
    const model = node('details');
    model.append(node('summary', '看作答要點'), node('p', response));
    const extension = node('section', '', 'reading-reflection');
    extension.append(node('h3', '學科延伸題'), node('p', prompt), model);
    article.append(extension);
  }
  const reflection = node('section', '', 'reading-reflection');
  const example = node('details');
  example.append(node('summary', '看一個可能的回答'), node('p', reading.example));
  reflection.append(node('h3', 'SEL 反思（不計分）'), node('p', reading.reflection), example);
  article.append(reflection);
  if (reading.module) article.append(node('h3', '延伸活動'), anchor(`開啟 ${reading.module} 活動流程`, `lessons.html#material-${reading.module}`));
  if (reading.source) {
    const reference = node('p', '', 'reading-source');
    reference.append(anchor(reading.sourceLabel || '地震演練參考指引', reading.source));
    article.append(reference);
  }
  content.append(article);
  heading.focus({preventScroll:true});
  article.scrollIntoView();
}

function changeFilters(selection) {
  if (location.hash.startsWith('#reading-')) history.replaceState(null, '', location.pathname + location.search);
  content.replaceChildren();
  renderFilters(selection);
}

grade.addEventListener('change', () => changeFilters({grade: grade.value}));
subject.addEventListener('change', () => changeFilters({grade: grade.value, subject: subject.value}));
topic.addEventListener('change', () => changeFilters({grade: grade.value, subject: subject.value, topic: topic.value}));
window.addEventListener('hashchange', openReading);
renderFilters();
openReading();
