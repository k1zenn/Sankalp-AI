import { useState } from 'react';
import { Link } from 'react-router-dom';
import StreakRing from '../components/charts/StreakRing';
import PageShell from '../components/layout/PageShell';
import BiometricTrend from '../components/wearables/BiometricTrend';
import ConnectWearableModal from '../components/wearables/ConnectWearableModal';
import { SyncIcon, WearableIcon } from '../components/wearables/WearableIcon';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useWearables } from '../hooks/useWearables';
import { formatTimestamp } from '../utils/dates';
import {
  WEARABLE_SCOPES,
  formatDuration,
  formatRelativeSync,
} from '../utils/wearables';

const METRIC_TABS = [
  { id: 'sleepHours', label: 'Sleep' },
  { id: 'hrvMs', label: 'HRV' },
  { id: 'restingHr', label: 'RHR' },
  { id: 'steps', label: 'Steps' },
];

const SCOPE_LABELS = Object.fromEntries(WEARABLE_SCOPES.map((s) => [s.id, s.short]));

export default function Wearables() {
  useDocumentTitle('Fitbit & Wearables');
  const {
    providers,
    connectedProviders,
    primaryDevice,
    history,
    todayMetrics,
    averages,
    syncLog,
    preferences,
    syncingId,
    syncStage,
    connectProvider,
    updateProviderConfig,
    disconnectProvider,
    syncProvider,
    syncAll,
    updatePreferences,
    resetDemoData,
  } = useWearables();

  const [metric, setMetric] = useState('sleepHours');
  const [modalProviderId, setModalProviderId] = useState(null);
  const [bannerNote, setBannerNote] = useState('');

  const modalProvider = providers.find((p) => p.id === modalProviderId) || null;
  const hasConnected = connectedProviders.length > 0;
  const isBusy = syncingId !== null;

  const handleModalSubmit = async (config) => {
    if (!modalProvider) return;
    if (modalProvider.connected) {
      updateProviderConfig(modalProvider.id, config);
      setModalProviderId(null);
      setBannerNote(`Updated ${config.model} preferences.`);
      return;
    }
    await connectProvider(modalProvider.id, config);
    setModalProviderId(null);
    setBannerNote(`${config.model} paired and synced.`);
  };

  const handleSyncAll = async () => {
    setBannerNote('');
    await syncAll();
    setBannerNote('Wearable telemetry refreshed.');
  };

  const handleSyncOne = async (provider) => {
    setBannerNote('');
    await syncProvider(provider.id);
    setBannerNote(`${provider.model} synced.`);
  };

  const sleepTotal = todayMetrics
    ? todayMetrics.deepMinutes +
      todayMetrics.remMinutes +
      todayMetrics.lightMinutes +
      todayMetrics.awakeMinutes
    : 1;

  return (
    <PageShell
      eyebrow="Biometrics · Preview"
      title="Fitbit & Wearables"
      subtitle={
        primaryDevice
          ? `${primaryDevice.model} connected · simulated sync stored locally in your browser.`
          : 'Pair a wearable to preview sleep, resting heart rate, HRV, and movement alongside your mood.'
      }
      actions={
        <div className="wearable-page-actions">
          <span className={`wearable-status-pill${hasConnected ? ' is-live' : ''}`}>
            <i />
            {primaryDevice
              ? `${primaryDevice.name} · ${formatRelativeSync(primaryDevice.lastSyncedAt)}`
              : 'No device connected'}
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!hasConnected || isBusy}
            onClick={handleSyncAll}
          >
            <SyncIcon size={14} spinning={syncingId === 'all'} />
            {syncingId === 'all' ? 'Syncing…' : 'Sync now'}
          </button>
        </div>
      }
    >
      {(syncStage || bannerNote) && (
        <div className="wearable-banner" role="status" aria-live="polite">
          <span className="wearable-banner-dot" />
          <span>{syncStage || bannerNote}</span>
        </div>
      )}

      <section className="dashboard-stats">
        <article className="stat-card">
          <span className="stat-icon" aria-hidden="true">☾</span>
          <div className="stat-info">
            <h3>{hasConnected ? formatDuration(todayMetrics?.sleepMinutes) : '—'}</h3>
            <p>
              {hasConnected
                ? `Score ${todayMetrics?.sleepScore} · avg ${formatDuration(averages.sleepMinutes)}`
                : 'Sleep last night'}
            </p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon" aria-hidden="true">♡</span>
          <div className="stat-info">
            <h3>{hasConnected ? `${todayMetrics?.restingHr} bpm` : '—'}</h3>
            <p>
              {hasConnected
                ? `Resting HR · 14d avg ${averages.restingHr} bpm`
                : 'Resting heart rate'}
            </p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon" aria-hidden="true">∿</span>
          <div className="stat-info">
            <h3>{hasConnected ? `${todayMetrics?.hrvMs} ms` : '—'}</h3>
            <p>
              {hasConnected ? `HRV · 14d avg ${averages.hrvMs} ms` : 'Nightly HRV'}
            </p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon" aria-hidden="true">⌖</span>
          <div className="stat-info">
            <h3>{hasConnected ? todayMetrics?.steps.toLocaleString() : '—'}</h3>
            <p>
              {hasConnected
                ? `${todayMetrics?.activeMinutes} active min · ${todayMetrics?.calories.toLocaleString()} kcal`
                : 'Steps today'}
            </p>
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Devices & integrations</h2>
            <p>
              Connect Fitbit or another wearable. Simulated OAuth &amp; sync runs locally for
              demonstration.
            </p>
          </div>
          <span className="wearable-count-note">
            {connectedProviders.length} of {providers.length} connected
          </span>
        </div>

        <div className="wearable-grid">
          {providers.map((provider) => {
            const isSyncingThis = syncingId === provider.id || syncingId === 'all';
            return (
              <article
                key={provider.id}
                className={`wearable-card${provider.connected ? ' is-connected' : ''}`}
                style={{ '--provider-accent': provider.accent }}
              >
                <div className="wearable-card-top">
                  <div className="wearable-card-brand">
                    <span className="wearable-badge-icon" style={{ color: provider.accent }}>
                      <WearableIcon providerId={provider.id} size={22} />
                    </span>
                    <div>
                      <h3>{provider.name}</h3>
                      <span className="wearable-model-sub">
                        {provider.connected ? provider.model : provider.badge}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`wearable-state-chip${provider.connected ? ' is-connected' : ''}`}
                  >
                    {provider.connected ? 'Connected' : 'Available'}
                  </span>
                </div>

                <p className="wearable-card-desc">{provider.tagline}</p>

                {provider.connected ? (
                  <>
                    <div className="wearable-meta-line">
                      <span>Synced {formatRelativeSync(provider.lastSyncedAt)}</span>
                      <span>Battery {provider.battery}%</span>
                      <span>{provider.accountHandle}</span>
                    </div>

                    <div className="wearable-scope-pills">
                      {provider.scopes.map((scopeId) => (
                        <span key={scopeId}>{SCOPE_LABELS[scopeId] || scopeId}</span>
                      ))}
                    </div>

                    <div className="wearable-card-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={isBusy}
                        onClick={() => handleSyncOne(provider)}
                      >
                        <SyncIcon size={13} spinning={isSyncingThis} />
                        {isSyncingThis ? 'Syncing…' : 'Sync'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={isBusy}
                        onClick={() => setModalProviderId(provider.id)}
                      >
                        Configure
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={isBusy}
                        onClick={() => {
                          disconnectProvider(provider.id);
                          setBannerNote(`Disconnected ${provider.name}.`);
                        }}
                      >
                        Disconnect
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="wearable-scope-pills">
                      {provider.supportedScopes.map((scopeId) => (
                        <span key={scopeId}>{SCOPE_LABELS[scopeId] || scopeId}</span>
                      ))}
                    </div>

                    <div className="wearable-card-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={isBusy}
                        onClick={() => setModalProviderId(provider.id)}
                      >
                        Connect {provider.name}
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <div className="panel-row is-lopsided">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>14-day wearable stream</h2>
              <p>
                {hasConnected
                  ? `Pulled from ${primaryDevice.model} over the last two weeks.`
                  : 'Connect a wearable above to view synced biometric trends.'}
              </p>
            </div>
            <div className="range-switch" role="group" aria-label="Biometric metric">
              {METRIC_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={metric === tab.id}
                  className={metric === tab.id ? 'is-active' : ''}
                  onClick={() => setMetric(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {hasConnected ? (
            <BiometricTrend history={history} metric={metric} />
          ) : (
            <div className="empty-state">
              No active device stream. Connect Fitbit or another wearable to view 14 days of
              sleep, HRV, resting HR, and steps.
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Sleep &amp; readiness</h2>
              <p>
                {hasConnected
                  ? 'Last night’s sleep architecture and recovery.'
                  : 'Waiting for your first wearable sync.'}
              </p>
            </div>
          </div>

          {hasConnected && todayMetrics ? (
            <div className="wearable-readiness-box">
              <div className="wearable-readiness-top">
                <StreakRing
                  value={todayMetrics.readiness}
                  target={100}
                  color={primaryDevice.accent}
                  label="readiness"
                />
                <div>
                  <p className="wearable-readiness-title">
                    Suggested energy: <strong>{todayMetrics.suggestedEnergy} / 5</strong>
                  </p>
                  <p className="wearable-readiness-note">
                    {todayMetrics.readiness >= 80
                      ? 'Well recovered overnight. Your resting HR and HRV sit in an optimal zone.'
                      : 'Moderate recovery. Keep pacing gentle and prioritize wind-down tonight.'}
                  </p>
                  <Link to="/checkin" className="btn btn-outline btn-sm">
                    Use in today&rsquo;s check-in
                  </Link>
                </div>
              </div>

              <div className="sleep-stages">
                <div className="sleep-stage-bar" aria-label="Sleep stages breakdown">
                  <span
                    className="stage-deep"
                    style={{ width: `${(todayMetrics.deepMinutes / sleepTotal) * 100}%` }}
                    title={`Deep ${formatDuration(todayMetrics.deepMinutes)}`}
                  />
                  <span
                    className="stage-rem"
                    style={{ width: `${(todayMetrics.remMinutes / sleepTotal) * 100}%` }}
                    title={`REM ${formatDuration(todayMetrics.remMinutes)}`}
                  />
                  <span
                    className="stage-light"
                    style={{ width: `${(todayMetrics.lightMinutes / sleepTotal) * 100}%` }}
                    title={`Light ${formatDuration(todayMetrics.lightMinutes)}`}
                  />
                  <span
                    className="stage-awake"
                    style={{ width: `${(todayMetrics.awakeMinutes / sleepTotal) * 100}%` }}
                    title={`Awake ${todayMetrics.awakeMinutes}m`}
                  />
                </div>

                <ul className="sleep-stage-legend">
                  <li>
                    <i className="stage-deep" />
                    <span>Deep</span>
                    <strong>{formatDuration(todayMetrics.deepMinutes)}</strong>
                  </li>
                  <li>
                    <i className="stage-rem" />
                    <span>REM</span>
                    <strong>{formatDuration(todayMetrics.remMinutes)}</strong>
                  </li>
                  <li>
                    <i className="stage-light" />
                    <span>Light</span>
                    <strong>{formatDuration(todayMetrics.lightMinutes)}</strong>
                  </li>
                  <li>
                    <i className="stage-awake" />
                    <span>Awake</span>
                    <strong>{todayMetrics.awakeMinutes}m</strong>
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="empty-state">Pair a wearable to inspect sleep stages and readiness.</div>
          )}
        </section>
      </div>

      <div className="panel-row" style={{ marginTop: 'var(--sp-5)' }}>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Sync preferences</h2>
              <p>Control how wearable metrics appear across SankalpAI.</p>
            </div>
          </div>

          <div className="wearable-pref-list">
            <label className="wearable-pref-item">
              <div>
                <strong>Auto-sync on app open</strong>
                <span>Refresh wearable sleep &amp; steps in the background.</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoSync}
                onChange={(e) => updatePreferences({ autoSync: e.target.checked })}
              />
            </label>

            <label className="wearable-pref-item">
              <div>
                <strong>Suggest check-in energy</strong>
                <span>Offer a one-click readiness hint on Today&rsquo;s check-in.</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.suggestCheckInEnergy}
                onChange={(e) =>
                  updatePreferences({ suggestCheckInEnergy: e.target.checked })
                }
              />
            </label>

            <label className="wearable-pref-item">
              <div>
                <strong>Show snapshot on Dashboard</strong>
                <span>Display sleep, RHR, HRV, and steps on your main dashboard.</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.showOnDashboard}
                onChange={(e) => updatePreferences({ showOnDashboard: e.target.checked })}
              />
            </label>

            <label className="wearable-pref-item">
              <div>
                <strong>Show wearable signals on Insights</strong>
                <span>Include simulated sleep and step correlations in Insights.</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.showOnInsights}
                onChange={(e) => updatePreferences({ showOnInsights: e.target.checked })}
              />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent sync activity</h2>
              <p>Local log of pairings, refreshes, and scope changes.</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={isBusy}
              onClick={() => {
                resetDemoData();
                setBannerNote('Restored default Fitbit demo state.');
              }}
            >
              Reset demo
            </button>
          </div>

          {syncLog.length ? (
            <ul className="wearable-log-list">
              {syncLog.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <span className={`wearable-log-badge is-${item.status}`} />
                  <div className="wearable-log-body">
                    <p>{item.summary}</p>
                    <span>
                      {item.providerName} · {formatTimestamp(item.timestamp)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">No sync events recorded yet.</div>
          )}
        </section>
      </div>

      <ConnectWearableModal
        provider={modalProvider}
        isBusy={syncingId === modalProvider?.id}
        syncStage={syncStage}
        onClose={() => setModalProviderId(null)}
        onSubmit={handleModalSubmit}
      />
    </PageShell>
  );
}
