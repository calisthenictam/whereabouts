/**
 * Entry validation shared by every store, so bad data never gets saved.
 * The database has matching rules (see supabase/schema.sql).
 */

/** Max length of any note. Keep in sync with schema.sql. */
export const NOTE_MAX = 140;
/** Max time blocks per day. */
export const BLOCKS_MAX = 8;

const KINDS = ["onsite", "remote", "away"];
const TIME = /^\d{2}:\d{2}$/;

export function validateEntry(entry) {
  if (!entry.email) throw new Error("Missing user.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) throw new Error("Pick a day.");
  if ((entry.note || "").length > NOTE_MAX) throw new Error(`Keep the note under ${NOTE_MAX} characters.`);

  if (entry.off) {
    if (entry.blocks.length) throw new Error("A day off has no time blocks.");
    return;
  }

  const blocks = entry.blocks;
  if (blocks.length === 0) throw new Error("Add at least one time block.");
  if (blocks.length > BLOCKS_MAX) throw new Error(`Use at most ${BLOCKS_MAX} time blocks.`);
  if (blocks.every((b) => b.kind === "away")) throw new Error("Add at least one On-site or Remote block.");

  blocks.forEach((b, i) => {
    if (!TIME.test(b.start) || !TIME.test(b.end)) throw new Error("Enter a start and end time.");
    if (b.start >= b.end) throw new Error(`Block ${i + 1}: end time must be after start time.`);
    if (!KINDS.includes(b.kind)) throw new Error(`Block ${i + 1}: pick On-site, Remote or Away.`);
    if ((b.note || "").length > NOTE_MAX) throw new Error(`Keep notes under ${NOTE_MAX} characters.`);
    const prev = blocks[i - 1];
    if (prev && b.start < prev.end) {
      throw new Error(`Times overlap: ${prev.start}–${prev.end} and ${b.start}–${b.end}.`);
    }
  });
}

/** Sort blocks by start time and trim notes. Call before validateEntry. */
export function normalizeEntry(entry) {
  const off = Boolean(entry.off);
  return {
    ...entry,
    off,
    note: off ? (entry.note || "").trim() : "",
    blocks: off
      ? []
      : [...entry.blocks]
          .map((b) => ({ start: b.start, end: b.end, kind: b.kind, note: (b.note || "").trim() }))
          .sort((a, b) => a.start.localeCompare(b.start)),
  };
}
