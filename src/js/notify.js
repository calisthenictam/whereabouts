/**
 * "Notify team" (version 1): open a pre-filled email draft that the user
 * reviews and sends themselves. Nothing is sent automatically, so the
 * add-in needs no mail-sending permission.
 *
 * The draft contains:
 *   - the standard line, e.g. "Alex is working remote tomorrow, 08:00–17:00."
 *   - an optional personal message
 *   - an optional picture (copied to the clipboard; the user pastes it)
 *
 * Version 2 (only if IT approves) could send it with Microsoft Graph instead.
 */

import { firstName, inOutlook } from "./identity.js";
import { addDays, dayLabel, formatRange, fromDateKey } from "./time.js";
import { esc } from "./dom.js";

/**
 * Several days saved at once (entry.dates):
 *   back-to-back (weekends ignored) -> "from Monday, Dec 7 to Friday, Dec 18"
 *   separate days                  -> "on Mon, Dec 7, Wed, Dec 9 and Fri, Dec 11"
 */
function severalDays(dates) {
  const sorted = [...dates].sort();
  const consecutive = sorted.every((d, i) => {
    if (i === 0) return true;
    for (let x = addDays(sorted[i - 1], 1); x < d; x = addDays(x, 1)) {
      if (![0, 6].includes(fromDateKey(x).getDay())) return false; // a weekday gap
    }
    return true;
  });
  if (consecutive) {
    return `from ${dayLabel(sorted[0], { long: true })} to ${dayLabel(sorted[sorted.length - 1], { long: true })}`;
  }
  const names = sorted.map((d) => dayLabel(d));
  return `on ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const KIND_WORDS ={ onsite: "on-site", remote: "remote", away: "away" };

/**
 * The standard line, for example:
 *   "Alex is working remote tomorrow, 08:00–17:00 (On the train)."
 *   "Alex is working tomorrow: 08:00–12:00 on-site, 12:00–13:00 away (Appointment), 13:00–17:00 remote."
 *   "Alex is not working tomorrow (Vacation)."
 *   "Alex is not working from Monday, Dec 7 to Friday, Dec 18 (Vacation)."
 */
export function notifyText(entry) {
  const label = dayLabel(entry.date, { long: true });
  const when = entry.dates?.length > 1 ? severalDays(entry.dates) : label === "Today" || label === "Tomorrow" ? label.toLowerCase() : `on ${label}`;
  const who = firstName(entry.name);
  const note = (n) => (n ? ` (${n})` : "");

  if (entry.off) return `${who} is not working ${when}${note(entry.note)}.`;

  if (entry.blocks.length === 1) {
    const b = entry.blocks[0];
    return `${who} is working ${KIND_WORDS[b.kind]} ${when}, ${formatRange(b.start, b.end)}${note(b.note)}.`;
  }
  const parts = entry.blocks.map((b) => `${formatRange(b.start, b.end)} ${KIND_WORDS[b.kind]}${note(b.note)}`);
  return `${who} is working ${when}: ${parts.join(", ")}.`;
}

/** Turn plain text with line breaks into safe HTML paragraphs. */
function textToHtml(text) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/**
 * Build subject + HTML body. Exported so the sheet can show a live preview.
 * @param {object} entry
 * @param {{message?: string, image?: {name: string}}} extras
 */
export function buildEmail(entry, { message = "" } = {}) {
  const line = notifyText(entry);
  const subject = `Whereabouts: ${line.replace(/\.$/, "")}`;
  const html =
    `<p><b>${esc(line)}</b></p>` +
    (message.trim() ? textToHtml(message) : "") +
    `<p style="color:#666;font-size:12px">Sent from Whereabouts. Open the add-in in Outlook to see the whole team.</p>`;
  return { subject, html, line };
}

/**
 * Put the picture on the clipboard so the user can paste it into the draft.
 *
 * Why: Outlook's displayNewMessageForm only attaches files from a public URL
 * (no base64), and the body is limited to 32 KB, so an embedded picture won't fit.
 * Later, with Supabase Storage, the picture can be uploaded and attached by URL.
 * @returns {Promise<boolean>} true if copied
 */
async function copyPicture(image) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") return false;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": image.pngBlob })]);
    return true;
  } catch {
    return false; // clipboard blocked by the host or browser
  }
}

/**
 * Open the draft.
 * @param {object} entry     the schedule entry to announce
 * @param {string[]} emails  everyone who uses Whereabouts (minus the sender)
 * @param {{message?: string, image?: {pngBlob: Blob}}} extras
 * @returns {Promise<{via: "outlook"|"mailto", picture: "none"|"copied"|"failed"}>}
 */
export async function openNotifyDraft(entry, emails, extras = {}) {
  const { subject, html, line } = buildEmail(entry, extras);
  const picture = extras.image ? ((await copyPicture(extras.image)) ? "copied" : "failed") : "none";

  if (inOutlook()) {
    // Outlook allows at most 100 addresses per field, so large teams spill into Cc and Bcc.
    Office.context.mailbox.displayNewMessageForm({
      toRecipients: emails.slice(0, 100),
      ccRecipients: emails.slice(100, 200),
      bccRecipients: emails.slice(200, 300),
      subject,
      htmlBody: html,
    });
    return { via: "outlook", picture };
  }

  // Browser preview: fall back to the default mail app (text only; mailto can't carry pictures).
  const body = [line, extras.message?.trim()].filter(Boolean).join("\n\n");
  window.location.href =
    `mailto:${emails.map(encodeURIComponent).join(",")}` +
    `?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { via: "mailto", picture };
}
