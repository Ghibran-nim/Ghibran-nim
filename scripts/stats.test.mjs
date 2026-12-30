import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCalendar, rankLanguages, streaks } from './fetch.mjs';

const days = (...counts) => counts.map((count, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, count }));

test('an empty today keeps the streak, an empty yesterday ends it', () => {
  assert.equal(streaks(days(1, 2, 3, 0)).current.days, 3);
  assert.equal(streaks(days(1, 2, 3, 0, 0)).current.days, 0);
  assert.equal(streaks(days(1, 1, 1, 0, 1)).longest.days, 3);
  assert.equal(streaks(days(0, 0)).longest.days, 0);
});

test('calendar cells pair with their tooltips, and a missing tooltip is an error', () => {
  const cell = '<td data-date="2026-12-01" id="a" data-level="1"></td>';
  const tip = (t) => `<tool-tip id="t" for="a" class="x">${t} on December 1st.</tool-tip>`;
  assert.deepEqual(parseCalendar(cell + tip('1,204 contributions')), [{ date: '2026-12-01', count: 1204 }]);
  assert.equal(parseCalendar(cell + tip('No contributions'))[0].count, 0);
  assert.throws(() => parseCalendar(cell));
});

test('languages rank by number of repositories, not by bytes', () => {
  const ranked = rankLanguages([
    { fork: false, languages: { Luau: 9000 } },
    { fork: false, languages: { Python: 10 } },
    { fork: false, languages: { Python: 10 } },
    { fork: true, languages: { PHP: 1, Luau: 1 } },
  ]);
  assert.deepEqual(ranked.map((l) => [l.name, l.repos]), [['Python', 2], ['Luau', 1]]);
});
