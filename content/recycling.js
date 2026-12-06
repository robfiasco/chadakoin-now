// Recycling schedule additions served by GET /api/recycling (api/_recycling.js).
//
// The app ships with the 2026 BPU calendar built in (data/recyclingSchedule2026.ts
// and data/bpuHolidays.ts) and merges whatever is here on top, so a new year's
// calendar, or a correction to a week, is a deploy instead of an App Store build.
// An entry here for a date the app already has replaces the built-in one.
//
// weeks:       Monday of the collection week (YYYY-MM-DD) -> 'plastic' | 'paper' | 'metal' | 'cardboard'
// holidays:    observed holidays the BPU calendar marks as delay days
// calendarUrl: the BPU calendar PDF to link to; null keeps the built-in link
//
// To add 2027: transcribe the 2027 PDF week by week into `weeks`, list its
// delay days in `holidays`, and set `calendarUrl`.

export const RECYCLING = {
  calendarUrl: null,
  holidays: [],
  weeks: {},
};
