/**
 * "Set my schedule" screen.
 *
 * One entry per person per day. A day is either:
 *   - Working: one or more time blocks, each On-site, Remote or Away
 *     (Away = not available, e.g. an appointment in the middle of the day), or
 *   - Not working: a day off, with an optional note ("Vacation").
 *
 * Picking a day that already has an entry loads it for editing.
 * Below the form: my upcoming days, each with Edit, Notify team and Delete.
 */

import { esc, $, $$, toast, confirmDialog, keepFocus } from "../dom.js";
import {
  KINDS,
  badgeHtml,
  badgeKind,
  blocksListHtml,
  dayTotals,
  formatDuration,
  timelineHtml,
  totalsHtml,
} from "../day.js";
import { dayStripHtml, wireDayStrip } from "./day-strip.js";
import { openNotifySheet } from "./notify-sheet.js";
import { dayLabel, fromMinutes, toMinutes, todayKey } from "../time.js";
import { createMonthCalendar, fillDates, openCalendarSheet } from "./month-calendar.js";
import { timeFieldHtml, wireTimeField } from "./time-field.js";
import { BLOCKS_MAX, NOTE_MAX } from "../store/store.js";

const RANGE_MAX = 92; // days in one "Several days" save

const SLIDER_STEP = 15; // minutes
const SLIDER_MAX = 24 * 60 - SLIDER_STEP; // 23:45 (typed times may go to 23:59)
const DAY_END = 24 * 60 - 1; // 23:59, the latest possible end time
const DEFAULT_BLOCK = { start: "08:00", end: "17:00" };
const LAST_KIND_KEY = "whereabouts.lastKind";

/** One-tap note suggestions. Free text is always possible. */
const SUGGESTIONS = {
  remote: ["On the train", "Business trip", "Field visit", "Home office"],
  away: ["Break", "Lunch", "Appointment", "Sick leave", "Errand", "School run"],
  off: ["Vacation", "Sick leave", "Day off", "Public holiday", "Out of office"],
};
const PLACEHOLDERS = {
  remote: "Why remote? (optional)",
  away: "What's on? (optional)",
  off: "Reason (optional)",
};


