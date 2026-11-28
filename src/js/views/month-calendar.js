/**
 * Month calendar picker (our own, instead of the browser's date picker,
 * which can only pick one day and may show AM/PM or Sunday-first weeks).
 *
 * Modes:
 *   "single" – tap one day.
 *   "range"  – tap the first day, then the last day: everything between is selected
 *              (weekends left out if skipWeekends). A third tap starts a new range.
 *   "pick"   – tap days one by one to add/remove them (e.g. Mon, Wed, Fri).
 *
 * Also exports openCalendarSheet() which shows it in a bottom sheet.
 */

import { esc, $, $$, keepFocus } from "../dom.js";
import { DAYS_AHEAD, LOCALE, addDays, dayLabel, fromDateKey, toDateKey, todayKey } from "../time.js";

const isWeekend = (key) => [0, 6].includes(fromDateKey(key).getDay());

/** Every day from a to b (sorted keys), leaving out Saturdays and Sundays if skipWeekends. */
export function fillDates(a, b, skipWeekends) {
  const out = [];
  for (let d = a; d <= b; d = addDays(d, 1)) {
    if (!(skipWeekends && isWeekend(d))) out.push(d);
  }
  return out.length ? out : [a]; // e.g. a Sat–Sun range with weekends skipped
}

/**
 * @param {HTMLElement} container
 * @param {{
 *   mode: "single"|"range"|"pick",
 *   selected?: string[],
 *   skipWeekends?: boolean,
 *   marked?: Set<string>,          // days with a dot (e.g. already planned)
 *   onChange?: (dates: string[]) => void,
 * }} opts
 */
