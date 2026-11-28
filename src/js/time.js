/**
 * Time helpers.
 *
 * Times are stored as "HH:MM" strings (24h) and dates as "YYYY-MM-DD"
 * in the user's local time zone. Internally we often work in
 * "minutes since midnight" because that makes sliders and comparisons easy.
 */

/**
 * Language for every date and day name in the app (e.g. "Monday, Dec 7", "Tue").
 * Fixed to English so it doesn't follow the computer's or Outlook's language.
 */
export const LOCALE = "en-US";

/** "08:30" -> 510 */
export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** 510 -> "08:30" */
export function fromMinutes(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Parse loosely typed times: "7:52", "0752", "7", "20.30", "8:5" -> "HH:MM".
 * Returns null if the input is not a valid time.
 */
export function parseTime(input) {
  const raw = String(input).trim().replace(/[.\s]/g, ":");
  let h;
  let m;
  if (/^\d{1,2}$/.test(raw)) {
    h = Number(raw);
    m = 0;
  } else if (/^\d{3,4}$/.test(raw)) {
    h = Number(raw.slice(0, -2));
    m = Number(raw.slice(-2));
  } else {
    const match = raw.match(/^(\d{1,2}):(\d{1,2})$/);
    if (!match) return null;
    h = Number(match[1]);
    m = Number(match[2]);
  }
  if (h > 23 || m > 59) return null;
  return fromMinutes(h * 60 + m);
}

/** Local date -> "YYYY-MM-DD" (not toISOString, which would use UTC). */
export function toDateKey(date) {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

/** "YYYY-MM-DD" -> local Date at midnight. */
export function fromDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey() {
  return toDateKey(new Date());
}

/** Date key `offset` days from today. */
export function addDays(key, offset) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + offset);
  return toDateKey(date);
}

/** How far ahead people can plan and look (days). Change here to extend. */
export const DAYS_AHEAD = 90;

/** List of the next `count` date keys, starting today. */
export function upcomingDays(count = DAYS_AHEAD + 1) {
  const today = todayKey();
  return Array.from({ length: count }, (_, i) => addDays(today, i));
}

/** "Today", "Tomorrow", or e.g. "Wed 3 Dec". */
export function dayLabel(key, { long = false } = {}) {
  const today = todayKey();
  if (key === today) return "Today";
  if (key === addDays(today, 1)) return "Tomorrow";
  if (key === addDays(today, -1)) return "Yesterday";
  return fromDateKey(key).toLocaleDateString(LOCALE, {
    weekday: long ? "long" : "short",
    day: "numeric",
    month: "short",
  });
}

/** Short weekday + day number, for the day chips: { top: "Wed", bottom: "3" }. */
export function dayChip(key) {
  const date = fromDateKey(key);
  return {
    top: date.toLocaleDateString(LOCALE, { weekday: "short" }),
    bottom: String(date.getDate()),
  };
}

/** Minutes since midnight right now (local time). */
export function nowMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/** "08:00–17:00" */
export function formatRange(start, end) {
  return `${start}–${end}`;
}
