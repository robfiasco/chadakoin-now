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
// To add a new year: transcribe its PDF week by week into `weeks`, list its
// delay days in `holidays`, and point `calendarUrl` at the new PDF.

export const RECYCLING = {
  // BPU 2027 Recycling Calendar (BPU DocumentCenter 4299), transcribed week by week.
  calendarUrl: 'https://www.jamestownnybpu.gov/DocumentCenter/View/4299/2027-English-Recycling-Calendar-PDF',
  holidays: [
    { date: '2027-01-01', name: "New Year's Day" },
    { date: '2027-05-31', name: 'Memorial Day' },
    { date: '2027-09-06', name: 'Labor Day' },
    { date: '2027-11-25', name: 'Thanksgiving' },
  ],
  weeks: {
    '2027-01-04': 'plastic',
    '2027-01-11': 'paper',
    '2027-01-18': 'cardboard',
    '2027-01-25': 'plastic',
    '2027-02-01': 'cardboard',
    '2027-02-08': 'plastic',
    '2027-02-15': 'metal',
    '2027-02-22': 'cardboard',
    '2027-03-01': 'plastic',
    '2027-03-08': 'cardboard',
    '2027-03-15': 'plastic',
    '2027-03-22': 'paper',
    '2027-03-29': 'cardboard',
    '2027-04-05': 'plastic',
    '2027-04-12': 'metal',
    '2027-04-19': 'cardboard',
    '2027-04-26': 'plastic',
    '2027-05-03': 'cardboard',
    '2027-05-10': 'plastic',
    '2027-05-17': 'paper',
    '2027-05-24': 'cardboard',
    '2027-05-31': 'plastic',
    '2027-06-07': 'cardboard',
    '2027-06-14': 'plastic',
    '2027-06-21': 'metal',
    '2027-06-28': 'cardboard',
    '2027-07-05': 'plastic',
    '2027-07-12': 'paper',
    '2027-07-19': 'cardboard',
    '2027-07-26': 'plastic',
    '2027-08-02': 'cardboard',
    '2027-08-09': 'plastic',
    '2027-08-16': 'metal',
    '2027-08-23': 'cardboard',
    '2027-08-30': 'plastic',
    '2027-09-06': 'cardboard',
    '2027-09-13': 'paper',
    '2027-09-20': 'cardboard',
    '2027-09-27': 'plastic',
    '2027-10-04': 'cardboard',
    '2027-10-11': 'plastic',
    '2027-10-18': 'metal',
    '2027-10-25': 'cardboard',
    '2027-11-01': 'plastic',
    '2027-11-08': 'cardboard',
    '2027-11-15': 'plastic',
    '2027-11-22': 'paper',
    '2027-11-29': 'cardboard',
    '2027-12-06': 'plastic',
    '2027-12-13': 'metal',
    '2027-12-20': 'cardboard',
    '2027-12-27': 'plastic',
  },
};
