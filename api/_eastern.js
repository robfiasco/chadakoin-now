// "Today in Jamestown" for server code. Release dates, notice windows and
// the daily fact all follow the Eastern calendar date; Vercel runs in UTC,
// which would flip them about five hours early.

const FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric', month: '2-digit', day: '2-digit',
});

// YYYY-MM-DD for the Eastern calendar date of `d`.
export function easternDateKey(d = new Date()) {
  return FORMAT.format(d);
}

// Day of the year (Jan 1 = 1) for the Eastern calendar date of `d`.
export function easternDayOfYear(d = new Date()) {
  const key = easternDateKey(d);
  const [y, m, day] = key.split('-').map(Number);
  return { key, day: Math.round((Date.UTC(y, m - 1, day) - Date.UTC(y, 0, 0)) / 86400000) };
}
