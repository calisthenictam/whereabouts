/**
 * "Notify team": open a pre-filled Outlook email draft that the user checks
 * and sends themselves. Nothing is ever sent automatically, so the add-in
 * needs no mail-sending permission.
 *
 * The draft has:
 *   - To:      everyone who uses Whereabouts (new email) — or Reply all (thread)
 *   - Subject: editable, pre-filled
 *   - Body:    the user's (editable) message, the picture inline, and a small
 *              footer "Whereabouts · 2026-12-01" that marks which day it's about.
 *
 * Keeping one thread per day: an add-in can only reply to an email that is open
 * in Outlook. If the email open right now carries the footer for the same day,
 * we create a Reply all to it instead of a new email.
 */

import { firstName, inOutlook } from "./identity.js";
import { addDays, dayLabel, formatRange, fromDateKey } from "./time.js";
import { esc } from "./dom.js";

/* ---------- text ---------- */

/** "today", "tomorrow" or "on Monday, Dec 7" */
function whenText(date) {
  const label = dayLabel(date, { long: true });
  return label === "Today" || label === "Tomorrow" ? label.toLowerCase() : `on ${label}`;
}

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

const KIND_WORDS = { onsite: "on-site", remote: "remote", away: "away" };

/**
 * The standard sentence, for example:
 *   "Alex is working remote tomorrow, 08:00–17:00 (On the train)."
 *   "Alex is working tomorrow: 08:00–12:00 on-site, 12:00–13:00 away (Appointment), 13:00–17:00 remote."
 *   "Alex is not working from Monday, Dec 7 to Friday, Dec 18 (Vacation)."
 */
export function notifyText(entry) {
  const when = entry.dates?.length > 1 ? severalDays(entry.dates) : whenText(entry.date);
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

/** Default subject, e.g. "Whereabouts – Alex: remote tomorrow (Tue, Dec 1)". Editable in the panel. */
export function defaultSubject(entry) {
  const who = firstName(entry.name);
  const label = dayLabel(entry.date);
  const day = label === "Today" || label === "Tomorrow" ? `${label.toLowerCase()} (${shortDate(entry.date)})` : label;
  let what;
  if (entry.off) what = entry.note ? `${entry.note.toLowerCase()}` : "not working";
  else {
    const kinds = new Set(entry.blocks.filter((b) => b.kind !== "away").map((b) => b.kind));
    what = kinds.size > 1 ? "on-site + remote" : kinds.has("remote") ? "remote" : "on-site";
  }
  if (entry.dates?.length > 1) return `Whereabouts – ${who}: ${what} ${severalDays(entry.dates)}`;
  return `Whereabouts – ${who}: ${what} ${day}`;
}

function shortDate(date) {
  return fromDateKey(date).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

/* ---------- thread detection ---------- */

/** Footer that marks a Whereabouts email for one day. Also used to find the day's thread. */
const MARKER = (date) => `Whereabouts · ${date}`;
const MARKER_RE = /Whereabouts · (\d{4}-\d{2}-\d{2})/;

/**
 * If the email open in Outlook right now is a Whereabouts email about `date`,
 * return { subject, from } so we can Reply all to it; otherwise null.
 */
export function findOpenThread(date) {
  return new Promise((resolve) => {
    if (!inOutlook()) return resolve(null);
    const item = Office.context.mailbox.item;
    // Read mode only: in compose mode "subject" is an object and there's nothing to reply to.
    if (!item || typeof item.subject !== "string" || !item.body?.getAsync || !item.displayReplyAllForm) {
      return resolve(null);
    }
    try {
      item.body.getAsync(Office.CoercionType.Text, (result) => {
        const m = result.status === Office.AsyncResultStatus.Succeeded ? result.value?.match(MARKER_RE) : null;
        resolve(m && m[1] === date ? { subject: item.subject, from: item.from?.displayName || "" } : null);
      });
    } catch {
      resolve(null);
    }
  });
}

/* ---------- draft ---------- */

function textToHtml(text) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/**
 * Open the draft.
 * @param {{
 *   date: string,                 day the email is about (for the footer marker)
 *   emails: string[],             recipients for a new email
 *   subject: string,
 *   message: string,              the email body text
 *   picture?: {url: string, name: string} | null,   public URL of the uploaded picture
 *   pictureBlob?: Blob | null,    fallback: copied to clipboard when it can't be attached
 *   reply?: boolean,              true = Reply all to the open email (same thread)
 * }} draft
 * @returns {Promise<{via: "reply"|"new"|"mailto", picture: "attached"|"copied"|"failed"|"none"}>}
 */
export async function openDraft(draft) {
  const footer = `<p style="color:#8a8f98;font-size:11px;margin-top:16px">${esc(MARKER(draft.date))} – sent with the Whereabouts add-in</p>`;
  const img = draft.picture
    ? `<p><img src="cid:${esc(draft.picture.name)}" alt="Picture" style="max-width:520px;border-radius:8px"></p>`
    : "";
  const htmlBody = textToHtml(draft.message) + img + footer;
  const attachments = draft.picture
    ? [{ type: "file", name: draft.picture.name, url: draft.picture.url, isInline: true }]
    : [];

  if (inOutlook()) {
    const mailbox = Office.context.mailbox;
    const tryOpen = (withPicture) => {
      const body = withPicture ? htmlBody : textToHtml(draft.message) + footer;
      const atts = withPicture ? attachments : [];
      if (draft.reply) {
        mailbox.item.displayReplyAllForm({ htmlBody: body, attachments: atts });
      } else {
        // Outlook allows at most 100 addresses per field, so large teams spill into Cc and Bcc.
        mailbox.displayNewMessageForm({
          toRecipients: draft.emails.slice(0, 100),
          ccRecipients: draft.emails.slice(100, 200),
          bccRecipients: draft.emails.slice(200, 300),
          subject: draft.subject,
          htmlBody: body,
          attachments: atts,
        });
      }
    };
    const via = draft.reply ? "reply" : "new";
    if (!draft.picture) {
      tryOpen(false);
      return { via, picture: draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "none" };
    }
    try {
      tryOpen(true);
      return { via, picture: "attached" };
    } catch {
      tryOpen(false); // picture couldn't be attached: open without it, picture goes to the clipboard
      return { via, picture: draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "failed" };
    }
  }

  // Browser preview: default mail app, text only.
  const picture = draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "none";
  window.location.href =
    `mailto:${draft.emails.map(encodeURIComponent).join(",")}` +
    `?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.message)}`;
  return { via: "mailto", picture };
}

/** Last resort: put the picture on the clipboard so the user can paste it (Ctrl+V). */
async function copyPicture(blob) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") return "failed";
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
    return "copied";
  } catch {
    return "failed";
  }
}
