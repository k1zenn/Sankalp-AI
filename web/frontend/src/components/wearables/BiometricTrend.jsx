import { useMemo, useState } from 'react';
import { formatDay } from '../../utils/dates';
import { formatDuration } from '../../utils/wearables';

const W = 1000;
const H = 300;
const PAD = { top: 24, right: 18, bottom: 32, left: 48 };

const METRIC_CONFIG = {
  sleepHours: {
    label: 'Sleep',
    color: '#00b0b9',
    min: 5,
    max: 9.5,
    ticks: [5, 6.5, 8, 9.5],
    axisLabel: (v) => `${v}h`,
    formatValue: (day) => formatDuration(day.sleepMinutes),
  },
  hrvMs: {
    label: 'HRV',
    color: 'var(--brand)',
    min: 35,
    max: 85,
    ticks: [40, 55, 70, 85],
    axisLabel: (v) => `${v}`,
    formatValue: (day) => `${day.hrvMs} ms`,
  },
  restingHr: {
    label: 'Resting HR',
    color: '#e8788a',
    min: 48,
    max: 72,
    ticks: [48, 56, 64, 72],
    axisLabel: (v) => `${v}`,
    formatValue: (day) => `${day.restingHr} bpm`,
  },
  steps: {
    label: 'Steps',
    color: '#10b981',
    min: 2000,
    max: 14000,
    ticks: [2000, 6000, 10000, 14000],
    axisLabel: (v) => `${Math.round(v / 1000)}k`,
    formatValue: (day) => `${day.steps.toLocaleString()} steps`,
  },
};

function splinePath(coords) {
  if (coords.length === 0) return '';
  if (coords.length === 1) return '';
  if (coords.length === 2) {
    return `M${coords[0].x},${coords[0].y}L${coords[1].x},${coords[1].y}`;
  }

  let d = `M${coords[0].x},${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[i - 1] || coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || p2;

    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function BiometricTrend({ history = [], metric = 'sleepHours' }) {
  const [hover, setHover] = useState(null);
  const cfg = METRIC_CONFIG[metric] || METRIC_CONFIG.sleepHours;

  const geometry = useMemo(() => {
    const n = Math.max(history.length - 1, 1);
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const x = (i) => PAD.left + (i / n) * innerW;
    const y = (v) => {
      const clamped = Math.min(cfg.max, Math.max(cfg.min, v));
      return PAD.top + innerH - ((clamped - cfg.min) / (cfg.max - cfg.min)) * innerH;
    };

    const coords = history.map((day, i) => ({
      x: x(i),
      y: y(day[metric] ?? cfg.min),
    }));

    const line = splinePath(coords);
    const area =
      coords.length > 1
        ? `${line}L${coords[coords.length - 1].x},${H - PAD.bottom}L${coords[0].x},${H - PAD.bottom}Z`
        : '';

    return { x, y, coords, line, area };
  }, [history, metric, cfg]);

  if (!history.length) {
    return <p className="chart-empty">No wearable data synced yet.</p>;
  }

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - rect.left) / rect.width) * W;
    const n = Math.max(history.length - 1, 1);
    const ratio = (local - PAD.left) / (W - PAD.left - PAD.right);
    const index = Math.round(Math.min(Math.max(ratio, 0), 1) * n);
    setHover(index);
  };

  const active = hover === null ? null : history[hover];
  const gradientId = `bio-area-${metric}`;

  return (
    <div className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${cfg.label} trend over the last ${history.length} days`}
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cfg.color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={cfg.color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {cfg.ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={geometry.y(tick)}
              y2={geometry.y(tick)}
              className="chart-grid"
            />
            <text x={4} y={geometry.y(tick) + 4} className="chart-axis">
              {cfg.axisLabel(tick)}
            </text>
          </g>
        ))}

        {geometry.area && <path d={geometry.area} fill={`url(#${gradientId})`} />}

        {geometry.line && (
          <path d={geometry.line} className="chart-line" style={{ stroke: cfg.color }} />
        )}

        {geometry.coords.map((pt, idx) => (
          <circle
            key={history[idx].date}
            cx={pt.x}
            cy={pt.y}
            r={hover === idx ? 5 : 2.8}
            style={{ fill: cfg.color, opacity: hover === idx ? 1 : 0.72 }}
          />
        ))}

        {active && (
          <g className="chart-cursor">
            <line
              x1={geometry.x(hover)}
              x2={geometry.x(hover)}
              y1={PAD.top}
              y2={H - PAD.bottom}
            />
            <circle
              cx={geometry.x(hover)}
              cy={geometry.coords[hover].y}
              r="6"
              style={{ stroke: cfg.color }}
            />
          </g>
        )}
      </svg>

      <div className="chart-legend">
        <span className="key" style={{ '--legend-color': cfg.color }}>
          <i className="wearable-legend-swatch" style={{ background: cfg.color }} />
          {cfg.label} (last {history.length} days)
        </span>
        {active && (
          <span className="chart-readout">
            {formatDay(active.date)} — {cfg.formatValue(active)} · readiness {active.readiness}
          </span>
        )}
      </div>
    </div>
  );
}
