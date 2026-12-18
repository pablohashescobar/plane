import { applyView, labelNames, relativeTime, countByState } from './lib.mjs';

const $search = document.getElementById('search');
const $count = document.getElementById('count');
const $list = document.getElementById('list');
const $buttons = [...document.querySelectorAll('[data-state]')];

const view = { query: '', state: 'all' };
let issues = [];

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function render() {
  const shown = applyView(issues, view);
  $count.textContent = `Showing ${shown.length} of ${issues.length}`;
  $buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.state === view.state)));
  const counts = countByState(issues, view.query);
  document.querySelectorAll('[data-count]').forEach((c) => { c.textContent = counts[c.dataset.count]; });

  if (!shown.length) {
    const clear = el('button', { type: 'button', className: 'clear', textContent: 'Clear filters' });
    clear.addEventListener('click', () => { view.query = ''; view.state = 'all'; $search.value = ''; render(); $search.focus(); });
    $list.replaceChildren(el('li', { className: 'empty' }, el('p', { textContent: 'No matching issues.' }), clear));
    return;
  }
  $list.replaceChildren(...shown.map((i) => {
    const state = String(i.state || '').toLowerCase();
    const time = el('time', { dateTime: i.updatedAt, title: new Date(i.updatedAt).toLocaleString(), textContent: relativeTime(i.updatedAt) });
    return el('li', { className: `issue ${state}` },
      el('span', { className: 'num', textContent: `#${i.number}` }),
      el('div', { className: 'body' },
        el('span', { className: 'title', textContent: i.title }),
        el('span', { className: 'labels' },
          ...labelNames(i).map((n) => el('span', { className: 'chip', textContent: n })))),
      el('span', { className: 'meta' },
        el('span', { className: `state ${state}`, textContent: state }), time),
      el('a', { className: 'link', href: i.url, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open ↗' }),
    );
  }));
}

$search.addEventListener('input', () => { view.query = $search.value; render(); });
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== $search) { e.preventDefault(); $search.focus(); }
  if (e.key === 'Escape' && document.activeElement === $search) { $search.value = ''; view.query = ''; render(); }
});
$buttons.forEach((b) => b.addEventListener('click', () => { view.state = b.dataset.state; render(); }));

try {
  const res = await fetch('/api/issues');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  issues = await res.json();
  render();
} catch (err) {
  $count.textContent = `Failed to load issues: ${err.message}`;
}