export function createMonthCalendar(container, opts) {
  const today = todayKey();
  const min = today;
  const max = addDays(today, DAYS_AHEAD);
  const state = {
    mode: opts.mode,
    selected: new Set(opts.selected || []),
    anchor: opts.selected?.length === 1 ? opts.selected[0] : null, // first tap of a range
    skipWeekends: opts.skipWeekends ?? true,
    month: (opts.selected?.[0] || today).slice(0, 7),
  };

  const sorted = () => [...state.selected].sort();

  const fillRange = (a, b) => new Set(fillDates(a, b, state.skipWeekends));

  function tap(date) {
    if (state.mode === "single") {
      state.selected = new Set([date]);
    } else if (state.mode === "pick") {
      state.selected.has(date) ? state.selected.delete(date) : state.selected.add(date);
    } else if (!state.anchor || state.selected.size > 1 || date < state.anchor) {
      // range: first tap (or starting over)
      state.anchor = date;
      state.selected = new Set([date]);
    } else {
      // range: second tap fills everything in between
      state.selected = fillRange(state.anchor, date);
      state.anchor = null;
    }
    keepFocus(container, render);
    opts.onChange?.(sorted());
  }

  function render() {
    const [y, m] = state.month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday first
    const monthName = first.toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
    const weekdays = Array.from({ length: 7 }, (_, i) =>
      new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, { weekday: "short" }).slice(0, 2)
    );
    const list = sorted();
    const lo = list[0];
    const hi = list[list.length - 1];

    let cells = "";
    for (let i = 0; i < lead; i++) cells += `<span class="cal-cell empty"></span>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = toDateKey(new Date(y, m - 1, d));
      const disabled = key < min || key > max;
      const cls = ["cal-cell", "pickable"];
      if (state.selected.has(key)) cls.push("sel");
      else if (state.mode === "range" && lo && key > lo && key < hi) cls.push("in-range"); // skipped weekend inside a range
      if (key === state.anchor) cls.push("anchor");
      if (key === today) cls.push("today");
      if (isWeekend(key)) cls.push("weekend");
      if (opts.marked?.has(key)) cls.push("marked");
      cells += `<button type="button" class="${cls.join(" ")}" data-date="${key}"${disabled ? " disabled" : ""}
        aria-pressed="${state.selected.has(key)}" aria-label="${esc(dayLabel(key, { long: true }))}">
        <span class="cal-num">${d}</span></button>`;
    }

    const firstMonth = min.slice(0, 7);
    const lastMonth = max.slice(0, 7);
    container.innerHTML = `
      <div class="cal-nav">
        <button type="button" class="strip-arrow cal-prev" aria-label="Previous month"${state.month <= firstMonth ? " disabled" : ""}>‹</button>
        <span class="cal-month">${esc(monthName)}</span>
        <button type="button" class="strip-arrow cal-next" aria-label="Next month"${state.month >= lastMonth ? " disabled" : ""}>›</button>
      </div>
      <div class="cal-grid">
        ${weekdays.map((w) => `<span class="cal-wd">${esc(w)}</span>`).join("")}
        ${cells}
      </div>`;

    $(".cal-prev", container).addEventListener("click", () => shift(-1));
    $(".cal-next", container).addEventListener("click", () => shift(1));
    $$(".cal-cell[data-date]", container).forEach((c) => c.addEventListener("click", () => tap(c.dataset.date)));
  }

  function shift(delta) {
    const [y, m] = state.month.split("-").map(Number);
    state.month = toDateKey(new Date(y, m - 1 + delta, 1)).slice(0, 7);
    keepFocus(container, render);
  }

  render();

  return {
    /** Put keyboard focus on the selected day (or the first one that can be picked). */
    focus() {
      ($(".cal-cell.sel", container) || $(".cal-cell[data-date]:not(:disabled)", container))?.focus();
    },
    get skipWeekends() {
      return state.skipWeekends;
    },
    get dates() {
      return sorted();
    },
    get waitingForEnd() {
      return state.mode === "range" && Boolean(state.anchor);
    },
    setMode(mode) {
      state.mode = mode;
      state.anchor = null;
      const list = sorted();
      if (mode === "single" && list.length > 1) state.selected = new Set([list[0]]);
      // Picked days -> From–to: fill the span, so what you see is what gets saved.
      if (mode === "range" && list.length > 1) state.selected = fillRange(list[0], list[list.length - 1]);
      // Switching to From–to: the next tap is the FIRST day (a lone pre-selected day isn't a start).
      keepFocus(container, render);
      opts.onChange?.(sorted());
    },
    setSkipWeekends(skip) {
      state.skipWeekends = skip;
      if (state.mode === "range" && state.selected.size > 1) {
        const list = sorted();
        state.selected = fillRange(list[0], list[list.length - 1]);
      }
      keepFocus(container, render);
      opts.onChange?.(sorted());
    },
  };
}

/**
 * Calendar in a bottom sheet.
 * @param {{title: string, mode: string, selected?: string[], marked?: Set<string>,
 *          allowSeveral?: boolean, onDone: (dates: string[]) => void}} opts
 *   allowSeveral: show "One day / Several days" switch (My schedule).
 */
export function openCalendarSheet({ title, mode = "single", selected = [], marked, allowSeveral = false, onDone }) {
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet cal-sheet" role="dialog" aria-modal="true" aria-labelledby="cs-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="cs-title">${esc(title)}</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">✕</button>
      </div>
      ${
        allowSeveral
          ? `<div class="seg3" role="radiogroup" aria-label="How to select">
               <button type="button" data-mode="single">One day</button>
               <button type="button" data-mode="range">From – to</button>
               <button type="button" data-mode="pick">Pick days</button>
             </div>`
          : ""
      }
      <p class="cal-hint muted small"></p>
      <div class="cal-host"></div>
      <label class="check skip-row"><input type="checkbox" class="cs-skip" checked /> Skip weekends</label>
      <button type="button" class="btn btn-primary btn-block cs-done"></button>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));

  const hint = $(".cal-hint", overlay);
  const done = $(".cs-done", overlay);
  const skipRow = $(".skip-row", overlay);
  let currentMode = mode;

  const cal = createMonthCalendar($(".cal-host", overlay), {
    mode,
    selected,
    marked,
    onChange: update,
  });

  function update(dates = cal.dates) {
    const n = dates.length;
    hint.textContent = {
      single: "Tap a day.",
      range: cal.waitingForEnd ? "Now tap the last day." : "Tap the first day, then the last day.",
      pick: "Tap each day you want. Tap again to remove it.",
    }[currentMode];
    skipRow.hidden = currentMode !== "range";
    done.disabled = n === 0;
    done.textContent = n <= 1 ? "Use this day" : `Use these ${n} days`;
    $$(".seg3 button", overlay).forEach((b) => b.classList.toggle("selected", b.dataset.mode === currentMode));
  }

  $$(".seg3 button", overlay).forEach((b) =>
    b.addEventListener("click", () => {
      currentMode = b.dataset.mode;
      cal.setMode(currentMode);
    })
  );
  $(".cs-skip", overlay).addEventListener("change", (ev) => cal.setSkipWeekends(ev.target.checked));

  function close() {
    overlay.classList.remove("open");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => overlay.remove(), 200);
  }
  const onKey = (ev) => ev.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", (ev) => ev.target === overlay && close());
  $(".sheet-close", overlay).addEventListener("click", close);
  done.addEventListener("click", () => {
    const dates = cal.dates;
    close();
    if (dates.length) onDone(dates, currentMode, cal.skipWeekends);
  });

  update();
  cal.focus(); // keyboard users start inside the calendar, not behind the sheet
}
