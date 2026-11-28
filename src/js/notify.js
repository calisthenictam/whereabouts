/**
 * "Notify team": open a pre-filled Outlook email draft that the user checks
 * and sends themselves. Nothing is ever sent automatically, so the add-in
 * needs no mail-sending permission.
 *
 * The draft is always a new, separate email:
 *   - To:      everyone who uses Whereabouts
 *   - Subject: editable, pre-filled with the standard sentence
 *   - Body:    the optional message (or the sentence if there's none), the picture inline,
 *              and a small "sent with Whereabouts" footer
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
  // Mid-sentence: "from today to …", not "from Today to …".
  const label = (d, opts) => {
    const l = dayLabel(d, opts);
    return ["Today", "Tomorrow", "Yesterday"].includes(l) ? l.toLowerCase() : l;
  };
  if (consecutive) {
    return `from ${label(sorted[0], { long: true })} to ${label(sorted[sorted.length - 1], { long: true })}`;
  }
  const names = sorted.map((d) => label(d));
  return `on ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const KIND_WORDS = { onsite: "on-site", remote: "remote", away: "away" };

/**
 * The standard sentence (used as the default subject), for example:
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

/* ---------- draft ---------- */

function textToHtml(text) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/**
 * Open the draft (always a new email).
 * @param {{
 *   emails: string[],
 *   subject: string,
 *   message: string,                                optional; the subject is used as body if empty
 *   picture?: {url: string, name: string} | null,   public URL of the uploaded picture
 *   pictureBlob?: Blob | null,                      fallback: copied to the clipboard
 * }} draft
 * @returns {Promise<{via: "outlook"|"mailto", picture: "attached"|"copied"|"failed"|"none"}>}
 */
export async function openDraft(draft) {
  const text = draft.message || draft.subject;
  const footer = `<p style="color:#8a8f98;font-size:11px;margin-top:16px">Sent with the Whereabouts add-in</p>`;
  const img = draft.picture
    ? `<p><img src="cid:${esc(draft.picture.name)}" alt="Picture" style="max-width:520px;border-radius:8px"></p>`
    : "";

  if (inOutlook()) {
    const open = (withPicture) =>
      // Outlook allows at most 100 addresses per field, so large teams spill into Cc and Bcc.
      Office.context.mailbox.displayNewMessageForm({
        toRecipients: draft.emails.slice(0, 100),
        ccRecipients: draft.emails.slice(100, 200),
        bccRecipients: draft.emails.slice(200, 300),
        subject: draft.subject,
        htmlBody: textToHtml(text) + (withPicture ? img : "") + footer,
        attachments: withPicture
          ? [{ type: "file", name: draft.picture.name, url: draft.picture.url, isInline: true }]
          : [],
      });

    if (!draft.picture) {
      open(false);
      return { via: "outlook", picture: draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "none" };
    }
    try {
      open(true);
      return { via: "outlook", picture: "attached" };
    } catch {
      open(false); // picture couldn't be attached: open without it
      return { via: "outlook", picture: draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "failed" };
    }
  }

  // Browser preview: default mail app, text only.
  const picture = draft.pictureBlob ? await copyPicture(draft.pictureBlob) : "none";
  window.location.href =
    `mailto:${draft.emails.map(encodeURIComponent).join(",")}` +
    `?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(text)}`;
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
