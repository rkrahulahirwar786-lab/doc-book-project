const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_MS = 24 * 60 * 60 * 1000;

// 'YYYY-MM-DD' -> Date at UTC midnight (or null if invalid)
exports.parseDate = (str) => {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const d = new Date(`${str}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== str ? null : d;
};

exports.dayName = (date) => DAYS[date.getUTCDay()];
exports.WEEKDAYS_ALL = DAYS.slice(1).concat(DAYS[0]); // Monday..Sunday

// Today at UTC midnight, shifted by `offsetDays`.
// Booking dates are plain calendar days chosen by the user in their own timezone, so
// we allow one day of slack either side of UTC "today" to avoid rejecting valid local dates.
exports.utcToday = (offsetDays = 0) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() + offsetDays * DAY_MS);
};

// 'YYYY-MM' -> { start, end } (UTC, end exclusive) or null
exports.monthRange = (str) => {
  if (typeof str !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(str)) return null;
  const [y, m] = str.split('-').map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
};
