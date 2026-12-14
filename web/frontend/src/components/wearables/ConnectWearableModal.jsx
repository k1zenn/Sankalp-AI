import { useEffect, useState } from 'react';
import { WEARABLE_SCOPES } from '../../utils/wearables';
import { SyncIcon, WearableIcon } from './WearableIcon';

export default function ConnectWearableModal({
  provider,
  isBusy,
  syncStage,
  onClose,
  onSubmit,
}) {
  useEffect(() => {
    if (!provider) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape' && !isBusy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [provider, isBusy, onClose]);

  if (!provider) return null;

  return (
    <div
      className="wearable-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div
        className="wearable-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wearable-modal-title"
        style={{ '--provider-accent': provider.accent }}
      >
        <ModalContent
          key={`${provider.id}-${provider.connected ? 'edit' : 'new'}`}
          provider={provider}
          isBusy={isBusy}
          syncStage={syncStage}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function ModalContent({ provider, isBusy, syncStage, onClose, onSubmit }) {
  const [model, setModel] = useState(provider.model || provider.defaultModel);
  const [accountHandle, setAccountHandle] = useState(
    provider.accountHandle || `demo@${provider.id}.app`
  );
  const [scopes, setScopes] = useState(
    provider.scopes?.length ? provider.scopes : provider.supportedScopes
  );

  const toggleScope = (scopeId) => {
    setScopes((current) =>
      current.includes(scopeId)
        ? current.filter((s) => s !== scopeId)
        : [...current, scopeId]
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!scopes.length || isBusy) return;
    onSubmit({ model, accountHandle, scopes });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="wearable-modal-head">
        <div className="wearable-modal-brand">
          <span className="wearable-badge-icon" style={{ color: provider.accent }}>
            <WearableIcon providerId={provider.id} size={24} />
          </span>
          <div>
            <p className="eyebrow">
              {provider.connected ? 'Device settings' : 'Simulated OAuth pairing'}
            </p>
            <h2 id="wearable-modal-title">
              {provider.connected ? `Configure ${provider.name}` : `Connect ${provider.name}`}
            </h2>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close modal"
        >
          ✕
        </button>
      </div>

      <p className="wearable-sim-note">
        UI preview only — pairing and sync run locally in your browser with realistic sample
        biometrics.
      </p>

      <div className="form-group">
        <label htmlFor="wearable-model">Device model</label>
        <select
          id="wearable-model"
          value={model}
          disabled={isBusy}
          onChange={(e) => setModel(e.target.value)}
        >
          {provider.models.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="wearable-account">Account label</label>
        <input
          id="wearable-account"
          value={accountHandle}
          maxLength={80}
          disabled={isBusy}
          placeholder={`you@${provider.id}.app`}
          onChange={(e) => setAccountHandle(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Data permissions</label>
        <div className="wearable-scope-list">
          {WEARABLE_SCOPES.filter((s) => provider.supportedScopes.includes(s.id)).map((scope) => {
            const checked = scopes.includes(scope.id);
            return (
              <label key={scope.id} className={`wearable-scope-item${checked ? ' is-checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={isBusy}
                  onChange={() => toggleScope(scope.id)}
                />
                <span>{scope.label}</span>
              </label>
            );
          })}
        </div>
        {!scopes.length && (
          <span className="form-note is-bad">Select at least one metric to sync.</span>
        )}
      </div>

      {isBusy && syncStage && (
        <div className="wearable-progress" role="status" aria-live="polite">
          <SyncIcon size={15} spinning />
          <span>{syncStage}</span>
        </div>
      )}

      <div className="form-row wearable-modal-actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isBusy || !scopes.length}
        >
          {isBusy
            ? 'Connecting…'
            : provider.connected
              ? 'Save configuration'
              : `Connect ${provider.name}`}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          disabled={isBusy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
