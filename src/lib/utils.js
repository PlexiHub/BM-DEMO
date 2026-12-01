import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatBDT(amount) {
  const num = Number(amount || 0);
  return `৳${num.toLocaleString('en-BD')}`;
}

export function toISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr, days) {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function getDayOfWeekIndex(dateStr) {
  return parseISODate(dateStr).getDay(); // 0 = Sun ... 6 = Sat
}

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_NAMES_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
// Bangladesh clinic week order: Saturday through Friday
export const CLINIC_WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export function formatDisplayDate(dateStr, options = {}) {
  const d = parseISODate(dateStr);
  return d.toLocaleDateString('en-GB', {
    weekday: options.weekday ?? 'short',
    day: 'numeric',
    month: 'short',
    year: options.year ?? 'numeric',
  });
}

export function formatShortDate(dateStr) {
  const d = parseISODate(dateStr);
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function parseTimeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(timeStr) {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function getWeekDates(anchorDateStr) {
  // Returns 7 days starting on Saturday of the week containing anchorDateStr
  const d = parseISODate(anchorDateStr);
  const day = d.getDay(); // 0=Sun..6=Sat
  const offsetToSaturday = day === 6 ? 0 : -(day + 1);
  const saturday = addDays(anchorDateStr, offsetToSaturday);
  return Array.from({ length: 7 }, (_, i) => addDays(saturday, i));
}

export function getInitials(name = '') {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
