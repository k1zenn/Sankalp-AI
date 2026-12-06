import { lastNDays } from './dates.js';

export const WEARABLES_STORAGE_KEY = 'sankalp_wearables_v1';

export const WEARABLE_SCOPES = [
  { id: 'sleep', label: 'Sleep duration & stages', short: 'Sleep' },
  { id: 'heart_rate', label: 'Resting heart rate & HRV', short: 'HR & HRV' },
  { id: 'activity', label: 'Steps & active minutes', short: 'Activity' },
  { id: 'readiness', label: 'Daily readiness score', short: 'Readiness' },
];

export const WEARABLE_PROVIDERS = [
  {
    id: 'fitbit',
    name: 'Fitbit',
    badge: 'Popular',
    tagline: 'Sleep stages, resting heart rate, HRV, and Daily Readiness.',
    accent: '#00b0b9',
    models: ['Fitbit Charge 6', 'Fitbit Sense 2', 'Fitbit Versa 4', 'Fitbit Inspire 3'],
    defaultModel: 'Fitbit Charge 6',
    firmware: '210.26',
    supportedScopes: ['sleep', 'heart_rate', 'activity', 'readiness'],
  },
  {
    id: 'apple_watch',
    name: 'Apple Health',
    badge: 'iOS',
    tagline: 'Apple Watch sleep stages, mindful minutes, and heart rate variability.',
    accent: '#ef4444',
    models: ['Apple Watch Series 10', 'Apple Watch Ultra 2', 'Apple Watch SE'],
    defaultModel: 'Apple Watch Series 10',
    firmware: 'watchOS 11.3',
    supportedScopes: ['sleep', 'heart_rate', 'activity'],
  },
  {
    id: 'garmin',
    name: 'Garmin Connect',
    badge: 'Sport',
    tagline: 'Body Battery, nightly HRV status, stress tracking, and steps.',
    accent: '#007cc3',
    models: ['Venu 3', 'Forerunner 265', 'Fenix 8', 'Lily 2'],
    defaultModel: 'Venu 3',
    firmware: '12.14',
    supportedScopes: ['sleep', 'heart_rate', 'activity', 'readiness'],
  },
  {
    id: 'oura',
    name: 'Oura Ring',
    badge: 'Recovery',
    tagline: 'Nightly readiness, REM/deep sleep balance, and recovery trends.',
    accent: '#6366f1',
    models: ['Oura Ring 4', 'Oura Ring Gen 3'],
    defaultModel: 'Oura Ring 4',
    firmware: '3.2.1',
    supportedScopes: ['sleep', 'heart_rate', 'readiness'],
  },
  {
    id: 'whoop',
    name: 'WHOOP',
    badge: 'Strain',
    tagline: 'Daily recovery percentage, HRV baseline, and sleep performance.',
    accent: '#10b981',
    models: ['WHOOP 4.0'],
    defaultModel: 'WHOOP 4.0',
    firmware: '41.15.1',
    supportedScopes: ['sleep', 'heart_rate', 'readiness'],
  },
  {
    id: 'google_fit',
    name: 'Google Fit',
    badge: 'Android',
    tagline: 'Health Connect steps, heart points, and overnight sleep sessions.',
    accent: '#06b6d4',
    models: ['Pixel Watch 3', 'Pixel Watch 2', 'Health Connect'],
    defaultModel: 'Pixel Watch 3',
    firmware: 'Wear OS 5.1',
    supportedScopes: ['sleep', 'heart_rate', 'activity'],
  },
];

// Deterministic realistic 14-day patterns (relative to today) so charts look natural on first load.
const BASE_SERIES = [
  { sleep: 412, rhr: 61, hrv: 52, steps: 6420, active: 28, readiness: 68 },
  { sleep: 448, rhr: 59, hrv: 61, steps: 8910, active: 44, readiness: 77 },
  { sleep: 470, rhr: 58, hrv: 63, steps: 10340, active: 56, readiness: 86 },
  { sleep: 392, rhr: 63, hrv: 47, steps: 8320, active: 35, readiness: 62 },
  { sleep: 430, rhr: 60, hrv: 55, steps: 7640, active: 36, readiness: 73 },
  { sleep: 486, rhr: 57, hrv: 67, steps: 11250, active: 62, readiness: 90 },
  { sleep: 462, rhr: 57, hrv: 58, steps: 9420, active: 48, readiness: 82 },
  { sleep: 420, rhr: 60, hrv: 54, steps: 7110, active: 31, readiness: 71 },
  { sleep: 454, rhr: 58, hrv: 61, steps: 7830, active: 39, readiness: 79 },
  { sleep: 494, rhr: 56, hrv: 70, steps: 11890, active: 64, readiness: 92 },
  { sleep: 438, rhr: 59, hrv: 62, steps: 6890, active: 29, readiness: 75 },
  { sleep: 405, rhr: 62, hrv: 49, steps: 5420, active: 22, readiness: 64 },
  { sleep: 468, rhr: 58, hrv: 64, steps: 9670, active: 51, readiness: 84 },
  { sleep: 462, rhr: 58, hrv: 64, steps: 8420, active: 42, readiness: 84 },
];

