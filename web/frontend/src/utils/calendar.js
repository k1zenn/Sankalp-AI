function formatCalendarDateTime(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

/**
 * Builds an "Add to Google Calendar" template URL for a recurring reminder event.
 */
export function buildGoogleCalendarLink({
  title,
  details = '',
  startHour = 21,
  startMinute = 0,
  durationMinutes = 15,
  recur = 'RRULE:FREQ=DAILY',
} = {}) {
  const start = new Date();
  start.setHours(startHour, startMinute, 0, 0);
  // Start tomorrow if today's reminder slot has already passed.
  if (start.getTime() <= Date.now()) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatCalendarDateTime(start)}/${formatCalendarDateTime(end)}`,
  });

  if (details) params.set('details', details);
  if (recur) params.set('recur', recur);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timeZone) params.set('ctz', timeZone);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
