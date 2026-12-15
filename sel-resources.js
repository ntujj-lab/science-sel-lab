'use strict';

{
  const resources = window.SEL_EXTERNAL_RESOURCES;
  const categories = ['生物', '理化', '地球科學', '通用活動', '教師資源'];
  const filters = {
    query: document.querySelector('#resource-query'),
    theme: document.querySelector('#resource-theme'),
    category: document.querySelector('#resource-category'),
    stage: document.querySelector('#resource-stage'),
    region: document.querySelector('#resource-region')
  };
  const count = document.querySelector('#resource-count');
  const results = document.querySelector('#resource-results');

  for (const value of categories) filters.category.add(new Option(value, value));
  for (const value of new Set(resources.flatMap(item => item.stages))) filters.stage.add(new Option(value, value));
  for (const value of new Set(resources.map(item => item.region))) filters.region.add(new Option(value, value));
  const aiCount = resources.filter(item => item.theme === 'ai-sel').length;
  for (const option of filters.theme.options) {
    const total = option.value === 'ai-sel' ? aiCount : option.value === 'other' ? resources.length - aiCount : resources.length;
    option.textContent += `（${total}）`;
  }
  const selectedTheme = new URLSearchParams(location.search).get('theme');
  if (selectedTheme === 'ai-sel' || selectedTheme === 'other') filters.theme.value = selectedTheme;

  function element(tag, value = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function link(label, href) {
    const anchor = element('a', label);
    anchor.href = href;
    return anchor;
  }

  function activityList(title, activities) {
    const details = element('details');
    const steps = element('ol');
    steps.append(...activities.map(step => element('li', step)));
    details.append(element('summary', title), steps);
    return details;
  }

  function renderResource(item) {
    const card = element('article', '', 'card resource-card');
    card.id = item.id;
    const meta = [item.theme === 'ai-sel' ? 'AI × SEL' : '其他外部教材',
      item.region, item.stages.join('／'), item.kind, item.language].join(' · ');
    card.append(element('p', meta, 'resource-meta'), element('h4', item.title),
      element('p', item.provider, 'resource-meta'), element('p', item.summary),
      element('p', 'SEL 重點｜' + item.skills.join('、')));
    if (item.ai) card.append(element('p', 'AI 運用｜' + item.ai));
    if (item.stages.length > 1) card.append(element('p', '跨年段選用時，請依原教材年級選取活動。國小優先使用圖卡與單一比較，國中可再加入多筆證據與方案取捨。'));
    if (item.activities) card.append(activityList('原課程流程摘要', item.activities));
    const links = element('div', '', 'resource-links');
    links.append(link('來源頁', item.source));
    if (item.file) links.append(link('來源網站 PDF', item.file));
    if (item.materials) links.append(link(item.materials.title, item.materials.href));
    if (item.local) {
      const download = link('下載本站 PDF', item.local);
      download.download = '';
      links.append(download);
    }
    if (item.licenseUrl) links.append(link('授權說明', item.licenseUrl));
    if (item.module) links.append(link('對照本站 ' + item.module, 'lessons.html#material-' + item.module));
    card.append(activityList('自然科教學建議', item.steps), links, element('p', item.rights, 'resource-meta'));
    return card;
  }

  function render() {
    const terms = filters.query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches = resources.filter(item => {
      const searchText = [item.title, item.provider, item.summary, item.skills, item.steps, item.ai, item.activities,
        item.theme === 'ai-sel' ? 'AI × SEL 人工智慧 社會情緒學習' : '',
        item.category, item.region, item.stages, item.kind, item.module].flat().join(' ').toLocaleLowerCase();
      const type = item.theme === 'ai-sel' ? 'ai-sel' : 'other';
      return (!filters.theme.value || type === filters.theme.value)
        && (!filters.category.value || item.category === filters.category.value)
        && (!filters.stage.value || item.stages.includes(filters.stage.value))
        && (!filters.region.value || item.region === filters.region.value)
        && terms.every(term => searchText.includes(term));
    });
    count.textContent = `共 ${matches.length} 筆教材`;
    results.replaceChildren();
    if (!matches.length) {
      results.append(element('p', '找不到符合條件的教材。請調整關鍵字或篩選條件。'));
      return;
    }
    for (const category of categories) {
      const items = matches.filter(item => item.category === category);
      if (!items.length) continue;
      const group = element('section', '', 'resource-group');
      const cards = element('div', '', 'resource-cards');
      cards.append(...items.map(renderResource));
      group.append(element('h3', category), cards);
      results.append(group);
    }
  }

  filters.query.addEventListener('input', render);
  for (const select of [filters.category, filters.stage, filters.region]) select.addEventListener('change', render);
  function updateTheme() {
    const url = new URL(location.href);
    if (filters.theme.value) url.searchParams.set('theme', filters.theme.value);
    else url.searchParams.delete('theme');
    history.replaceState(null, '', url);
    render();
  }
  filters.theme.addEventListener('change', updateTheme);
  document.querySelector('#resource-clear').addEventListener('click', () => {
    for (const field of Object.values(filters)) field.value = '';
    updateTheme();
    filters.query.focus();
  });
  render();
  const target = document.getElementById(location.hash.slice(1));
  if (target && results.contains(target)) target.scrollIntoView();
}

