/**
 * Person calendar: tap someone's round profile picture on the Team screen
 * to see their shared schedule as a month calendar.
 *
 *   ‹  December 2026  ›
 *   Mo Tu We Th Fr Sa Su
 *   [colour-coded days: On-site, Remote, Hybrid, Away, Not working]
 *
 *   Tap a day -> its blocks, notes and hours below.
 *   "Upcoming time off" lists their next days off, grouped ("Dec 7 – Dec 18 · Vacation").
 */

import { esc, $, $$, keepFocus } from "../dom.js";
import { KINDS, badgeHtml, blocksListHtml, dayTotals, formatDuration, workKinds } from "../day.js";
import { initials } from "../identity.js";
import { DAYS_AHEAD, LOCALE, addDays, dayLabel, fromDateKey, toDateKey, todayKey } from "../time.js";

/** Colour class for a day in the calendar. */
function dayKind(entry) {
  if (!entry) return "";
  if (entry.off) return "off";
  const kinds = workKinds(entry);
  if (kinds.size > 1) return "hybrid";
  return [...kinds][0] || "away";
}

/** "YYYY-MM" of a date key. */
const monthOf = (key) => key.slice(0, 7);

/** Group future days off into ranges, joining across weekends: Fri + Mon = one range. */
function timeOffRanges(entries) {
  const off = entries.filter((e) => e.off && e.date >= todayKey()).sort((a, b) => a.date.localeCompare(b.date));
  const ranges = [];
  for (const e of off) {
    const last = ranges[ranges.length - 1];
    if (last && last.note === e.note && onlyWeekendBetween(last.to, e.date)) {
      last.to = e.date;
      last.days += 1;
    } else {
      ranges.push({ from: e.date, to: e.date, note: e.note, days: 1 });
    }
  }
  return ranges;
}

function onlyWeekendBetween(a, b) {
  for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) {
    const wd = fromDateKey(d).getDay();
    if (wd !== 0 && wd !== 6) return false;
  }
  return true;
}

/**
 * @param {{store: object, person: {name: string, email: string}, isMe: boolean, onEdit?: (date: string) => void}} opts
 */
