/**
 * A person's day and what it means right now.
 *
 * Entry shape (one per person per day):
 *   {
 *     id, name, email, date: "YYYY-MM-DD",
 *     off:    boolean,           // true = "Not working" this day
 *     note:   string,            // optional, used when off (e.g. "Vacation")
 *     blocks: [                  // working days: 1+ time blocks, sorted, no overlaps
 *       { start: "HH:MM", end: "HH:MM", kind: "onsite"|"remote"|"away", note: string }
 *     ]
 *   }
 *
 * "away" = not available for part of the day (appointment, errand, ...).
 */

import { esc } from "./dom.js";
import { nowMinutes, toMinutes, todayKey } from "./time.js";

/** Everything the UI needs to know about each kind of block, in one place. */
export const KINDS = {
  onsite: { label: "On-site", icon: "🏢" },
  remote: { label: "Remote", icon: "🏠" },
  away: { label: "Away", icon: "⏸️" },
  off: { label: "Not working", short: "Off", icon: "🌴" },
  hybrid: { label: "Hybrid", icon: "🔀" },
};

/** Sort order for a day's list: by first start time, then name; days off last. */
export function compareEntries(a, b) {
  const sa = a.off ? "99" : a.blocks[0]?.start ?? "99";
  const sb = b.off ? "99" : b.blocks[0]?.start ?? "99";
  return sa.localeCompare(sb) || a.name.localeCompare(b.name);
}

/** Work kinds in this entry (onsite / remote), ignoring "away". */
export function workKinds(entry) {
  if (entry.off) return new Set();
  return new Set(entry.blocks.filter((b) => b.kind !== "away").map((b) => b.kind));
}

/** First start and last end, e.g. { start: "08:00", end: "17:00" }. */
export function dayRange(entry) {
  if (entry.off || entry.blocks.length === 0) return null;
  return { start: entry.blocks[0].start, end: entry.blocks[entry.blocks.length - 1].end };
}

/** Does this entry show up under a filter ("all" | "onsite" | "remote" | "off")? */
export function matchesFilter(entry, filter) {
  if (filter === "all") return true;
  if (filter === "off") return entry.off;
  return workKinds(entry).has(filter);
}

/**
 * Status compared to now. Only today has a live status.
 * @returns {{key: string, label: string, kind?: string} | null}
 */
export function liveStatus(entry) {
  if (entry.off) return { key: "off", label: "Not working" };
  if (entry.date !== todayKey() || entry.blocks.length === 0) return null;

  const now = nowMinutes();
  const blocks = entry.blocks;
  if (now < toMinutes(blocks[0].start)) return { key: "later", label: `Starts ${blocks[0].start}` };
  if (now >= toMinutes(blocks[blocks.length - 1].end)) return { key: "finished", label: "Finished" };

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (now >= toMinutes(b.start) && now < toMinutes(b.end)) {
      if (b.kind === "away") return { key: "away", label: `Away until ${b.end}` };
      return { key: "working", label: "Working now", kind: b.kind };
    }
    const next = blocks[i + 1];
    if (next && now >= toMinutes(b.end) && now < toMinutes(next.start)) {
      return { key: "away", label: `Back at ${next.start}` };
    }
  }
  return null;
}

/**
 * Which badge to show for a person.
 * Today it follows the clock: the block they're in right now
 * (On-site green, Remote purple, Away amber). Otherwise their kind(s) for the day.
 */
export function badgeKind(entry) {
  if (entry.off) return "off";
  const status = liveStatus(entry);
  if (status?.kind) return status.kind;
  if (status?.key === "away") return "away";
  const kinds = workKinds(entry);
  if (kinds.size === 1) return [...kinds][0];
  if (kinds.size > 1) return "hybrid";
  return "away";
}

export function badgeHtml(kind) {
  const k = KINDS[kind];
  return `<span class="badge badge-${kind}"><span aria-hidden="true">${k.icon}</span>${k.short || k.label}</span>`;
}

/**
 * Coloured bar showing the day's blocks, with a "now" line for today.
 * The visible window is 07:00–19:00, widened if the day starts earlier or ends later.
 */
export function timelineHtml(entry, { compact = false } = {}) {
  const range = dayRange(entry);
  if (!range) return "";
  const from = Math.min(7 * 60, Math.floor(toMinutes(range.start) / 60) * 60);
  const to = Math.max(19 * 60, Math.ceil(toMinutes(range.end) / 60) * 60);
  const pct = (m) => ((m - from) / (to - from)) * 100;

  const segments = entry.blocks
    .map((b) => {
      const left = pct(toMinutes(b.start));
      const width = pct(toMinutes(b.end)) - left;
      const title = `${b.start}–${b.end} ${KINDS[b.kind].label}${b.note ? `: ${b.note}` : ""}`;
      return `<span class="tl-seg tl-${b.kind}" style="left:${left}%;width:${width}%" title="${esc(title)}"></span>`;
    })
    .join("");

  let now = "";
  if (entry.date === todayKey()) {
    const m = nowMinutes();
    if (m >= from && m <= to) now = `<span class="now-line" style="left:${pct(m)}%" title="Now"></span>`;
  }
  const scale = compact
    ? ""
    : `<div class="timeline-scale" aria-hidden="true"><span>${String(from / 60).padStart(2, "0")}</span><span>${String(
        to / 60
      ).padStart(2, "0")}</span></div>`;
  return `<div class="timeline${compact ? " compact" : ""}" aria-hidden="true">${segments}${now}</div>${scale}`;
}

/** 450 -> "7 h 30 min", 60 -> "1 h", 45 -> "45 min" */
export function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `${h} h ${m} min`;
  return h ? `${h} h` : `${m} min`;
}

/**
 * Minutes per kind for a day, so nobody has to add up hours themselves.
 * @returns {{work: number, onsite: number, remote: number, away: number}}
 */
export function dayTotals(entry) {
  const t = { work: 0, onsite: 0, remote: 0, away: 0 };
  if (entry.off) return t;
  for (const b of entry.blocks) {
    const mins = Math.max(0, toMinutes(b.end) - toMinutes(b.start));
    t[b.kind] += mins;
    if (b.kind !== "away") t.work += mins;
  }
  return t;
}

/** "Working 7 h 30 min" + "On-site 4 h · Remote 3 h 30 min · Away 1 h" */
export function totalsHtml(entry) {
  const t = dayTotals(entry);
  const parts = [
    ["onsite", "On-site"],
    ["remote", "Remote"],
    ["away", "Away"],
  ]
    .filter(([k]) => t[k] > 0)
    .map(([k, label]) => `<span class="total-part"><span class="dot dot-${k}" aria-hidden="true"></span>${label} ${formatDuration(t[k])}</span>`);
  return `
    <div class="totals">
      <div class="totals-main">Working <b>${formatDuration(t.work)}</b></div>
      ${parts.length > 1 ? `<div class="totals-parts">${parts.join("")}</div>` : ""}
    </div>`;
}

/** "08:00–12:00 On-site · 12:00–14:00 Away (Appointment) · ..." as HTML list items. */
export function blocksListHtml(entry) {
  return `<ul class="block-list">${entry.blocks
    .map(
      (b) => `<li><span class="dot dot-${b.kind}" aria-hidden="true"></span>
        <span class="hours">${esc(b.start)}–${esc(b.end)}</span>
        <span>${KINDS[b.kind].label}${b.note ? ` · ${esc(b.note)}` : ""}</span>
        <span class="muted block-dur">${formatDuration(toMinutes(b.end) - toMinutes(b.start))}</span></li>`
    )
    .join("")}</ul>`;
}
