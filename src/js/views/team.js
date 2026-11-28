/**
 * "See the team" screen.
 * Shows everyone's day (Today by default), with a day picker and an
 * All / On-site / Remote / Off filter. Each person shows their hours,
 * a badge, a live status for today, and a timeline when the day has several blocks.
 */

import { esc, $, $$, keepFocus } from "../dom.js";
import { initials } from "../identity.js";
import { dayLabel, todayKey } from "../time.js";
import { badgeHtml, badgeKind, blocksListHtml, dayRange, liveStatus, matchesFilter, timelineHtml } from "../day.js";
import { dayStripHtml, wireDayStrip } from "./day-strip.js";
import { openPersonCalendar } from "./person-calendar.js";

const FILTERS = [
  ["all", "All"],
  ["onsite", "On-site"],
  ["remote", "Remote"],
  ["off", "Off"],
];

export function createTeamView({ store, user, onAddHours, onNotify }) {
  const state = { date: todayKey(), filter: "all" };
  const expanded = new Set(); // emails of cards opened for details (kept across refreshes)
  let root;
  let renderedDate = null;

  /** Re-draw, keeping keyboard focus on the same button. */
  function render() {
    return root ? keepFocus(root, draw) : undefined;
  }

  async function draw() {
    if (!root) return;
    // Keep the day strip where the user scrolled it when refreshing the same day.
    const oldStrip = $(".day-strip", root);
    const keepScroll = renderedDate === state.date && oldStrip ? oldStrip.scrollLeft : null;
    if (renderedDate !== state.date) expanded.clear();
    renderedDate = state.date;

    let all;
    try {
      all = await store.listByDate(state.date);
    } catch (err) {
      // e.g. no connection or session expired: say so instead of leaving a frozen list.
      root.innerHTML = `
        <div class="empty">
          <div class="empty-icon" aria-hidden="true">⚠️</div>
          <p>${esc(err.message || "Couldn't load the team.")}</p>
          <button type="button" class="btn btn-secondary retry">Try again</button>
        </div>`;
      $(".retry", root).addEventListener("click", () => render());
      renderedDate = null;
      return;
    }
    const count =(f) => all.filter((e) => matchesFilter(e, f)).length;
    const mine = all.find((e) => e.email === user.email);
    // You're always first, so you never have to look for yourself.
    const shown = all
      .filter((e) => matchesFilter(e, state.filter))
      .sort((a, b) => (b.email === user.email) - (a.email === user.email));

    const summary = [
      [count("onsite"), "on-site"],
      [count("remote"), "remote"],
      [count("off"), "off"],
    ]
      .filter(([n]) => n > 0)
      .map(([n, label]) => `${n} ${label}`)
      .join(" · ");

    root.innerHTML = `
      ${dayStripHtml(state.date)}

      <div class="section-head">
        <h2>${esc(dayLabel(state.date, { long: true }))}</h2>
        <p class="muted">${all.length === 0 ? "No one yet" : summary}</p>
      </div>

      ${
        mine
          ? ""
          : `<div class="nudge">
               <span>You haven't added ${esc(state.date === todayKey() ? "today" : "this day")} yet.</span>
               <button type="button" class="btn btn-primary add-mine">+ Add my hours</button>
             </div>`
      }

      <div class="segmented" role="radiogroup" aria-label="Filter">
        ${FILTERS.map(([value, label]) => filterButton(value, label, count(value))).join("")}
      </div>

      ${shown.length ? `<ul class="people">${shown.map(personRow).join("")}</ul>` : emptyState(all.length > 0)}

      ${
        mine
          ? `<button type="button" class="btn btn-notify btn-block notify-mine">📣 Notify team about my availability
               <span class="btn-sub">Add a message or a picture</span></button>`
          : ""
      }
    `;

    wireDayStrip(root, (date) => {
      state.date = date;
      render();
    });
    if (keepScroll !== null) {
      const strip = $(".day-strip", root);
      strip.scrollLeft = keepScroll;
      strip.dispatchEvent(new Event("scroll")); // refresh arrows / month label
    }
    $$(".segment", root).forEach((b) =>
      b.addEventListener("click", () => {
        state.filter = b.dataset.filter;
        render();
      })
    );
    $$(".person.expandable", root).forEach((li) =>
      ["click", "keydown"].forEach((type) =>
        li.addEventListener(type, (ev) => {
          // Keys pressed on a button inside the card (avatar, ✏️) belong to that button.
          if (type === "keydown" && (ev.target !== li || (ev.key !== "Enter" && ev.key !== " "))) return;
          ev.preventDefault();
          const open = li.classList.toggle("expanded");
          li.setAttribute("aria-expanded", String(open));
          open ? expanded.add(li.dataset.email) : expanded.delete(li.dataset.email);
        })
      )
    );
    $(".add-mine", root)?.addEventListener("click", () => onAddHours(state.date));
    // Round profile picture: open that person's calendar.
    $$(".avatar-open", root).forEach((btn) =>
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation(); // don't expand the card or open my editor
        openPersonCalendar({
          store,
          person: { name: btn.dataset.name, email: btn.dataset.email },
          isMe: btn.dataset.email === user.email,
          onEdit: onAddHours,
        });
      })
    );
    // ✏️ on my own card: open My schedule on this day, ready to edit.
    $(".edit-mine", root)?.addEventListener("click", (ev) => {
      ev.stopPropagation(); // don't also expand/collapse the card
      onAddHours(state.date);
    });
    // Tapping my own (single-block) card, outside the picture, opens the editor.
    $(".person.is-me:not(.expandable)", root)?.addEventListener("click", () => onAddHours(state.date));
    $(".empty-add", root)?.addEventListener("click", () => onAddHours(state.date));
    $(".notify-mine", root)?.addEventListener("click", () => onNotify(state.date));
  }

  function filterButton(value, label, count) {
    const selected = state.filter === value;
    return `<button type="button" class="segment${selected ? " selected" : ""} seg-${value}"
      role="radio" aria-checked="${selected}" data-filter="${value}">${label}<span class="count">${count}</span></button>`;
  }

  function personRow(entry) {
    const isMe = entry.email === user.email;
    const status = liveStatus(entry);
    const range = dayRange(entry);
    const multi = !entry.off && entry.blocks.length > 1;
    // A single block's note (e.g. "On the train") or the day-off reason shows directly.
    const note = entry.off ? entry.note : !multi ? entry.blocks[0]?.note : "";

    const open = multi && expanded.has(entry.email);
    return `
      <li class="person${isMe ? " is-me" : ""}${multi ? " expandable" : ""}${open ? " expanded" : ""}"
        data-email="${esc(entry.email)}"${multi ? ` tabindex="0" aria-expanded="${open}"` : ""}>
        <div class="person-row">
          <button type="button" class="avatar avatar-${badgeKind(entry)} avatar-open"
            data-email="${esc(entry.email)}" data-name="${esc(entry.name)}"
            aria-label="Open ${esc(entry.name)}'s calendar" title="See ${esc(entry.name)}'s calendar">${esc(initials(entry.name))}</button>
          <div class="person-main">
            <div class="person-name">${esc(entry.name)}${isMe ? ' <span class="you">You</span>' : ""}</div>
            <div class="person-meta">
              ${range ? `<span class="hours">${esc(range.start)}–${esc(range.end)}</span>` : ""}
              ${
                status
                  ? `<span class="status status-${status.key}${status.kind ? ` status-${status.kind}` : ""}">${esc(status.label)}</span>`
                  : ""
              }
            </div>
            ${note ? `<div class="person-note">💬 ${esc(note)}</div>` : ""}
          </div>
          ${badgeHtml(badgeKind(entry))}
          ${
            isMe
              ? `<button type="button" class="icon-btn edit-mine" aria-label="Edit my day" title="Edit my day">✏️</button>`
              : ""
          }
        </div>
        ${
          multi
            ? `${timelineHtml(entry, { compact: true })}
               <div class="person-details">${blocksListHtml(entry)}</div>
               <div class="expand-hint small muted">Tap for details</div>`
            : ""
        }
      </li>`;
  }

  function emptyState(filteredOut) {
    return `
      <div class="empty">
        <div class="empty-icon" aria-hidden="true">🗓️</div>
        <p>${filteredOut ? "No one matches this filter." : "Nobody has shared their hours for this day yet."}</p>
      </div>`;
  }

  // Refresh when data changes, and at the start of every minute, so statuses and
  // colours switch right when a block starts or ends (e.g. 12:00 Away -> 14:00 Remote).
  const unsubscribe = store.onChange(render);
  let today = todayKey();
  let timer;
  function tick() {
    // Past midnight: if you were looking at "today", move along to the new today.
    const now = todayKey();
    if (now !== today) {
      if (state.date === today || state.date < now) state.date = now;
      today = now;
    }
    render();
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);

  return {
    /** Stop timers and listeners (used on sign-out). */
    dispose() {
      clearTimeout(timer);
      unsubscribe();
      root = null;
    },
    mount(el) {
      root = el;
      render();
    },
    unmount() {
      root = null;
    },
    showDate(date) {
      state.date = date;
    },
  };
}
