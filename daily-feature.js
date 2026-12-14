'use strict';

const dailyFeature = document.querySelector('#daily-feature');

function isDailyFeature(hash) {
  return /^#daily-(?:feature|\d{4}-\d{2}-\d{2})$/.test(hash);
}

function syncDailyFeature() {
  if (!isDailyFeature(location.hash)) {
    if (dailyFeature.open) dailyFeature.close();
    return;
  }
  if (!dailyFeature.open) dailyFeature.showModal();
  const entry = document.getElementById(location.hash.slice(1));
  if (entry && entry !== dailyFeature && dailyFeature.contains(entry)) {
    const panel = entry.closest('details');
    if (panel) panel.open = true;
    entry.scrollIntoView({block: 'nearest'});
  }
}

window.addEventListener('hashchange', syncDailyFeature);
dailyFeature.addEventListener('close', () => {
  if (!isDailyFeature(location.hash)) return;
  history.replaceState(null, '', location.pathname + location.search);
  document.querySelector('.site-nav a[data-nav="daily"]')?.focus({preventScroll: true});
});
syncDailyFeature();

