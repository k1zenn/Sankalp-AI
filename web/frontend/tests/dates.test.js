import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDay, formatTimestamp, lastNDays, relativeDayLabel, todayISO } from '../src/utils/dates.js';

test('todayISO returns local YYYY-MM-DD', () => {
  const iso = todayISO();
  assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);
  const now = new Date();
  const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  assert.equal(iso, expected);
});

test('lastNDays returns consecutive dates ending today', () => {
  const days = lastNDays(7);
  assert.equal(days.length, 7);
  assert.equal(days.at(-1), todayISO());

  for (let i = 1; i < days.length; i += 1) {
    const prev = new Date(`${days[i - 1]}T00:00:00`);
    const curr = new Date(`${days[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / 86_400_000);
    assert.equal(diffDays, 1);
  }
});

test('relativeDayLabel formats today, yesterday, and older dates', () => {
  const [yesterday, today] = lastNDays(2);
  assert.equal(relativeDayLabel(today), 'Today');
  assert.equal(relativeDayLabel(yesterday), 'Yesterday');

  const older = lastNDays(5)[0];
  assert.notEqual(relativeDayLabel(older), 'Today');
  assert.notEqual(relativeDayLabel(older), 'Yesterday');
});

test('formatDay and formatTimestamp produce non-empty formatted strings', () => {
  const dayLabel = formatDay('2026-10-05');
  assert.ok(dayLabel.length > 0);
  assert.match(dayLabel, /5/);

  const tsLabel = formatTimestamp('2026-10-05T14:30:00Z');
  assert.ok(tsLabel.length > 0);
});