export async function openPersonCalendar({ store, person, isMe, onEdit }) {
  const today = todayKey();
  const firstMonth = monthOf(today);
  const lastMonth = monthOf(addDays(today, DAYS_AHEAD));
  // From the 1st of this month, so this month's earlier days show too.
  const entries = await store.listMine(person.email, `${firstMonth}-01`);
  const byDate = new Map(entries.map((e) => [e.date, e]));

  const state = { month: firstMonth, selected: today };

  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `<div class="sheet person-sheet" role="dialog" aria-modal="true" aria-labelledby="pc-title"></div>`;
  document.body.appendChild(overlay);
  const sheet = $(".sheet", overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));

  function close() {
    overlay.classList.remove("open");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => overlay.remove(), 200);
  }
  function onKey(ev) {
    if (ev.key === "Escape") close();
  }
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", (ev) => ev.target === overlay && close());

  function render() {
    const [y, m] = state.month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday-first grid
    const monthName = first.toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
    const weekdays = Array.from({ length: 7 }, (_, i) =>
      new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, { weekday: "short" }).slice(0, 2)
    ); // 1 Jan 2024 was a Monday

    let cells = "";
    for (let i = 0; i < lead; i++) cells += `<span class="cal-cell empty"></span>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = toDateKey(new Date(y, m - 1, d));
      const entry = byDate.get(key);
      const kind = dayKind(entry);
      const classes = ["cal-cell"];
      if (kind) classes.push(`k-${kind}`);
      if (key === today) classes.push("today");
      if (key === state.selected) classes.push("selected");
      if (key < today) classes.push("past");
      const label = `${dayLabel(key, { long: true })}${entry ? `: ${KINDS[kind].label}` : ""}`;
      cells += `<button type="button" class="${classes.join(" ")}" data-date="${key}" aria-label="${esc(label)}">
        <span class="cal-num">${d}</span><span class="cal-mark" aria-hidden="true"></span></button>`;
    }

    const ranges = timeOffRanges(entries);
    const shared = entries.filter((e) => e.date >= today).length;

    sheet.innerHTML = `
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="pc-head">
        <span class="avatar avatar-lg" aria-hidden="true">${esc(initials(person.name))}</span>
        <div class="pc-who">
          <h2 id="pc-title">${esc(person.name)}${isMe ? ' <span class="you">You</span>' : ""}</h2>
          <a class="pc-email" href="mailto:${esc(person.email)}">${esc(person.email)}</a>
          <div class="muted small">${shared ? `${shared} upcoming day${shared === 1 ? "" : "s"} shared` : "No upcoming days shared yet"}</div>
        </div>
        <button type="button" class="icon-btn pc-close" aria-label="Close">✕</button>
      </div>

      <div class="cal-nav">
        <button type="button" class="strip-arrow cal-prev" aria-label="Previous month"${state.month <= firstMonth ? " disabled" : ""}>‹</button>
        <span class="cal-month">${esc(monthName)}</span>
        <button type="button" class="strip-arrow cal-next" aria-label="Next month"${state.month >= lastMonth ? " disabled" : ""}>›</button>
      </div>
      <div class="cal-grid" role="grid">
        ${weekdays.map((w) => `<span class="cal-wd">${esc(w)}</span>`).join("")}
        ${cells}
      </div>
      <div class="cal-legend" aria-hidden="true">
        ${["onsite", "remote", "hybrid", "off"]
          .map((k) => `<span><i class="lg lg-${k}"></i>${KINDS[k].short || KINDS[k].label}</span>`)
          .join("")}
      </div>

      <div class="pc-day">${dayDetail(state.selected)}</div>

      ${
        ranges.length
          ? `<div class="pc-off">
               <h3>Upcoming time off</h3>
               <ul>${ranges
                 .map(
                   (r) => `<li><span class="dot dot-off" aria-hidden="true"></span>
                     <span>${esc(dayLabel(r.from, { long: true }))}${r.to !== r.from ? ` – ${esc(dayLabel(r.to, { long: true }))}` : ""}</span>
                     <span class="muted">${r.days} day${r.days === 1 ? "" : "s"}${r.note ? ` · ${esc(r.note)}` : ""}</span></li>`
                 )
                 .join("")}</ul>
             </div>`
          : ""
      }`;

    $(".pc-close", sheet).addEventListener("click", close);
    $(".cal-prev", sheet).addEventListener("click", () => shiftMonth(-1));
    $(".cal-next", sheet).addEventListener("click", () => shiftMonth(1));
    $$(".cal-cell[data-date]", sheet).forEach((c) =>
      c.addEventListener("click", () => {
        state.selected = c.dataset.date;
        keepFocus(sheet, render);
      })
    );
    $(".pc-edit", sheet)?.addEventListener("click", () => {
      close();
      onEdit?.(state.selected);
    });
  }

  function dayDetail(date) {
    const entry = byDate.get(date);
    const title = `<div class="pc-day-title"><b>${esc(dayLabel(date, { long: true }))}</b>${
      entry ? badgeHtml(entry.off ? "off" : dayKind(entry)) : ""
    }</div>`;
    const edit =
      isMe && date >= today ? `<button type="button" class="text-btn pc-edit">✏️ ${entry ? "Edit" : "Add"} this day</button>` : "";
    if (!entry) return `${title}<p class="muted small">Nothing shared for this day.</p>${edit}`;
    if (entry.off) return `${title}<p class="small">Not working${entry.note ? ` · ${esc(entry.note)}` : ""}</p>${edit}`;
    return `${title}${blocksListHtml(entry)}
      <p class="small muted">Working ${formatDuration(dayTotals(entry).work)}</p>${edit}`;
  }

  function shiftMonth(delta) {
    const [y, m] = state.month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    state.month = toDateKey(d).slice(0, 7);
    keepFocus(sheet, render);
  }

  render();
  $(".pc-close", sheet).focus();
}
