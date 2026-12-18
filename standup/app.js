import { applyView } from '/lib.mjs';

const $search = document.getElementById('search');
const $count = document.getElementById('count');
const $list = document.getElementById('list');
const $toggles = document.querySelectorAll('.toggles button');

let issues = [];
let state = 'all';

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
function relativeDate(iso) {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  let diff = (ms - Date.now()) / 1000;
  const units = [['second', 60], ['minute', 60], ['hour', 24], ['day', 7], ['week', 4.345], ['month', 12], ['year', Infinity]];
  for (const [unit, size] of units) {
    if (Math.abs(diff) < size) return rtf.format(Math.round(diff), unit);
    diff /= size;
  }
}

const labelName = (l) => (typeof l === 'string' ? l : l?.name ?? '');

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
}

function render() {
  const shown = applyView(issues, { query: $search.value, state });
  $count.textContent = `Showing ${shown.length} of ${issues.length}`;
  $list.replaceChildren(
    ...shown.map((i) => {
      const st = String(i.state ?? '').toLowerCase();
      const date = el('time', { dateTime: i.updatedAt, title: new Date(i.updatedAt).toLocaleString(), textContent: relativeDate(i.updatedAt) });
      return el('li', { className: `issue ${st}` },
        el('span', { className: 'num', textContent: `#${i.number}` }),
        el('div', { className: 'body' },
          el('a', { className: 'title', href: i.url, target: '_blank', rel: 'noopener noreferrer', textContent: i.title }),
          el('div', { className: 'meta' },
            el('span', { className: `state ${st}`, textContent: st || 'unknown' }),
            ...(i.labels ?? []).map(labelName).filter(Boolean).map((n) => el('span', { className: 'chip', textContent: n })),
            date,
          ),
        ),
      );
    }),
  );
  if (!shown.length) {
    const q = $search.value.trim();
    const what = [q && `matching "${q}"`, state !== 'all' && `in ${state}`].filter(Boolean).join(' ');
    $list.append(el('li', { className: 'empty', textContent: what ? `No issues ${what}.` : 'No issues.' }));
  }
}

$search.addEventListener('input', render);
$toggles.forEach((b) => b.addEventListener('click', () => {
  state = b.dataset.state;
  $toggles.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  render();
}));

try {
  const res = await fetch('/api/issues');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  issues = await res.json();
  render();
} catch (err) {
  $count.textContent = `Failed to load issues: ${err.message}`;
}
