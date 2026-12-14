export function WearableIcon({ providerId, size = 22 }) {
  switch (providerId) {
    case 'fitbit':
      // Signature Fitbit dotted diamond motif
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.4" />
          <circle cx="9" cy="8.5" r="1.5" />
          <circle cx="9" cy="12" r="1.5" />
          <circle cx="9" cy="15.5" r="1.5" />
          <circle cx="13" cy="5.5" r="1.6" />
          <circle cx="13" cy="9.8" r="1.6" />
          <circle cx="13" cy="14.2" r="1.6" />
          <circle cx="13" cy="18.5" r="1.6" />
          <circle cx="17.5" cy="8.2" r="1.7" />
          <circle cx="17.5" cy="12" r="1.7" />
          <circle cx="17.5" cy="15.8" r="1.7" />
        </svg>
      );
    case 'apple_watch':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="6.5" y="5.5" width="11" height="13" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 5.5V3h6v2.5M9 18.5V21h6v-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M12 14.3s-2.6-1.7-2.6-3.3a1.5 1.5 0 0 1 2.6-1 1.5 1.5 0 0 1 2.6 1c0 1.6-2.6 3.3-2.6 3.3z"
            fill="currentColor"
          />
        </svg>
      );
    case 'garmin':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 4.5 20 18.5H4L12 4.5z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="12" cy="14" r="1.6" fill="currentColor" />
        </svg>
      );
    case 'oura':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8.5 5.2h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="13.2" r="5.8" stroke="currentColor" strokeWidth="2.1" />
        </svg>
      );
    case 'whoop':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 12h3.2l2.1-5 3.1 10 2.5-6.8L16.8 12H20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'google_fit':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" strokeDasharray="34 10" />
          <path d="M8.5 12.3 11 14.8l4.8-5.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function SyncIcon({ size = 14, spinning = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={spinning ? 'is-spinning' : undefined}
      aria-hidden="true"
    >
      <path
        d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