export function energyFromReadiness(readiness) {
  if (readiness >= 88) return 5;
  if (readiness >= 76) return 4;
  if (readiness >= 64) return 3;
  if (readiness >= 50) return 2;
  return 1;
}

function buildDayRecord(date, seed, index) {
  const deepMinutes = Math.round(seed.sleep * (0.18 + (index % 3) * 0.015));
  const remMinutes = Math.round(seed.sleep * (0.21 + ((index + 1) % 3) * 0.012));
  const awakeMinutes = Math.round(18 + (index % 4) * 5);
  const lightMinutes = Math.max(seed.sleep - deepMinutes - remMinutes - awakeMinutes, 120);
  const sleepScore = Math.min(96, Math.max(58, Math.round(seed.readiness * 0.65 + (seed.sleep / 480) * 30)));

  return {
    date,
    sleepMinutes: seed.sleep,
    sleepHours: Number((seed.sleep / 60).toFixed(2)),
    deepMinutes,
    remMinutes,
    lightMinutes,
    awakeMinutes,
    sleepScore,
    restingHr: seed.rhr,
    hrvMs: seed.hrv,
    steps: seed.steps,
    activeMinutes: seed.active,
    calories: 1780 + Math.round(seed.steps * 0.048 + seed.active * 6.5),
    readiness: seed.readiness,
    suggestedEnergy: energyFromReadiness(seed.readiness),
  };
}

export function createDemoHistory() {
  const dates = lastNDays(14);
  return dates.map((date, idx) => buildDayRecord(date, BASE_SERIES[idx % BASE_SERIES.length], idx));
}

export function createInitialWearablesState() {
  const now = new Date();
  const sixMinAgo = new Date(now.getTime() - 6 * 60 * 1000).toISOString();
  const morningIso = new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString();

  return {
    connections: {
      fitbit: {
        connected: true,
        model: 'Fitbit Charge 6',
        accountHandle: 'demo@fitbit.app',
        scopes: ['sleep', 'heart_rate', 'activity', 'readiness'],
        battery: 82,
        lastSyncedAt: sixMinAgo,
      },
    },
    history: createDemoHistory(),
    preferences: {
      autoSync: true,
      suggestCheckInEnergy: true,
      showOnDashboard: true,
      showOnInsights: true,
    },
    syncLog: [
      {
        id: 'seed-1',
        providerId: 'fitbit',
        providerName: 'Fitbit',
        model: 'Fitbit Charge 6',
        timestamp: sixMinAgo,
        summary: 'Synced 8,420 steps, 58 bpm RHR, and 64 ms HRV',
        status: 'synced',
      },
      {
        id: 'seed-2',
        providerId: 'fitbit',
        providerName: 'Fitbit',
        model: 'Fitbit Charge 6',
        timestamp: morningIso,
        summary: 'Imported overnight sleep (7h 42m · score 85)',
        status: 'synced',
      },
    ],
  };
}

export function loadWearablesState() {
  try {
    const raw = localStorage.getItem(WEARABLES_STORAGE_KEY);
    if (!raw) return createInitialWearablesState();
    const parsed = JSON.parse(raw);
    const freshDates = lastNDays(14);
    const existingByDate = Object.fromEntries((parsed.history || []).map((item) => [item.date, item]));
    const fallback = createDemoHistory();

    return {
      connections: parsed.connections || {},
      history: freshDates.map((date, i) => existingByDate[date] || { ...fallback[i], date }),
      preferences: {
        autoSync: true,
        suggestCheckInEnergy: true,
        showOnDashboard: true,
        showOnInsights: true,
        ...(parsed.preferences || {}),
      },
      syncLog: Array.isArray(parsed.syncLog) ? parsed.syncLog.slice(0, 12) : [],
    };
  } catch {
    return createInitialWearablesState();
  }
}

export function saveWearablesState(state) {
  try {
    localStorage.setItem(WEARABLES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function formatDuration(minutes) {
  if (minutes == null) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function formatRelativeSync(iso) {
  if (!iso) return 'Never synced';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function computeWearableAverages(history) {
  if (!history.length) {
    return { sleepMinutes: 0, restingHr: 0, hrvMs: 0, steps: 0, readiness: 0 };
  }
  const sum = history.reduce(
    (acc, day) => ({
      sleepMinutes: acc.sleepMinutes + day.sleepMinutes,
      restingHr: acc.restingHr + day.restingHr,
      hrvMs: acc.hrvMs + day.hrvMs,
      steps: acc.steps + day.steps,
      readiness: acc.readiness + day.readiness,
    }),
    { sleepMinutes: 0, restingHr: 0, hrvMs: 0, steps: 0, readiness: 0 }
  );
  const n = history.length;
  return {
    sleepMinutes: Math.round(sum.sleepMinutes / n),
    restingHr: Math.round(sum.restingHr / n),
    hrvMs: Math.round(sum.hrvMs / n),
    steps: Math.round(sum.steps / n),
    readiness: Math.round(sum.readiness / n),
  };
}
