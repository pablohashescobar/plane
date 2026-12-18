// Pure helpers for the standup board. No side effects, no input mutation.

/** Return a new array sorted by updatedAt, newest first. Invalid dates sort last. */
export function sortNewestFirst(issues) {
  const t = (i) => {
    const ms = Date.parse(i?.updatedAt);
    return Number.isNaN(ms) ? -Infinity : ms;
  };
  return [...issues].sort((a, b) => t(b) - t(a));
}

/** Case-insensitive substring match on title. Empty/blank query returns all. */
export function filterBySearch(issues, query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return [...issues];
  return issues.filter((i) => String(i?.title ?? '').toLowerCase().includes(q));
}

/** state: 'open' | 'closed' | 'all' (case-insensitive). Unknown values behave as 'all'. */
export function filterByState(issues, state) {
  const s = String(state ?? 'all').toLowerCase();
  if (s !== 'open' && s !== 'closed') return [...issues];
  return issues.filter((i) => String(i?.state ?? '').toLowerCase() === s);
}

/** Convenience: apply state + search filters, then sort. */
export function applyView(issues, { query = '', state = 'all' } = {}) {
  return sortNewestFirst(filterBySearch(filterByState(issues, state), query));
}
