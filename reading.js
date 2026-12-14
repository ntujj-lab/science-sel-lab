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

const gradeNames = ['', '國小一年級', '國小二年級', '國小三年級', '國小四年級', '國小五年級', '國小六年級', '國中七年級', '國中八年級', '國中九年級'];
const availableGrades = [...new Set(readings.flatMap(item => item.grades))].sort((a, b) => a - b);

function setOptions(select, placeholder, options, selected) {
  select.replaceChildren(new Option(placeholder, ''));
  for (const [value, label] of options) select.add(new Option(label, value));
  if (options.some(([value]) => String(value) === String(selected))) select.value = selected;
}

function renderFilters(selection = {}) {
  setOptions(grade, '請選年級', availableGrades.map(value => [value, gradeNames[value]]), selection.grade);
  const gradeMatches = readings.filter(item => item.grades.includes(Number(grade.value)));
  const subjects = [...new Set(gradeMatches.map(item => item.subject))];
  setOptions(subject, '請選科目', subjects.map(value => [value, value]), selection.subject);
  subject.parentElement.hidden = !grade.value;
  const subjectMatches = gradeMatches.filter(item => item.subject === subject.value);
  const topics = [...new Set(subjectMatches.map(item => item.topic))];
  setOptions(topic, '請選主題', topics.map(value => [value, value]), selection.topic);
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
  const feedback = [];
  reading.questions.forEach(([prompt, options], index) => {
    const fieldset = node('fieldset');
    fieldset.append(node('legend', `${index + 1}. ${prompt}`));
    for (const [choice, text] of options.entries()) {
      const label = node('label');
      const input = node('input');
      input.type = 'radio';
      input.name = `q${index}`;
      input.value = String(choice);
      label.append(input, node('span', text));
      fieldset.append(label);
    }
    const result = node('p', '', 'reading-feedback');
    feedback.push(result);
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
  form.addEventListener('reset', () => {
    score.textContent = '';
    feedback.forEach(element => { element.textContent = ''; });
  });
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
      const right = Number(answers[index]) === key;
      if (right) correct++;
      feedback[index].textContent = `${right ? '答對了。' : `參考答案是「${options[key]}」。`} ${explanation}`;
    });
    score.textContent = `答對 ${correct} 題，共 ${answers.length} 題。各題下方有解析。`;
  });
  return form;
}

function openReading() {
  const reading = readings.find(item => `#reading-${item.id}` === location.hash);
  if (reading) {
    const selectedGrade = Number(grade.value);
    renderFilters({grade: reading.grades.includes(selectedGrade) ? selectedGrade : reading.grades[0], subject: reading.subject, topic: reading.topic});
  }
  for (const link of titles.querySelectorAll('a')) {
    if (reading && link.hash === location.hash) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  content.replaceChildren();
  if (!reading) return;
  const article = node('article');
  article.id = `reading-${reading.id}`;
  const heading = node('h2', reading.title);
  heading.tabIndex = -1;
  article.append(heading, node('p', `${reading.grade}｜SEL：${reading.skill}`));
  const text = node('div', '', 'reading-passage');
  text.append(node('h3', '閱讀短文'), ...reading.text.map(value => node('p', value)));
  article.append(text, node('h3', '閱讀測驗'), quiz(reading));
  const reflection = node('section', '', 'reading-reflection');
  const example = node('details');
  example.append(node('summary', '看一個可能的回答'), node('p', reading.example));
  reflection.append(node('h3', 'SEL 反思'), node('p', reading.reflection), example);
  article.append(reflection, node('h3', '延伸活動'), anchor(`開啟 ${reading.module} 活動流程`, `lessons.html#material-${reading.module}`));
  if (reading.source) article.append(node('p'), anchor('地震演練參考指引', reading.source));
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

