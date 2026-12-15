export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildDateOptions(days = 60) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const options = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const label = i === 0 ? 'Today' : `${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getDate()}`;
    options.push({ date: d, label });
  }
  return options;
}

export function getDefaultStartDate() {
  const base = new Date(Date.now() + 90 * 60 * 1000);
  const minute = Math.ceil(base.getMinutes() / 5) * 5;
  base.setMinutes(minute, 0, 0);
  return base;
}

export function formatDateDisplay(d) {
  return `${String(d.getDate()).padStart(2, '0')} ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTimeDisplay(d) {
  const h24 = d.getHours();
  const min = d.getMinutes();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 || 12;
  return `${hour12}:${String(min).padStart(2, '0')} ${period}`;
}

export function localDateISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatTime24(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function daysBetweenISO(startISO, endISO) {
  const diff = Math.round((Date.parse(`${endISO}T00:00:00Z`) - Date.parse(`${startISO}T00:00:00Z`)) / 86400000);
  return Math.max(1, diff + 1);
}

export function formatFareAmount(num) {
  return `₹${Math.round(Number(num) || 0).toLocaleString('en-IN')}`;
}
