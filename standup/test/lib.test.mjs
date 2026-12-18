import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortNewestFirst, filterBySearch, filterByState, applyView, labelNames, relativeTime, countByState } from '../lib.mjs';

const issues = [
  { number: 1, title: 'Fix login bug', state: 'OPEN', updatedAt: '2024-01-10T00:00:00Z', labels: [] },
  { number: 2, title: 'Add dark mode', state: 'CLOSED', updatedAt: '2024-03-01T00:00:00Z', labels: [{ name: 'ui' }] },
  { number: 3, title: 'LOGIN page redesign', state: 'OPEN', updatedAt: '2024-02-15T12:00:00Z', labels: ['ui', 'design'] },
  { number: 4, title: 'Update docs', state: 'CLOSED', updatedAt: '2023-12-31T23:59:59Z', labels: [] },
];
const nums = (xs) => xs.map((i) => i.number);

test('sortNewestFirst orders by updatedAt descending', () => {
  assert.deepEqual(nums(sortNewestFirst(issues)), [2, 3, 1, 4]);
});

test('sortNewestFirst does not mutate input', () => {
  const copy = [...issues];
  sortNewestFirst(issues);
  assert.deepEqual(issues, copy);
});

test('sortNewestFirst puts invalid/missing dates last', () => {
  const out = sortNewestFirst([{ number: 9 }, ...issues, { number: 8, updatedAt: 'nope' }]);
  assert.deepEqual(nums(out).slice(0, 4), [2, 3, 1, 4]);
  assert.deepEqual(new Set(nums(out).slice(4)), new Set([8, 9]));
});

test('sortNewestFirst handles empty array', () => {
  assert.deepEqual(sortNewestFirst([]), []);
});

test('filterBySearch is case-insensitive over title', () => {
  assert.deepEqual(nums(filterBySearch(issues, 'login')), [1, 3]);
  assert.deepEqual(nums(filterBySearch(issues, 'LoGiN')), [1, 3]);
  assert.deepEqual(nums(filterBySearch(issues, 'DARK')), [2]);
});

test('filterBySearch with empty/blank query returns all', () => {
  assert.equal(filterBySearch(issues, '').length, 4);
  assert.equal(filterBySearch(issues, '   ').length, 4);
  assert.equal(filterBySearch(issues, undefined).length, 4);
});

test('filterBySearch with no match returns empty', () => {
  assert.deepEqual(filterBySearch(issues, 'zzz'), []);
});

test('filterBySearch only searches title, not labels', () => {
  assert.deepEqual(filterBySearch(issues, 'design'), [issues[2]]); // title "redesign"
  assert.deepEqual(filterBySearch(issues, 'ui'), []);
});

test('filterByState open/closed map to uppercase data states', () => {
  assert.deepEqual(nums(filterByState(issues, 'open')), [1, 3]);
  assert.deepEqual(nums(filterByState(issues, 'closed')), [2, 4]);
});

test('filterByState all (and default) returns everything', () => {
  assert.equal(filterByState(issues, 'all').length, 4);
  assert.equal(filterByState(issues).length, 4);
});

test('filterByState accepts uppercase argument', () => {
  assert.deepEqual(nums(filterByState(issues, 'OPEN')), [1, 3]);
});

test('applyView combines filters and sorts', () => {
  assert.deepEqual(nums(applyView(issues, { query: 'login', state: 'open' })), [3, 1]);
  assert.deepEqual(nums(applyView(issues, { query: 'login', state: 'closed' })), []);
  assert.deepEqual(nums(applyView(issues)), [2, 3, 1, 4]);
});

test('labelNames accepts strings and objects', () => {
  assert.deepEqual(labelNames(issues[1]), ['ui']);
  assert.deepEqual(labelNames(issues[2]), ['ui', 'design']);
  assert.deepEqual(labelNames({}), []);
});

test('relativeTime formats past dates', () => {
  const now = Date.parse('2024-01-20T00:00:00Z');
  assert.equal(relativeTime('2024-01-18T00:00:00Z', now), '2 days ago');
  assert.equal(relativeTime('2024-01-19T23:00:00Z', now), '1 hour ago');
  assert.equal(relativeTime('bad', now), '');
});

test('countByState counts each state within the search', () => {
  assert.deepEqual(countByState(issues), { open: 2, closed: 2, all: 4 });
  assert.deepEqual(countByState(issues, 'login'), { open: 2, closed: 0, all: 2 });
  assert.deepEqual(countByState([], 'x'), { open: 0, closed: 0, all: 0 });
});
