import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WEARABLES_STORAGE_KEY,
  computeWearableAverages,
  createDemoHistory,
  createInitialWearablesState,
  energyFromReadiness,
  formatDuration,
  formatRelativeSync,
  loadWearablesState,
  saveWearablesState,
} from '../src/utils/wearables.js';

function withMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  return store;
}

test('energyFromReadiness maps readiness bands to 1..5 scores', () => {
  assert.equal(energyFromReadiness(95), 5);
  assert.equal(energyFromReadiness(88), 5);
  assert.equal(energyFromReadiness(80), 4);
  assert.equal(energyFromReadiness(70), 3);
  assert.equal(energyFromReadiness(55), 2);
  assert.equal(energyFromReadiness(30), 1);
});

test('createDemoHistory produces 14 days of consistent sleep stages', () => {
  const history = createDemoHistory();
  assert.equal(history.length, 14);
  for (const day of history) {
    assert.match(day.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(day.sleepScore >= 58 && day.sleepScore <= 96);
    assert.ok(day.suggestedEnergy >= 1 && day.suggestedEnergy <= 5);
    assert.ok(day.deepMinutes > 0 && day.remMinutes > 0 && day.lightMinutes > 0);
  }
});

test('computeWearableAverages handles empty and populated histories', () => {
  assert.deepEqual(computeWearableAverages([]), {
    sleepMinutes: 0,
    restingHr: 0,
    hrvMs: 0,
    steps: 0,
    readiness: 0,
  });

  const avg = computeWearableAverages([
    { sleepMinutes: 420, restingHr: 60, hrvMs: 50, steps: 6000, readiness: 70 },
    { sleepMinutes: 480, restingHr: 56, hrvMs: 60, steps: 10000, readiness: 80 },
  ]);
  assert.deepEqual(avg, {
    sleepMinutes: 450,
    restingHr: 58,
    hrvMs: 55,
    steps: 8000,
    readiness: 75,
  });
});

test('formatDuration and formatRelativeSync format edge values safely', () => {
  assert.equal(formatDuration(null), '—');
  assert.equal(formatDuration(425), '7h 05m');
  assert.equal(formatRelativeSync(null), 'Never synced');

  const now = Date.now();
  assert.equal(formatRelativeSync(new Date(now - 20_000).toISOString()), 'Just now');
  assert.equal(formatRelativeSync(new Date(now - 15 * 60_000).toISOString()), '15m ago');
  assert.equal(formatRelativeSync(new Date(now - 3 * 3_600_000).toISOString()), '3h ago');
  assert.equal(formatRelativeSync(new Date(now - 48 * 3_600_000).toISOString()), '2d ago');
});

test('loadWearablesState falls back on invalid JSON and preserves saved preferences', () => {
  withMockStorage({ [WEARABLES_STORAGE_KEY]: '{bad json' });
  const fallback = loadWearablesState();
  assert.equal(fallback.connections.fitbit.connected, true);
  assert.equal(fallback.history.length, 14);

  const custom = createInitialWearablesState();
  custom.preferences.autoSync = false;
  saveWearablesState(custom);

  const reloaded = loadWearablesState();
  assert.equal(reloaded.preferences.autoSync, false);
  assert.equal(reloaded.preferences.showOnDashboard, true);
  assert.equal(reloaded.history.length, 14);
});
