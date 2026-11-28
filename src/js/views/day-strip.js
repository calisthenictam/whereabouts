/**
 * Day picker used on both screens:
 *   [‹]  Today 28 | Tmrw 29 | Mon 30 | ...  [›]  [📅]
 *
 * - A swipeable strip of days from today up to DAYS_AHEAD.
 * - Arrow buttons scroll the strip one "page" left or right.
 * - The 📅 button opens our own month calendar (see month-calendar.js).
 * - The 1st of each month shows the month name, so you know where you are.
 */

import { esc, $, $$ } from "../dom.js";
import { DAYS_AHEAD, LOCALE, dayChip, dayLabel, fromDateKey, todayKey, upcomingDays } from "../time.js";
import { openCalendarSheet } from "./month-calendar.js";

/**
 * @param {string} selectedDate "YYYY-MM-DD"
 * @param {{marked?: Set<string>}} [opts] days to mark with a dot (e.g. my entries)
 */
export function dayStripHtml(selectedDate, { marked = new Set() } = {}) {
  const today = todayKey();
  const days = upcomingDays(DAYS_AHEAD + 1);
  return `
    <div class="strip-head">
      <span class="strip-month" aria-live="polite">${esc(monthLabel(selectedDate))}</span>
      <button type="button" class="today-btn"${selectedDate === today ? " hidden" : ""}>↩ Back to today</button>
    </div>
    <div class="day-picker">
      <button type="button" class="strip-arrow strip-prev" aria-label="Earlier days">‹</button>
      <div class="day-strip" role="tablist" aria-label="Choose a day">
        ${days
          .map((date, i) => {
            const chip = dayChip(date);
            const isFirstOfMonth = chip.bottom === "1";
            // Always the weekday (or Today/Tmrw). A new month gets a small "Dec" tag on top instead.
            const top = i === 0 ? "Today" : i === 1 ? "Tmrw" : chip.top;
            const monthTag = isFirstOfMonth && i > 0 ? fromDateKey(date).toLocaleDateString(LOCALE, { month: "short" }) : "";
            const selected = date === selectedDate;
            const classes = ["day-chip"];
            if (selected) classes.push("selected");
            if (i === 0) classes.push("is-today");
            if (marked.has(date)) classes.push("marked");
            if (monthTag) classes.push("month-start");
            if ([0, 6].includes(fromDateKey(date).getDay())) classes.push("weekend");
            return `<button type="button" class="${classes.join(" ")}" role="tab"
              aria-selected="${selected}" data-date="${date}"${monthTag ? ` data-month="${esc(monthTag)}"` : ""}
              aria-label="${esc(dayLabel(date, { long: true }))}">
              <span class="day-top">${esc(top)}</span>
              <span class="day-num">${esc(chip.bottom)}</span>
            </button>`;
          })
          .join("")}
      </div>
      <button type="button" class="strip-arrow strip-next" aria-label="Later days">›</button>
      <button type="button" class="strip-calendar" title="Open calendar" aria-label="Open calendar">📅</button>
    </div>`;
}

/** "December 2026" */
function monthLabel(date) {
  return fromDateKey(date).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
}

/**
 * Wire up clicks, arrows and the calendar. Call after inserting dayStripHtml().
 * @param {HTMLElement} root   element that contains the strip
 * @param {(date: string) => void} onSelect
 * @param {{onCalendar?: () => void}} [opts] replace what the 📅 button does
 */
export function wireDayStrip(root, onSelect, { onCalendar } = {}) {
  const strip = $(".day-strip", root);
  const prev = $(".strip-prev", root);
  const next = $(".strip-next", root);

  $$(".day-chip", strip).forEach((chip) => chip.addEventListener("click", () => onSelect(chip.dataset.date)));

  // Arrows scroll by most of the visible width, so one day stays visible for context.
  const page = () => Math.max(strip.clientWidth * 0.8, 120);
  prev.addEventListener("click", () => strip.scrollBy({ left: -page(), behavior: "smooth" }));
  next.addEventListener("click", () => strip.scrollBy({ left: page(), behavior: "smooth" }));

  const month = $(".strip-month", root);
  const todayBtn = $(".today-btn", root);
  todayBtn.addEventListener("click", () => onSelect(todayKey()));

  // The month label starts as the selected day's month (set in the HTML) and only follows
  // the strip once the user scrolls it themselves (not when we centre the selected day).
  let userScrolling = false;

  /** Arrows on/off at the ends; month label follows what you scroll to; Today button when away from today. */
  function updateArrows() {
    prev.disabled = strip.scrollLeft <= 2;
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
    // Month of the chip in the middle of the strip (= the selected day right after it's centred).
    const box = strip.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    const chips = $$(".day-chip", strip);
    const centre =
      chips.find((c) => {
        const r = c.getBoundingClientRect();
        return r.left <= middle && r.right >= middle;
      }) || chips.find((c) => c.getBoundingClientRect().left >= middle);
    if (centre && userScrolling) month.textContent = monthLabel(centre.dataset.date);
    const selected = $(".day-chip.selected", strip);
    todayBtn.hidden = !(strip.scrollLeft > 60 || (selected && selected.dataset.date !== todayKey()));
  }
  strip.addEventListener("scroll", updateArrows, { passive: true });

  // 📅: our own calendar (one day by default; screens can offer more, see onCalendar).
  $(".strip-calendar", root).addEventListener("click", () => {
    if (onCalendar) return onCalendar();
    const selected = $(".day-chip.selected", strip)?.dataset.date || todayKey();
    openCalendarSheet({ title: "Go to a day", selected: [selected], onDone: (dates) => onSelect(dates[0]) });
  });

  // Keep the selected day in view (centred) without scrolling the whole page.
  // Measured with getBoundingClientRect so it works whatever the page layout is.
  const selected = $(".day-chip.selected", strip);
  if (selected) {
    const offset = selected.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollLeft += offset - (strip.clientWidth - selected.offsetWidth) / 2;
  }
  updateArrows();
  // Our own centring fires a scroll event too; only count scrolling that happens after it.
  setTimeout(() => (userScrolling = true), 150);
}
