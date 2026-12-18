import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addDays,
  addMonths,
  clampDate,
  daysInMonth,
  formatIso,
  parseIso,
  parseMonth,
  startOfMonth,
} from '../dist/components/calendar.js';
import { buildTimeOptions, formatTime, parseTime } from '../dist/components/time-picker.js';
import { joinTagValues, splitTagValues } from '../dist/components/tag-input.js';
import { compareTableValues, sortTableRows } from '../dist/components/table.js';

test('calendar helpers: parse strict ISO dates and reject invalid calendar days', () => {
  const leap = parseIso('2024-02-29');
  assert.ok(leap instanceof Date);
  assert.equal(formatIso(leap), '2024-02-29');
  assert.equal(parseIso('2023-02-29'), null);
  assert.equal(parseIso('2026-13-01'), null);
  assert.equal(parseIso('2026-04-31'), null);
  assert.equal(parseIso('not-a-date'), null);
  assert.equal(parseIso(''), null);
  assert.equal(parseIso(null), null);
});

test('calendar helpers: month arithmetic and clamping stay local to the calendar', () => {
  const date = new Date(2026, 11, 18);
  assert.equal(formatIso(startOfMonth(date)), '2026-12-01');
  assert.equal(formatIso(addMonths(date, 1)), '2027-01-01');
  assert.equal(formatIso(addMonths(date, -12)), '2025-12-01');
  assert.equal(formatIso(parseMonth('2026-07')), '2026-07-01');
  assert.equal(parseMonth('2026-00'), null);
  assert.equal(daysInMonth(new Date(2024, 1, 1)), 29);
  assert.equal(daysInMonth(new Date(2025, 1, 1)), 28);
  assert.equal(formatIso(addDays(new Date(2026, 11, 31), 1)), '2027-01-01');
  assert.equal(formatIso(clampDate(new Date(2026, 0, 1), new Date(2026, 1, 1), null)), '2026-02-01');
  assert.equal(formatIso(clampDate(new Date(2026, 5, 1), null, new Date(2026, 2, 1))), '2026-03-01');
});

test('time helpers: parse and format 24-hour times', () => {
  assert.equal(parseTime('14:30'), 870);
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('23:59'), 1439);
  assert.equal(parseTime('9:05'), 545);
  assert.equal(parseTime('24:00'), null);
  assert.equal(parseTime('12:60'), null);
  assert.equal(parseTime('noon'), null);
  assert.equal(parseTime(''), null);
  assert.equal(formatTime(870), '14:30');
  assert.equal(formatTime(1440), '00:00');
  assert.equal(formatTime(-15), '23:45');
});

test('time helpers: build options from step, min, max and current value', () => {
  const all = buildTimeOptions({ step: 15 });
  assert.equal(all.length, 96);
  assert.equal(all[0].value, '00:00');
  assert.equal(all.at(-1).value, '23:45');

  const range = buildTimeOptions({ step: 15, min: '09:00', max: '10:00' });
  assert.deepEqual(
    range.map((option) => option.value),
    ['09:00', '09:15', '09:30', '09:45', '10:00'],
  );

  const offGrid = buildTimeOptions({ step: 30, value: '12:17' });
  assert.ok(offGrid.some((option) => option.value === '12:17'));
  assert.equal(offGrid.findIndex((option) => option.value === '12:17'), 25);

  const single = buildTimeOptions({ step: 15, min: '10:00', max: '10:00' });
  assert.deepEqual(
    single.map((option) => option.value),
    ['10:00'],
  );

  assert.deepEqual(buildTimeOptions({ step: 15, min: '12:00', max: '09:00' }), []);
});

test('tag helpers: split, trim, dedupe and join comma-separated values', () => {
  assert.deepEqual(splitTagValues('main, harbour , main,, chapel'), ['main', 'harbour', 'chapel']);
  assert.deepEqual(splitTagValues(''), []);
  assert.deepEqual(splitTagValues(null), []);
  assert.equal(joinTagValues(['main', 'harbour']), 'main,harbour');
  assert.equal(joinTagValues([]), '');
});

test('table helpers: compare mixed values and sort rows stably', () => {
  assert.equal(compareTableValues(null, 'a'), 1);
  assert.equal(compareTableValues('a', undefined), -1);
  assert.ok(compareTableValues(2, 10) < 0);
  assert.ok(compareTableValues('2', '10') < 0);
  assert.ok(compareTableValues('beta', 'Alpha') > 0);

  const rows = [
    { name: 'Beta', seats: '200', rank: 2 },
    { name: 'alpha', seats: '30', rank: 1 },
    { name: 'Gamma', seats: '200', rank: 2 },
  ];
  const columns = [
    { key: 'name', sortable: true },
    { key: 'seats', sortable: true },
    { key: 'rank', sortable: true, sortValue: (row) => row.rank },
  ];

  assert.deepEqual(
    sortTableRows(rows, columns, 'name', 'ascending').map((row) => row.name),
    ['alpha', 'Beta', 'Gamma'],
  );
  assert.deepEqual(
    sortTableRows(rows, columns, 'seats', 'descending').map((row) => row.name),
    ['Beta', 'Gamma', 'alpha'],
  );
  assert.deepEqual(
    sortTableRows(rows, columns, 'rank', 'ascending').map((row) => row.name),
    ['alpha', 'Beta', 'Gamma'],
  );
  assert.equal(sortTableRows(rows, columns, '', 'ascending'), rows);
  assert.equal(sortTableRows(rows, columns, 'missing', 'ascending'), rows);
});
