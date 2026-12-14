'use strict';

const readings = window.SEL_READINGS;
const topics = document.querySelector('#reading-topics');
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

for (const topic of new Set(readings.map(reading => reading.topic))) {
  const card = node('section', '', 'card');
  const list = node('ul');
  for (const reading of readings.filter(item => item.topic === topic)) {
    const item = node('li');
    item.append(anchor(reading.title, `#reading-${reading.id}`));
    list.append(item);
  }
  card.append(node('h3', topic), list);
  topics.append(card);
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
  for (const link of topics.querySelectorAll('a')) {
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

window.addEventListener('hashchange', openReading);
openReading();

