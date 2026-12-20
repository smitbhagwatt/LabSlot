import test from 'node:test';
import assert from 'node:assert/strict';
import { labClock } from '../src/labTime.js';

test('the booking window rolls over at midnight IST, including New Year', () => {
  const before = labClock(new Date('2026-12-31T18:29:59Z'));
  const after = labClock(new Date('2026-12-31T18:30:00Z'));
  assert.equal(before.dates[0], '2026-12-31');
  assert.equal(after.dates[0], '2027-01-01');
  assert.equal(after.dates.at(-1), '2027-01-07');
  assert.equal(after.dates.length, 7);
});

test('an hour is closed at the instant it begins, but the next day is open', () => {
  const { hasStarted } = labClock(new Date('2026-03-03T04:30:00Z'));
  assert.equal(hasStarted('2026-03-03', 10), true);
  assert.equal(hasStarted('2026-03-03', 11), false);
  assert.equal(hasStarted('2026-03-04', 9), false);
});
