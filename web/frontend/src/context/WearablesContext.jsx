import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WearablesContext } from '../hooks/useWearables';
import {
  WEARABLE_PROVIDERS,
  computeWearableAverages,
  createInitialWearablesState,
  energyFromReadiness,
  formatDuration,
  loadWearablesState,
  saveWearablesState,
} from '../utils/wearables';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function nudgeTodayRecord(history) {
  if (!history.length) return history;
  const next = [...history];
  const last = next[next.length - 1];
  const stepBump = 240 + Math.floor(Math.random() * 380);
  const activeBump = 2 + Math.floor(Math.random() * 5);
  const hrvShift = Math.floor(Math.random() * 5) - 2;
  const rhrShift = Math.random() > 0.65 ? -1 : 0;

  const updatedReadiness = Math.min(96, Math.max(55, last.readiness + (hrvShift > 0 ? 1 : 0)));
  const steps = Math.min(18500, last.steps + stepBump);
  const activeMinutes = Math.min(140, last.activeMinutes + activeBump);
  const hrvMs = Math.min(86, Math.max(40, last.hrvMs + hrvShift));
  const restingHr = Math.min(72, Math.max(50, last.restingHr + rhrShift));

  next[next.length - 1] = {
    ...last,
    steps,
    activeMinutes,
    hrvMs,
    restingHr,
    readiness: updatedReadiness,
    suggestedEnergy: energyFromReadiness(updatedReadiness),
    calories: last.calories + Math.round(stepBump * 0.05 + activeBump * 6),
  };
  return next;
}

