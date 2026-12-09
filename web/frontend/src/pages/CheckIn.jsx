import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkinApi } from '../api/wellness';
import PageShell from '../components/layout/PageShell';
import { WearableIcon } from '../components/wearables/WearableIcon';
import ScoreScale from '../components/wellness/ScoreScale';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useWearables } from '../hooks/useWearables';
import { buildGoogleCalendarLink } from '../utils/calendar';
import { formatDay, lastNDays, relativeDayLabel, todayISO } from '../utils/dates';
import { formatDuration } from '../utils/wearables';

const MOOD_LABELS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
const ENERGY_LABELS = ['Drained', 'Tired', 'Steady', 'Lively', 'Charged'];
const HISTORY_DAYS = 35;

export default function CheckIn() {
  useDocumentTitle('Check-in');
  const { primaryDevice, todayMetrics, preferences } = useWearables();
  const [day, setDay] = useState(todayISO);
  const [history, setHistory] = useState([]);
  const [streak, setStreak] = useState(null);

  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [note, setNote] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [wearableApplied, setWearableApplied] = useState('');

  const byDate = useMemo(
    () => Object.fromEntries(history.map((c) => [c.checkin_date, c])),
    [history]
  );
  const existing = byDate[day] ?? null;
  const strip = useMemo(() => lastNDays(HISTORY_DAYS), []);
  const checkInUrl = typeof window !== 'undefined' ? `${window.location.origin}/checkin` : '';
  const calendarHref = useMemo(
    () =>
      buildGoogleCalendarLink({
        title: 'Daily Sankalp Check-in',
        details: checkInUrl
          ? `Log your daily mood and energy in Sankalp: ${checkInUrl}`
          : 'Log your daily mood and energy in Sankalp.',
      }),
    [checkInUrl]
  );

  const fillForm = (checkin) => {
    setMood(checkin?.mood_score ?? 3);
    setEnergy(checkin?.energy_score ?? 3);
    setNote(checkin?.note ?? '');
  };

  const reload = useCallback(async () => {
    const [entries, streakData] = await Promise.all([
      checkinApi.list({ days: HISTORY_DAYS }),
      checkinApi.streak(),
    ]);
    setHistory(entries);
    setStreak(streakData);
    return entries;
  }, []);

  useEffect(() => {
    reload()
      .then((entries) => fillForm(entries.find((c) => c.checkin_date === todayISO())))
      .catch((err) => setError(err.response?.data?.error?.message || 'Could not load your check-ins.'))
      .finally(() => setIsLoading(false));
  }, [reload]);

  const selectDay = (iso) => {
    setDay(iso);
    setSaved('');
    setWearableApplied('');
    fillForm(byDate[iso]);
  };

  const applyWearableEnergy = () => {
    if (!todayMetrics) return;
    setEnergy(todayMetrics.suggestedEnergy);
    setWearableApplied(
      `Energy set to ${todayMetrics.suggestedEnergy}/5 from ${primaryDevice?.model || 'wearable'} readiness.`
    );
  };

  const run = async (action, doneMessage, failMessage) => {
    setIsSaving(true);
    setError('');
    setSaved('');
    try {
      await action();
      await reload();
      setSaved(doneMessage);
    } catch (err) {
      setError(err.response?.data?.error?.message || failMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = (event) => {
    event.preventDefault();
    run(
      () =>
        checkinApi.save({
          mood_score: mood,
          energy_score: energy,
          note: note.trim() || null,
          checkin_date: day,
        }),
      existing ? 'Updated.' : 'Saved.',
      'Could not save that check-in.'
    );
  };

  const handleDelete = () => {
    const remove = async () => {
      await checkinApi.remove(existing.id);
      fillForm(null);
    };
    run(remove, 'Removed.', 'Could not remove that check-in.');
  };

  return (
    <PageShell
      eyebrow="Daily"
      title="How are you today?"
      subtitle={
        streak?.current_streak
          ? `${streak.current_streak} day${streak.current_streak === 1 ? '' : 's'} running · longest ${streak.longest_streak}`
          : 'One check-in starts a streak.'
      }
      actions={
        <>
          <a
            href={calendarHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            title="Schedule a daily check-in reminder in Google Calendar"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="2" />
              <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Add to Google Calendar
          </a>
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            Back to dashboard
          </Link>
        </>
      }
    >
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="panel-row is-lopsided">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{relativeDayLabel(day)}</h2>
              <p>{existing ? 'Already recorded — saving will re-rate it.' : 'Not recorded yet.'}</p>
            </div>
            <input
              type="date"
              className="date-input"
              aria-label="Select check-in date"
              value={day}
              max={todayISO()}
              onChange={(e) => selectDay(e.target.value || todayISO())}
            />
          </div>

          <form onSubmit={handleSave} className="checkin-form">
            {day === todayISO() && primaryDevice && preferences.suggestCheckInEnergy && todayMetrics && (
              <div className="wearable-checkin-hint">
                <div className="wearable-checkin-info">
                  <span style={{ color: primaryDevice.accent }}>
                    <WearableIcon providerId={primaryDevice.id} size={17} />
                  </span>
                  <span>
                    <strong>{primaryDevice.model}</strong> · {formatDuration(todayMetrics.sleepMinutes)} sleep ·{' '}
                    {todayMetrics.hrvMs} ms HRV · Readiness {todayMetrics.readiness}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={applyWearableEnergy}
                >
                  Use wearable energy ({todayMetrics.suggestedEnergy})
                </button>
                {wearableApplied && (
                  <p className="form-note is-good" role="status" aria-live="polite">
                    {wearableApplied}
                  </p>
                )}
              </div>
            )}

            <div className="form-group">
              <label>Mood</label>
              <ScoreScale name="Mood" value={mood} labels={MOOD_LABELS} onChange={setMood} />
            </div>

            <div className="form-group">
              <label>Energy</label>
              <ScoreScale
                name="Energy"
                value={energy}
                labels={ENERGY_LABELS}
                onChange={setEnergy}
              />
            </div>

            <div className="form-group">
              <label htmlFor="note">Anything worth remembering?</label>
              <textarea
                id="note"
                value={note}
                maxLength={2000}
                placeholder="Optional. A line is enough."
                onChange={(e) => setNote(e.target.value)}
                style={{ minHeight: '96px' }}
              />
            </div>

            <div className="form-row">
              <button type="submit" className="btn btn-primary" disabled={isSaving}>
                {isSaving ? 'Saving…' : existing ? 'Update check-in' : 'Save check-in'}
              </button>
              {existing && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleDelete}
                  disabled={isSaving}
                >
                  Remove
                </button>
              )}
              {saved && (
                <span className="form-note is-good" role="status" aria-live="polite">
                  {saved}
                </span>
              )}
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Last {HISTORY_DAYS} days</h2>
              <p>{history.length} recorded · tap a day to edit it</p>
            </div>
          </div>

          {isLoading ? (
            <div className="page-loader">
              <span className="spinner" />
            </div>
          ) : (
            <>
              <div className="day-strip">
                {strip.map((iso) => {
                  const entry = byDate[iso];
                  return (
                    <button
                      key={iso}
                      type="button"
                      title={`${formatDay(iso)}${entry ? ` · mood ${entry.mood_score}` : ' · no check-in'}`}
                      aria-label={`${formatDay(iso)}${entry ? `, mood ${entry.mood_score}` : ', no check-in'}`}
                      aria-pressed={iso === day}
                      className={`day-cell${entry ? ' is-filled' : ''}${iso === day ? ' is-selected' : ''}`}
                      style={
                        entry ? { background: `var(--mood-${entry.mood_score})` } : undefined
                      }
                      onClick={() => selectDay(iso)}
                    />
                  );
                })}
              </div>

              <div className="scale-legend">
                {MOOD_LABELS.map((label, i) => (
                  <span key={label}>
                    <i style={{ background: `var(--mood-${i + 1})` }} />
                    {label}
                  </span>
                ))}
              </div>

              {history.length ? (
                <ul className="recent-list">
                  {[...history]
                    .sort((a, b) => b.checkin_date.localeCompare(a.checkin_date))
                    .slice(0, 6)
                    .map((entry) => (
                      <li key={entry.id}>
                        <button type="button" onClick={() => selectDay(entry.checkin_date)}>
                          <span
                            className="recent-dot"
                            style={{ background: `var(--mood-${entry.mood_score})` }}
                          />
                          <span className="recent-day">{formatDay(entry.checkin_date)}</span>
                          <span className="recent-note">
                            {entry.note || `Mood ${entry.mood_score} · energy ${entry.energy_score}`}
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              ) : (
                <div className="empty-state">Nothing recorded yet. Start with today.</div>
              )}
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
}
