// Pure helpers for the standup board. No DOM, no Node APIs — usable in browser and Node.

export const STATES = ['open', 'closed', 'all'];

/** Return a new array sorted by updatedAt, newest first. Invalid/missing dates sort last. */
export function sortNewestFirst(issues) {
  const t = (i) => {
    const v = Date.parse(i?.updatedAt);
    return Number.isNaN(v) ? -Infinity : v;
  };
  return [...issues].sort((a, b) => t(b) - t(a));
}

/** Case-insensitive substring match on title. Empty/whitespace query matches everything. */
export function filterBySearch(issues, query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return [...issues];
  return issues.filter((i) => String(i?.title ?? '').toLowerCase().includes(q));
}

/** Filter by state: 'open' | 'closed' | 'all' (case-insensitive). Data states are OPEN/CLOSED. */
export function filterByState(issues, state = 'all') {
  const s = String(state ?? 'all').toLowerCase();
  if (s === 'all') return [...issues];
  return issues.filter((i) => String(i?.state ?? '').toLowerCase() === s);
}

/** Apply state + search filters, then sort newest first. */
export function applyView(issues, { query = '', state = 'all' } = {}) {
  return sortNewestFirst(filterBySearch(filterByState(issues, state), query));
}

/** Normalise labels: accepts strings or {name, color} objects. */
export function labelNames(issue) {
  return (issue?.labels ?? [])
    .map((l) => (typeof l === 'string' ? l : l?.name))
    .filter(Boolean);
}

/** Human relative time, e.g. "3 days ago". `now` is injectable for tests. */
export function relativeTime(iso, now = Date.now()) {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';
  const diff = Math.round((then - now) / 1000);
  const units = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1],
  ];
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs || unit === 'second') {
      return rtf.format(Math.round(diff / secs), unit);
    }
  }
  return '';
}

/** Counts per state toggle for the current search query: { open, closed, all }. */
export function countByState(issues, query = '') {
  const hits = filterBySearch(issues, query);
  return {
    open: filterByState(hits, 'open').length,
    closed: filterByState(hits, 'closed').length,
    all: hits.length,
  };
}