export function WearablesProvider({ children }) {
  const [state, setState] = useState(loadWearablesState);
  const [syncingId, setSyncingId] = useState(null);
  const [syncStage, setSyncStage] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    saveWearablesState(state);
  }, [state]);

  const providers = useMemo(
    () =>
      WEARABLE_PROVIDERS.map((provider) => {
        const conn = state.connections[provider.id];
        return {
          ...provider,
          connected: Boolean(conn?.connected),
          model: conn?.model || provider.defaultModel,
          accountHandle: conn?.accountHandle || '',
          scopes: conn?.scopes || provider.supportedScopes,
          battery: conn?.battery ?? 84,
          lastSyncedAt: conn?.lastSyncedAt || null,
        };
      }),
    [state.connections]
  );

  const connectedProviders = useMemo(
    () => providers.filter((p) => p.connected),
    [providers]
  );

  const primaryDevice = connectedProviders[0] || null;

  const todayMetrics = state.history[state.history.length - 1] || null;
  const averages = useMemo(() => computeWearableAverages(state.history), [state.history]);

  const connectProvider = useCallback(async (providerId, config = {}) => {
    const provider = WEARABLE_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) return;

    setSyncingId(providerId);
    setSyncStage(`Opening ${provider.name} authorization…`);
    await sleep(360);
    if (!mountedRef.current) return;

    setSyncStage(`Verifying OAuth 2.0 scopes…`);
    await sleep(380);
    if (!mountedRef.current) return;

    setSyncStage(`Importing 14-day sleep & HRV history…`);
    await sleep(420);
    if (!mountedRef.current) return;

    const nowIso = new Date().toISOString();
    const model = config.model || provider.defaultModel;
    const scopes =
      config.scopes && config.scopes.length ? config.scopes : provider.supportedScopes;
    const accountHandle = config.accountHandle?.trim() || `demo@${providerId}.app`;
    const battery = 74 + Math.floor(Math.random() * 21);

    setState((prev) => {
      const nextHistory = nudgeTodayRecord(prev.history);
      const latest = nextHistory[nextHistory.length - 1];
      return {
        ...prev,
        connections: {
          ...prev.connections,
          [providerId]: {
            connected: true,
            model,
            accountHandle,
            scopes,
            battery,
            lastSyncedAt: nowIso,
          },
        },
        history: nextHistory,
        syncLog: [
          {
            id: `${Date.now()}-${providerId}`,
            providerId,
            providerName: provider.name,
            model,
            timestamp: nowIso,
            summary: `Connected ${model} · imported ${formatDuration(latest?.sleepMinutes)} sleep & ${latest?.steps?.toLocaleString()} steps`,
            status: 'connected',
          },
          ...prev.syncLog,
        ].slice(0, 12),
      };
    });

    setSyncingId(null);
    setSyncStage('');
  }, []);

  const updateProviderConfig = useCallback((providerId, config = {}) => {
    const provider = WEARABLE_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) return;

    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = prev.connections[providerId];
      if (!existing) return prev;
      const model = config.model || existing.model;
      const scopes =
        config.scopes && config.scopes.length ? config.scopes : existing.scopes;
      const accountHandle =
        config.accountHandle !== undefined ? config.accountHandle.trim() : existing.accountHandle;

      return {
        ...prev,
        connections: {
          ...prev.connections,
          [providerId]: {
            ...existing,
            model,
            scopes,
            accountHandle,
          },
        },
        syncLog: [
          {
            id: `${Date.now()}-cfg`,
            providerId,
            providerName: provider.name,
            model,
            timestamp: nowIso,
            summary: `Updated ${model} sync preferences (${scopes.length} metrics enabled)`,
            status: 'updated',
          },
          ...prev.syncLog,
        ].slice(0, 12),
      };
    });
  }, []);

  const disconnectProvider = useCallback((providerId) => {
    const provider = WEARABLE_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) return;

    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = prev.connections[providerId];
      const nextConnections = { ...prev.connections };
      delete nextConnections[providerId];

      return {
        ...prev,
        connections: nextConnections,
        syncLog: [
          {
            id: `${Date.now()}-disc`,
            providerId,
            providerName: provider.name,
            model: existing?.model || provider.defaultModel,
            timestamp: nowIso,
            summary: `Disconnected ${existing?.model || provider.name}`,
            status: 'disconnected',
          },
          ...prev.syncLog,
        ].slice(0, 12),
      };
    });
  }, []);

  const syncProvider = useCallback(async (providerId) => {
    const provider = WEARABLE_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) return;

    setSyncingId(providerId);
    setSyncStage(`Connecting to ${provider.name} cloud…`);
    await sleep(340);
    if (!mountedRef.current) return;

    setSyncStage(`Reading latest steps, RHR & HRV…`);
    await sleep(420);
    if (!mountedRef.current) return;

    const nowIso = new Date().toISOString();
    setState((prev) => {
      const conn = prev.connections[providerId];
      if (!conn?.connected) return prev;
      const nextHistory = nudgeTodayRecord(prev.history);
      const latest = nextHistory[nextHistory.length - 1];

      return {
        ...prev,
        connections: {
          ...prev.connections,
          [providerId]: {
            ...conn,
            lastSyncedAt: nowIso,
          },
        },
        history: nextHistory,
        syncLog: [
          {
            id: `${Date.now()}-${providerId}`,
            providerId,
            providerName: provider.name,
            model: conn.model,
            timestamp: nowIso,
            summary: `Synced ${latest.steps.toLocaleString()} steps, ${latest.restingHr} bpm RHR, ${latest.hrvMs} ms HRV`,
            status: 'synced',
          },
          ...prev.syncLog,
        ].slice(0, 12),
      };
    });

    setSyncingId(null);
    setSyncStage('');
  }, []);

  const syncAll = useCallback(async () => {
    if (!connectedProviders.length) return;
    setSyncingId('all');
    setSyncStage(`Syncing ${connectedProviders.length} connected wearable${connectedProviders.length === 1 ? '' : 's'}…`);
    await sleep(400);
    if (!mountedRef.current) return;

    setSyncStage('Updating today’s biometrics & readiness…');
    await sleep(440);
    if (!mountedRef.current) return;

    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextHistory = nudgeTodayRecord(prev.history);
      const latest = nextHistory[nextHistory.length - 1];
      const nextConnections = { ...prev.connections };
      const names = [];

      Object.keys(nextConnections).forEach((id) => {
        if (nextConnections[id]?.connected) {
          nextConnections[id] = { ...nextConnections[id], lastSyncedAt: nowIso };
          const meta = WEARABLE_PROVIDERS.find((p) => p.id === id);
          if (meta) names.push(meta.name);
        }
      });

      return {
        ...prev,
        connections: nextConnections,
        history: nextHistory,
        syncLog: [
          {
            id: `${Date.now()}-all`,
            providerId: connectedProviders[0].id,
            providerName: names.join(' + '),
            model: connectedProviders.map((p) => p.model).join(', '),
            timestamp: nowIso,
            summary: `Synced ${latest.steps.toLocaleString()} steps, ${formatDuration(latest.sleepMinutes)} sleep, readiness ${latest.readiness}`,
            status: 'synced',
          },
          ...prev.syncLog,
        ].slice(0, 12),
      };
    });

    setSyncingId(null);
    setSyncStage('');
  }, [connectedProviders]);

  const updatePreferences = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
      },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(createInitialWearablesState());
  }, []);

  const value = useMemo(
    () => ({
      providers,
      connectedProviders,
      primaryDevice,
      history: state.history,
      todayMetrics,
      averages,
      syncLog: state.syncLog,
      preferences: state.preferences,
      syncingId,
      syncStage,
      connectProvider,
      updateProviderConfig,
      disconnectProvider,
      syncProvider,
      syncAll,
      updatePreferences,
      resetDemoData,
    }),
    [
      providers,
      connectedProviders,
      primaryDevice,
      state.history,
      todayMetrics,
      averages,
      state.syncLog,
      state.preferences,
      syncingId,
      syncStage,
      connectProvider,
      updateProviderConfig,
      disconnectProvider,
      syncProvider,
      syncAll,
      updatePreferences,
      resetDemoData,
    ]
  );

  return <WearablesContext.Provider value={value}>{children}</WearablesContext.Provider>;
}
