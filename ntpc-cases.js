'use strict';

const units = document.querySelector('#handbook-units');
const picker = document.querySelector('#unit');

function element(tag, value) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
}

for (const [index, unit] of window.NTPC_SEL.units.entries()) {
  const group = element('details');
  group.id = `unit-${index + 1}`;
  picker.add(new Option(`${unit.name}（${unit.cases.length} 則）`, group.id));
  group.append(element('summary', `${unit.name}（${unit.cases.length} 則）`));
  for (const [id, title, grade, pages, activity, sel, digital] of unit.cases) {
    const article = element('article');
    article.id = `ntpc-${id}`;
    const h3 = element('h3', title);
    h3.tabIndex = -1;
    article.append(h3);
    article.append(element('p', `${grade}・原手冊第 ${pages} 頁`));
    const fields = element('dl');
    for (const [label, value] of [['學習活動', activity], ['SEL 重點', sel], ['AI／數位運用', digital]]) {
      if (value) fields.append(element('dt', label), element('dd', value));
    }
    article.append(fields);
    const steps = window.NTPC_ACTIVITY_STEPS?.[id];
    if (steps?.length) {
      const list = element('ol');
      for (const step of steps) list.append(element('li', step));
      article.append(element('h4', '課例活動流程摘要'), list);
    }
    const related = Object.entries(window.NTPC_SEL.connections).filter(([, ids]) => ids.includes(id)).map(([code]) => code);
    if (related.length) {
      const links = element('p', '本站對照模組　');
      for (const code of related) {
        const a = element('a', code);
        a.href = `lessons.html#material-${code}`;
        links.append(a, ' ');
      }
      article.append(links);
    }
    group.append(article);
  }
  units.append(group);
}

function showTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !units.contains(target)) return;
  const group = target.closest('details');
  group.open = true;
  picker.value = group.id;
  target.scrollIntoView();
}

picker.addEventListener('change', () => {
  if (!picker.value) return;
  if (location.hash === `#${picker.value}`) showTarget();
  else location.hash = picker.value;
});
window.addEventListener('hashchange', showTarget);
showTarget();

