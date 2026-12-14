'use strict';

const weeklyPreview = document.querySelector('#weekly-preview');
const weeklyArchive = document.querySelector('#weekly-archive');
const weeklyEditions = [...window.SEL_WEEKLY_INSIGHTS].sort((first, second) => second.date.localeCompare(first.date));

function weeklyNode(tag, content = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = content;
  if (className) element.className = className;
  return element;
}

function weeklyLink(label, href) {
  const link = weeklyNode('a', label);
  link.href = href;
  return link;
}

function weeklyDate(value) {
  const date = weeklyNode('time', value);
  date.dateTime = value;
  return date;
}

function weeklyCards(edition, full) {
  const cards = weeklyNode('div', '', 'cards');
  for (const [index, entry] of edition.entries.entries()) {
    const card = weeklyNode('article', '', 'card');
    const anchor = `weekly-${edition.date}-${index + 1}`;
    if (full) card.id = anchor;
    card.append(weeklyNode(full ? 'h4' : 'h3', `${entry.region}｜${entry.title}`), weeklyNode('p', entry.kind, 'source-type'));
    if (full) {
      const summary = weeklyNode('p');
      summary.append(weeklyNode('strong', entry.kind === 'YouTube 影片' ? '影片摘要' : '內容摘要'), `　${entry.summary}`);
      const uses = weeklyNode('ul');
      for (const [label, text] of entry.applications) {
        const item = weeklyNode('li');
        item.append(weeklyNode('strong', label), `　${text}`);
        uses.append(item);
      }
      card.append(summary, weeklyNode('h5', '教育現場運用面向'), uses);
      for (const source of entry.sources) card.append(weeklyLink(source.label, source.href));
    } else {
      const details = weeklyLink('查看融入應用與來源', `insights.html#${anchor}`);
      details.setAttribute('aria-label', `查看「${entry.title}」的融入應用與來源`);
      card.append(weeklyNode('p', entry.summary), details);
    }
    cards.append(card);
  }
  return cards;
}

if (weeklyPreview && weeklyEditions.length) {
  const edition = weeklyEditions[0];
  const date = weeklyNode('p', '本期更新　', 'lead');
  date.append(weeklyDate(edition.date));
  weeklyPreview.append(date, weeklyCards(edition, false));
}

if (weeklyArchive) {
  for (const edition of weeklyEditions) {
    const section = weeklyNode('section', '', 'weekly-edition');
    const heading = weeklyNode('h3');
    heading.id = `weekly-${edition.date}`;
    heading.append(weeklyDate(edition.date));
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading, weeklyCards(edition, true));
    weeklyArchive.append(section);
  }
  if (location.hash.startsWith('#weekly-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

