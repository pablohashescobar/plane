import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortNewestFirst, filterBySearch, filterByState, applyView } from '../lib.mjs';

const issues = [
  { number: 1, title: 'Fix login BUG', state: 'OPEN', updatedAt: '2024-01-18T08:08:06Z' },
  { number: 2, title: 'Add dark mode', state: 'CLOSED', updatedAt: '2024-03-01T00:00:00Z' },
  { number: 3, title: 'Debug logging', state: 'open', updatedAt: '2023-12-31T23:59:59Z' },
  { number: 4, title: 'Docs', state: 'closed', updatedAt: 'not a date' },
];
const nums = (xs) => xs.map((i) => i.number);

test('sortNewestFirst orders by updatedAt descending', () => {
  assert.deepEqual(nums(sortNewestFirst(issues)), [2, 1, 3, 4]);
});
test('sortNewestFirst does not mutate input', () => {
  const copy = structuredClone(issues);
  sortNewestFirst(issues);
  assert.deepEqual(issues, copy);
});
test('sortNewestFirst handles empty array', () => {
  assert.deepEqual(sortNewestFirst([]), []);
});

test('filterBySearch is case-insensitive substring on title', () => {
  assert.deepEqual(nums(filterBySearch(issues, 'bug')), [1, 3]);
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

test('filterByState open/closed matches case-insensitively', () => {
  assert.deepEqual(nums(filterByState(issues, 'open')), [1, 3]);
  assert.deepEqual(nums(filterByState(issues, 'closed')), [2, 4]);
  assert.deepEqual(nums(filterByState(issues, 'OPEN')), [1, 3]);
});
test('filterByState all returns everything', () => {
  assert.equal(filterByState(issues, 'all').length, 4);
});

test('applyView combines filters and sorting', () => {
  assert.deepEqual(nums(applyView(issues, { query: 'bug', state: 'open' })), [1, 3]);
  assert.deepEqual(nums(applyView(issues, { state: 'all' })), [2, 1, 3, 4]);
});