export function createScheduleView({ store, user }) {
  let root;
  let mine = [];
  let form = blankForm(todayKey());
  /** null = one day; otherwise { mode: "range"|"pick", dates, skipWeekends } for "Several days". */
  let range = null;
  let saving = false; // true while a save is running (no re-draws in between)

  /* ---------- state helpers ---------- */

  function lastKind() {
    try {
      return localStorage.getItem(LAST_KIND_KEY) || "onsite";
    } catch {
      return "onsite";
    }
  }

  function blankForm(date, blockTimes = DEFAULT_BLOCK) {
    return { id: null, date, off: false, note: "", blocks: [{ ...blockTimes, kind: lastKind(), note: "" }] };
  }

  /** Deep copy so editing the form never changes stored data by accident. */
  const clone = (entry) => JSON.parse(JSON.stringify(entry));

  /** Load the form for a day: my existing entry, or a blank one with the hours I just used. */
  function selectDay(date) {
    const existing = mine.find((e) => e.date === date);
    if (existing) {
      form = clone(existing);
      if (form.off) form.blocks = [];
    } else {
      const first = form.blocks[0];
      form = blankForm(date, first ? { start: first.start, end: first.end } : DEFAULT_BLOCK);
    }
  }

  async function refresh() {
    mine = await store.listMine(user.email, todayKey());
  }

  /* ---------- rendering ---------- */

  /** Re-draw, keeping keyboard focus on the same button. */
  function render() {
    return root ? keepFocus(root, draw) : Promise.resolve();
  }

  async function draw() {
    if (!root) return;
    await refresh();
    // Left open past midnight: don't keep editing yesterday (it would vanish after saving).
    if (!range && form.date < todayKey()) selectDay(todayKey());
    const editing = Boolean(form.id);
    const marked = new Set(mine.map((e) => e.date));

    root.innerHTML = `
      <form class="card schedule-form" novalidate>
        <div class="field">
          <div class="label-row">
            <span class="label">${range ? "Days" : "Day"}</span>
            ${
              editing
                ? "" // editing a saved day: no "Several days" switch, just change this day
                : `<div class="mini-switch" role="radiogroup" aria-label="One day or several days">
                     <button type="button" class="${range ? "" : "selected"}" role="radio" aria-checked="${!range}" data-mode="one">One day</button>
                     <button type="button" class="${range ? "selected" : ""}" role="radio" aria-checked="${Boolean(range)}" data-mode="many">Several days</button>
                   </div>`
            }
          </div>
          ${
            range
              ? rangeSection()
              : `${dayStripHtml(form.date, { marked })}
                 <p class="selected-day">${esc(dayLabel(form.date, { long: true }))}${
                   editing ? ' <span class="pill">Editing saved day</span>' : ""
                 }</p>`
          }
        </div>

        <div class="day-type" role="radiogroup" aria-label="Working or not">
          <button type="button" class="type-btn${form.off ? "" : " selected"}" role="radio"
            aria-checked="${!form.off}" data-off="false">💼 Working</button>
          <button type="button" class="type-btn type-off${form.off ? " selected" : ""}" role="radio"
            aria-checked="${form.off}" data-off="true">🌴 Not working</button>
        </div>

        ${form.off ? offSection() : workSection()}

        <p class="form-error" role="alert"></p>

        <div class="form-actions">
          ${editing ? '<button type="button" class="btn btn-ghost delete-current">Delete</button>' : ""}
          <button type="submit" class="btn btn-primary btn-grow">${submitLabel(editing)}</button>
        </div>
      </form>

      ${
        editing
          ? `<button type="button" class="btn btn-notify btn-block notify-current">
               📣 Notify team about my availability
               <span class="btn-sub">Add a message or a picture</span>
             </button>`
          : ""
      }

      <div class="section-head"><h2>My upcoming days</h2></div>
      <div class="my-list"></div>
    `;

    wireForm();
    renderList();
  }

  /** "My upcoming days" list only (also refreshed on its own while the form is in use). */
  function renderList() {
    const host = $(".my-list", root);
    if (!host) return;
    host.innerHTML = mine.length
      ? `<ul class="my-entries">${mine.map(entryRow).join("")}</ul>`
      : '<p class="muted empty-small">You haven\'t shared any days yet.</p>';
    wireList();
  }

  function submitLabel(editing) {
    if (range) {
      const n = rangeDates().length;
      return n ? `Save ${n} day${n === 1 ? "" : "s"}` : "Save";
    }
    return editing ? "Update" : "Done";
  }

  /* ---------- several days (range) ---------- */

  /** The chosen dates (sorted), at most RANGE_MAX. */
  function rangeDates() {
    return range ? range.dates.slice(0, RANGE_MAX) : [];
  }

  /** "10 days: Monday, Dec 7 – Friday, Dec 18" (+ warning if some are already planned). */
  function rangeSummary() {
    const dates = rangeDates();
    if (dates.length === 0) return `<span class="muted">No days selected yet.</span>`;
    const replacing = dates.filter((d) => mine.some((e) => e.date === d)).length;
    const first = esc(dayLabel(dates[0], { long: true }));
    const last = esc(dayLabel(dates[dates.length - 1], { long: true }));
    // Picked days are listed ("Mon, Dec 7, Thu, Dec 10"); a range is shown as "first – last".
    const which =
      dates.length === 1
        ? first
        : range.mode === "pick" && dates.length <= 5
        ? dates.map((d) => esc(dayLabel(d))).join(", ")
        : range.mode === "pick"
        ? `${dates.length} separate days between ${first} and ${last}`
        : `${first} – ${last}`;
    return (
      `<b>${dates.length} day${dates.length === 1 ? "" : "s"}</b>: ` +
      which +
      (replacing ? `<br><span class="warn">⚠ ${replacing} already planned, will be replaced.</span>` : "")
    );
  }

  function rangeHint() {
    return range.mode === "pick"
      ? "Tap each day you want. Tap again to remove it."
      : "Tap the first day, then the last day.";
  }

  function rangeSection() {
    return `
      <div class="seg3" role="radiogroup" aria-label="How to select days">
        <button type="button" class="${range.mode === "range" ? "selected" : ""}" data-rmode="range">From – to</button>
        <button type="button" class="${range.mode === "pick" ? "selected" : ""}" data-rmode="pick">Pick days</button>
      </div>
      <p class="cal-hint muted small">${rangeHint()}</p>
      <div class="inline-cal"></div>
      ${
        range.mode === "range"
          ? `<label class="check"><input type="checkbox" class="skip-weekends"${range.skipWeekends ? " checked" : ""} /> Skip weekends</label>`
          : ""
      }
      <p class="range-summary">${rangeSummary()}</p>`;
  }

  /** Inline calendar for "Several days". Updates the summary without re-rendering the calendar. */
  function wireRange() {
    const cal = createMonthCalendar($(".inline-cal", root), {
      mode: range.mode,
      selected: range.dates,
      skipWeekends: range.skipWeekends,
      marked: new Set(mine.map((e) => e.date)),
      onChange: (dates) => {
        range.dates = dates;
        $(".range-summary", root).innerHTML = rangeSummary();
        $('.schedule-form button[type="submit"]', root).textContent = submitLabel(false);
        $(".cal-hint", root).textContent = cal.waitingForEnd ? "Now tap the last day." : rangeHint();
      },
    });
    // Right from the start: with one day chosen, the next tap is the last day.
    $(".cal-hint", root).textContent = cal.waitingForEnd ? "Now tap the last day." : rangeHint();
    $$("[data-rmode]", root).forEach((b) =>
      b.addEventListener("click", () => {
        if (range.mode === b.dataset.rmode) return;
        range.mode = b.dataset.rmode;
        // Picked days -> From–to: fill the whole span, so what you see is what gets saved.
        if (range.mode === "range" && range.dates.length > 1) {
          range.dates = fillDates(range.dates[0], range.dates[range.dates.length - 1], range.skipWeekends);
        }
        render();
      })
    );
    $(".skip-weekends", root)?.addEventListener("change", (ev) => {
      range.skipWeekends = ev.target.checked;
      cal.setSkipWeekends(ev.target.checked);
    });
  }

  function offSection() {
    return `
      <div class="field">
        ${noteField("off", form.note, "day-note")}
      </div>`;
  }

  function workSection() {
    const lastEnd = form.blocks.length ? toMinutes(form.blocks[form.blocks.length - 1].end) : 0;
    const canAdd = form.blocks.length < BLOCKS_MAX && lastEnd <= DAY_END - SLIDER_STEP;
    return `
      <div class="field">
        <div class="label-row">
          <span class="label">Hours</span>
          <span class="muted small">${form.blocks.length > 1 ? `${form.blocks.length} time blocks` : ""}</span>
        </div>
        <div class="form-summary">
          <div class="form-timeline">${timelineHtml({ ...form })}</div>
          <div class="form-totals">${totalsHtml(form)}</div>
        </div>
        <div class="blocks">${form.blocks.map(blockCard).join("")}</div>
        ${
          canAdd
            ? `<button type="button" class="btn btn-dashed btn-block add-block">+ Add time block
                 <span class="btn-sub">e.g. Away for a break or an appointment</span></button>`
            : ""
        }
      </div>`;
  }

  /** Length of one block, e.g. "4 h 30 min". */
  const blockDuration = (b) => formatDuration(Math.max(0, toMinutes(b.end) - toMinutes(b.start)));

  function blockCard(block, i) {
    const multi = form.blocks.length > 1;
    const showNote = block.kind === "remote" || block.kind === "away";
    return `
      <div class="block-card block-${block.kind}" data-i="${i}">
        <div class="block-head">
          <span class="small muted">${multi ? `Block ${i + 1} · ` : ""}<b class="block-len">${blockDuration(block)}</b></span>
          ${
            multi
              ? `<button type="button" class="icon-btn block-remove" aria-label="Remove block ${i + 1}" title="Remove">✕</button>`
              : ""
          }
        </div>
        <div class="kind-picker" role="radiogroup" aria-label="Where, block ${i + 1}">
          ${["onsite", "remote", "away"]
            .map((k) => {
              const on = block.kind === k;
              return `<button type="button" class="kind-btn kind-${k}${on ? " selected" : ""}" role="radio"
                aria-checked="${on}" data-kind="${k}"><span aria-hidden="true">${KINDS[k].icon}</span>${KINDS[k].label}</button>`;
            })
            .join("")}
        </div>
        <div class="time-inputs">
          <div class="time-box"><span>From</span>${timeFieldHtml("start", block.start, `Block ${i + 1} start`)}</div>
          <span class="time-sep" aria-hidden="true">–</span>
          <div class="time-box"><span>To</span>${timeFieldHtml("end", block.end, `Block ${i + 1} end`)}</div>
        </div>
        <div class="range">
          <div class="range-track"><div class="range-fill"></div></div>
          <input type="range" class="range-start" min="0" max="${SLIDER_MAX}" step="${SLIDER_STEP}" aria-label="Block ${i + 1} start slider" />
          <input type="range" class="range-end" min="0" max="${SLIDER_MAX}" step="${SLIDER_STEP}" aria-label="Block ${i + 1} end slider" />
        </div>
        ${showNote ? noteField(block.kind, block.note, `note-${i}`, { folded: true }) : ""}
      </div>`;
  }

  /**
   * Optional note with one-tap suggestions. In time blocks it starts folded
   * behind "Add a note" (unless it has text), to keep the form short.
   */
  function noteField(kind, value, id, { folded = false } = {}) {
    if (folded && !value) {
      return `
        <button type="button" class="text-btn add-note" data-kind="${kind}" data-id="${id}">💬 Add a note</button>
        <template class="note-template">${noteField(kind, value, id)}</template>`;
    }
    return `
      <div class="note-field">
        <label class="note-label" for="${id}">Note <span class="muted small">(optional, everyone can see it)</span></label>
        <div class="note-chips">
          ${SUGGESTIONS[kind].map((s) => `<button type="button" class="note-chip" data-note="${esc(s)}">${esc(s)}</button>`).join("")}
        </div>
        <input type="text" id="${id}" class="note-input" maxlength="${NOTE_MAX}"
          placeholder="${esc(PLACEHOLDERS[kind])}" value="${esc(value || "")}" />
      </div>`;
  }

  function entryRow(entry) {
    return `
      <li class="my-entry" data-id="${esc(entry.id)}">
        <div class="my-entry-top">
          <div class="my-entry-main">
            <div class="my-entry-day">${esc(dayLabel(entry.date, { long: true }))}</div>
            <div class="muted small">${
              entry.off ? esc(entry.note || "Day off") : `Working ${formatDuration(dayTotals(entry).work)}`
            }</div>
          </div>
          ${badgeHtml(badgeKind(entry))}
        </div>
        ${entry.off ? "" : `${timelineHtml(entry, { compact: true })}${blocksListHtml(entry)}`}
        <div class="my-entry-actions">
          <button type="button" class="text-btn act-edit">✏️ Edit</button>
          <button type="button" class="text-btn act-notify">📣 Notify team</button>
          <button type="button" class="text-btn danger act-delete">🗑️ Delete</button>
        </div>
      </li>`;
  }

  /* ---------- behaviour ---------- */

  function wireForm() {
    const formEl = $(".schedule-form", root);
    const error = $(".form-error", root);
    const fields = []; // all hour/minute fields, checked before saving

    if (range) {
      wireRange();
    } else {
      wireDayStrip(
        formEl,
        (date) => {
          selectDay(date);
          render();
        },
        {
          // 📅 opens our calendar: one day, a from–to range, or separate days.
          onCalendar: () =>
            openCalendarSheet({
              title: "Choose days",
              selected: [form.date],
              marked: new Set(mine.map((e) => e.date)),
              allowSeveral: true,
              onDone: (dates, mode, skipWeekends) => {
                if (dates.length === 1) selectDay(dates[0]);
                else startRange(dates, mode === "pick" ? "pick" : "range", skipWeekends);
                render();
              },
            }),
        }
      );
    }

    // One day <-> Several days
    $$(".mini-switch button", root).forEach((b) =>
      b.addEventListener("click", () => {
        const many = b.dataset.mode === "many";
        if (many === Boolean(range)) return;
        if (many) {
          // Start a range on the current day: the next tap on the calendar picks the last day.
          startRange([form.date], "range");
        } else {
          const first = range.dates[0] || form.date;
          range = null;
          selectDay(first);
        }
        render();
      })
    );

    $$(".type-btn", root).forEach((b) =>
      b.addEventListener("click", () => {
        const off = b.dataset.off === "true";
        if (off === form.off) return;
        form.off = off;
        if (!off && form.blocks.length === 0) form.blocks = blankForm(form.date).blocks;
        render();
      })
    );

    if (form.off) {
      wireNote($(".note-field", root), (v) => (form.note = v));
    } else {
      $$(".block-card", root).forEach((card) => wireBlock(card, Number(card.dataset.i), error, fields));
      $(".add-block", root)?.addEventListener("click", addBlock);
    }

    $(".delete-current", root)?.addEventListener("click", () => removeEntry(form.id));
    $(".notify-current", root)?.addEventListener("click", () => {
      const saved = mine.find((e) => e.id === form.id);
      if (saved) notify(saved);
    });

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      // Apply typed values even if a time box still has focus.
      // (map, not every: check all fields so each wrong one gets its red outline)
      if (!fields.map((f) => f.commit()).every(Boolean)) {
        error.textContent = "Check the times: hours 00–23, minutes 00–59.";
        return;
      }
      const submit = $('button[type="submit"]', formEl);
      submit.disabled = true; // no double saves
      saving = true;
      try {
        if (range) await saveRange();
        else await saveOne();
      } catch (err) {
        error.textContent = err.message;
        submit.disabled = false;
      } finally {
        saving = false;
      }
    });
  }

  function rememberKind(entry) {
    const firstWork = entry.blocks.find((b) => b.kind !== "away");
    if (!firstWork) return;
    try {
      localStorage.setItem(LAST_KIND_KEY, firstWork.kind);
    } catch {
      /* ignore */
    }
  }

  async function saveOne() {
    const saved = await store.save({ ...form, name: user.name, email: user.email });
    rememberKind(saved);
    form = clone(saved);
    await render();
    toast("Saved. Your team can see it now.", { label: "📣 Notify team", onClick: () => notify(saved) });
  }

  /** Switch to "Several days" with these dates; the day settings apply to all of them. */
  function startRange(dates, mode, skipWeekends = true) {
    range = { mode, dates: [...dates].sort(), skipWeekends };
    form = { ...clone(form), id: null };
    if (form.off) form.blocks = [];
  }

  /** Apply the same day settings to every date in the range (replacing what's there). */
  async function saveRange() {
    const dates = rangeDates();
    if (dates.length === 0) throw new Error("Pick at least one day.");
    const saved = [];
    for (const date of dates) {
      const existing = mine.find((e) => e.date === date);
      saved.push(await store.save({ ...form, id: existing?.id ?? null, date, name: user.name, email: user.email }));
    }
    rememberKind(saved[0]);
    // Back to one-day mode, showing the first saved day.
    range = null;
    form = clone(saved[0]);
    await render();
    const summary = { ...saved[0], dates }; // Notify team mentions all the days
    const one = dates.length === 1;
    toast(`Saved ${dates.length} day${one ? "" : "s"}. Your team can see ${one ? "it" : "them"} now.`, {
      label: "📣 Notify team",
      onClick: () => notify(summary),
    });
  }

  /** Wire one time block: kind buttons, typed times, slider, note, remove. */
  function wireBlock(card, i, error, fields) {
    const block = form.blocks[i];
    const rStart = $(".range-start", card);
    const rEnd = $(".range-end", card);
    const fill = $(".range-fill", card);

    /** Sync slider + coloured fill + the day preview from the block's times. */
    function sync() {
      const s = toMinutes(block.start);
      const e = toMinutes(block.end);
      rStart.value = Math.min(s, SLIDER_MAX);
      rEnd.value = Math.min(e, SLIDER_MAX);
      fill.style.left = `${(s / (24 * 60)) * 100}%`;
      fill.style.right = `${100 - (e / (24 * 60)) * 100}%`;
      // Live durations: this block, and the day totals at the top.
      $(".block-len", card).textContent = blockDuration(block);
      $(".form-timeline", root).innerHTML = timelineHtml({ ...form });
      $(".form-totals", root).innerHTML = totalsHtml(form);
    }

    // Hour/minute fields: typing updates the slider, totals and timeline live.
    const startField = wireTimeField($('.time-field[data-name="start"]', card), (v) => {
      block.start = v;
      error.textContent = "";
      sync();
    });
    const endField = wireTimeField($('.time-field[data-name="end"]', card), (v) => {
      block.end = v;
      error.textContent = "";
      sync();
    });
    fields.push(startField, endField);

    rStart.addEventListener("input", () => {
      const v = Math.max(0, Math.min(Number(rStart.value), toMinutes(block.end) - SLIDER_STEP));
      rStart.value = v;
      block.start = fromMinutes(v);
      startField.set(block.start);
      sync();
    });
    rEnd.addEventListener("input", () => {
      // End always at least 15 min after the start (up to 23:59, even past the slider's 23:45).
      const v = Math.min(DAY_END, Math.max(Number(rEnd.value), toMinutes(block.start) + SLIDER_STEP));
      rEnd.value = Math.min(v, SLIDER_MAX);
      block.end = fromMinutes(v);
      endField.set(block.end);
      sync();
    });

    $$(".kind-btn", card).forEach((b) =>
      b.addEventListener("click", () => {
        block.kind = b.dataset.kind;
        if (block.kind === "onsite") block.note = "";
        render();
      })
    );

    const note = $(".note-field", card);
    if (note) wireNote(note, (v) => (block.note = v));
    // Folded note: swap the link for the real field.
    $(".add-note", card)?.addEventListener("click", (ev) => {
      const tpl = $(".note-template", card);
      const field = tpl.content.firstElementChild.cloneNode(true);
      ev.currentTarget.replaceWith(field);
      tpl.remove();
      wireNote(field, (v) => (block.note = v));
      $(".note-input", field).focus();
    });

    $(".block-remove", card)?.addEventListener("click", () => {
      form.blocks.splice(i, 1);
      render();
    });

    sync();
  }

  function wireNote(container, set) {
    const input = $(".note-input", container);
    input.addEventListener("input", () => set(input.value));
    $$(".note-chip", container).forEach((chip) =>
      chip.addEventListener("click", () => {
        input.value = chip.dataset.note;
        set(input.value);
        input.focus();
      })
    );
  }

  /**
   * "+ Add time block": a new block right after the last one.
   * Pick On-site, Remote or Away (break, appointment, ...) on the new block.
   */
  function addBlock() {
    const last = form.blocks[form.blocks.length - 1];
    // Start exactly where the last block ends, so blocks never overlap.
    const start = last ? toMinutes(last.end) : 8 * 60;
    if (start > DAY_END - SLIDER_STEP) return; // no room left today (button is hidden then)
    const kind = last && last.kind !== "away" ? last.kind : lastKind();
    form.blocks.push({ start: fromMinutes(start), end: fromMinutes(Math.min(start + 180, DAY_END)), kind, note: "" });
    render().then(() => {
      const cards = $$(".block-card", root);
      cards[cards.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function wireList() {
    $$(".my-entry", root).forEach((row) => {
      const entry = mine.find((e) => e.id === row.dataset.id);
      $(".act-edit", row).addEventListener("click", async () => {
        range = null;
        form = clone(entry);
        if (form.off) form.blocks = [];
        await render();
        // Bring the form into view and flash it, so it's clear where to edit.
        const formEl = $(".schedule-form", root);
        formEl.scrollIntoView({ behavior: "smooth", block: "start" });
        formEl.classList.add("flash");
        setTimeout(() => formEl.classList.remove("flash"), 1200);
      });
      $(".act-notify", row).addEventListener("click", () => notify(entry));
      $(".act-delete", row).addEventListener("click", () => removeEntry(entry.id));
    });
  }

  /** Delete after an in-app confirm, with Undo in the toast just in case. */
  async function removeEntry(id) {
    const entry = mine.find((e) => e.id === id);
    if (!entry) return;
    const ok = await confirmDialog({
      title: `Delete ${dayLabel(entry.date, { long: true })}?`,
      body: `<p class="muted">Your colleagues won't see this day any more.</p>`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await store.remove(id, user.email);
    } catch (err) {
      toast(err.message);
      return;
    }
    if (form.id === id) form = blankForm(entry.date);
    await render();
    toast("Day deleted.", {
      label: "Undo",
      onClick: async () => {
        await store.save({ ...entry, id: null });
        // Show the restored day in the form again (not a blank one that would overwrite it).
        if (!range && form.date === entry.date) {
          await refresh();
          selectDay(entry.date);
          await render();
        }
        toast("Restored.");
      },
    });
  }

  /** Open the Notify panel for a day; the panel also lets you switch to any other upcoming day. */
  async function notify(entry) {
    try {
      const [emails] = await Promise.all([store.listUsers(), refresh()]);
      openNotifySheet({ entry, emails: emails.filter((e) => e !== user.email), store });
    } catch (err) {
      toast(err.message);
    }
  }

  // Data changed (e.g. a colleague saved, or another tab).
  // While you're typing in the form, or while we're saving, only the list below refreshes,
  // so nothing you're typing is lost.
  // Left open past midnight: move "Today" along (the form's day is reset in draw()).
  let lastToday = todayKey();
  const midnightTimer = setInterval(() => {
    if (todayKey() === lastToday) return;
    lastToday = todayKey();
    const formEl = root && $(".schedule-form", root);
    if (root && !saving && !(formEl && formEl.contains(document.activeElement))) render();
  }, 60_000);

  const unsubscribe = store.onChange(async () => {
    if (!root) return;
    const formEl = $(".schedule-form", root);
    if (saving) return; // the save re-draws everything when it's done
    if (formEl && formEl.contains(document.activeElement)) {
      await refresh();
      renderList();
      return;
    }
    render();
  });

  return {
    /** Stop listening (used on sign-out). */
    dispose() {
      unsubscribe();
      clearInterval(midnightTimer);
      root = null;
    },
    mount(el) {
      root = el;
      render();
    },
    unmount() {
      root = null;
    },
    /** Open the form on a given day (used by "Add my hours" on the team screen). */
    async showDate(date) {
      await refresh();
      range = null; // always open the single day (with its saved times), never "Several days"
      selectDay(date);
    },
    /** Open the Notify sheet for my entry on a day (used by the team screen). */
    async notifyFor(date) {
      await refresh();
      const entry = mine.find((e) => e.date === date);
      if (entry) notify(entry);
    },
  };
}
