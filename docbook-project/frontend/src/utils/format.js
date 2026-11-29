const pad = (n) => String(n).padStart(2, '0');

// Today's calendar date in the user's own timezone, as YYYY-MM-DD.
export const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Appointment dates are stored at UTC midnight, so read them back as UTC (no timezone shift).
export const dateKey = (iso) => new Date(iso).toISOString().slice(0, 10);

const parts = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const dayOf = (key) => parts(key).getUTCDate();
export const monthShort = (key) => parts(key).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
export const weekdayLong = (key) => parts(key).toLocaleString('en', { weekday: 'long', timeZone: 'UTC' });
export const prettyDate = (key) =>
  parts(key).toLocaleString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

export const currentMonth = () => todayLocal().slice(0, 7);
