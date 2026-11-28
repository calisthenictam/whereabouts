/**
 * "Notify team" sheet: slides up from the bottom of the panel.
 *
 *   Day:      [ Tomorrow – remote 08:00–17:00 ▾ ]   (any of my upcoming days)
 *   To:       everyone on Whereabouts (N) ▸ list    – or "Reply all to …" when the day's thread is open
 *   Subject:  [ editable ]
 *   Message:  [ editable, pre-filled with the standard sentence ]
 *   Picture:  [ optional – attached into the email ]
 *   [Cancel] [Open email draft]
 *
 * Nothing is sent from here: the button opens an Outlook draft that the user checks and sends.
 */

import { esc, $, toast } from "../dom.js";
import { defaultSubject, findOpenThread, notifyText, openDraft } from "../notify.js";
import { dayLabel } from "../time.js";
import { KINDS, badgeKind } from "../day.js";

const SUBJECT_MAX = 200;
const MESSAGE_MAX = 2000;
const IMAGE_MAX_SIDE = 1200; // px, pictures are shrunk to keep the email small
const IMAGE_MAX_INPUT = 15 * 1024 * 1024; // 15 MB before shrinking

/**
 * @param {{
 *   entry: object,              the day to announce (may carry .dates for several days)
 *   entries?: object[],         my upcoming days, for the day picker
 *   emails: string[],           everyone on Whereabouts except me
 *   store?: object,             shared store (has uploadPicture) – absent in demo mode
 * }} opts
 */
export function openNotifySheet({ entry, entries = [], emails, store }) {
  // Days to choose from: the given entry first (it may be a several-days summary), then my other days.
  const choices = entry.dates ? [entry, ...entries] : [entry, ...entries.filter((e) => e.date !== entry.date)];
  const state = {
    entry,
    subject: defaultSubject(entry),
    message: notifyText(entry),
    subjectEdited: false,
    messageEdited: false,
    image: null, // { jpegBlob, dataUrl }
    thread: null, // { subject, from } when the day's Whereabouts email is open in Outlook
  };

  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet notify-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">Notify team</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">✕</button>
      </div>

      <label class="label" for="notify-day">Day</label>
      <select id="notify-day" class="notify-input notify-day">
        ${choices.map((c, i) => `<option value="${i}">${esc(choiceLabel(c))}</option>`).join("")}
      </select>

      <div class="notify-to"></div>

      <label class="label" for="notify-subject">Subject</label>
      <input id="notify-subject" class="notify-input notify-subject" type="text" maxlength="${SUBJECT_MAX}" />

      <label class="label" for="notify-message">Message</label>
      <textarea id="notify-message" class="notify-message" rows="4" maxlength="${MESSAGE_MAX}"></textarea>

      <div class="picture-row">
        <label class="btn btn-secondary picture-btn">
          📷 Add a picture
          <input type="file" accept="image/*" class="picture-input" hidden />
        </label>
        <span class="muted small">or paste one</span>
      </div>
      <div class="picture-preview" hidden>
        <img alt="Picture preview" />
        <button type="button" class="picture-remove" aria-label="Remove picture">✕</button>
      </div>

      <p class="muted small sheet-hint"></p>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost-neutral sheet-cancel">Cancel</button>
        <button type="button" class="btn btn-primary btn-grow sheet-send">✉️ Open email draft</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));

  const daySelect = $(".notify-day", overlay);
  const subject = $(".notify-subject", overlay);
  const message = $(".notify-message", overlay);
  const fileInput = $(".picture-input", overlay);
  const preview = $(".picture-preview", overlay);
  const img = $("img", preview);
  const hint = $(".sheet-hint", overlay);
  const toBox = $(".notify-to", overlay);

  /** Fill subject/message for the chosen day (unless the user already typed their own). */
  function fillTexts() {
    if (!state.subjectEdited) subject.value = state.subject = defaultSubject(state.entry);
    if (!state.messageEdited) message.value = state.message = notifyText(state.entry);
  }

  /** "To" line: reply to the open thread, or the list of everyone. */
  function renderTo() {
    if (state.thread) {
      toBox.innerHTML = `
        <div class="reply-box">
          <div><b>↩ Reply all</b> to “${esc(state.thread.subject)}”${state.thread.from ? ` from ${esc(state.thread.from)}` : ""}</div>
          <div class="muted small">Keeps everyone's updates for this day in one email thread.</div>
          <label class="check small"><input type="checkbox" class="as-new" /> Send as a new email instead</label>
        </div>`;
      $(".as-new", toBox).addEventListener("change", (ev) => {
        state.useReply = !ev.target.checked;
        subject.disabled = state.useReply;
        updateHint();
      });
      state.useReply = true;
      subject.disabled = true;
    } else {
      state.useReply = false;
      subject.disabled = false;
      toBox.innerHTML = `
        <details class="to-list">
          <summary><span class="label">To</span> everyone on Whereabouts <span class="muted">(${emails.length} ${
            emails.length === 1 ? "person" : "people"
          })</span></summary>
          <div class="to-chips">${emails.map((e) => `<span class="to-chip">${esc(e)}</span>`).join("")}</div>
        </details>`;
    }
    updateHint();
  }

  function updateHint() {
    hint.textContent = state.useReply
      ? "Opens a Reply all in Outlook. Check it and press Send."
      : "Opens a new email in Outlook. Check it and press Send. Tip: if a colleague already emailed about this day, open their Whereabouts email first, then press Notify, to reply in the same thread.";
  }

  async function checkThread() {
    state.thread = await findOpenThread(state.entry.date);
    renderTo();
  }

  daySelect.addEventListener("change", () => {
    state.entry = choices[Number(daySelect.value)];
    fillTexts();
    checkThread();
  });
  subject.addEventListener("input", () => {
    state.subject = subject.value;
    state.subjectEdited = true;
  });
  message.addEventListener("input", () => {
    state.message = message.value;
    state.messageEdited = true;
  });

  function close() {
    overlay.classList.remove("open");
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("paste", onPaste);
    setTimeout(() => overlay.remove(), 200);
  }
  function onKey(ev) {
    if (ev.key === "Escape") close();
  }
  async function onPaste(ev) {
    const file = [...(ev.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
    if (file) {
      ev.preventDefault();
      await setImage(file);
    }
  }
  async function setImage(file) {
    if (!file.type.startsWith("image/")) return toast("That file isn't a picture.");
    if (file.size > IMAGE_MAX_INPUT) return toast("That picture is too big (max 15 MB).");
    try {
      state.image = await shrinkImage(file);
      img.src = state.image.dataUrl;
      preview.hidden = false;
    } catch {
      toast("Couldn't read that picture.");
    }
  }

  fileInput.addEventListener("change", () => fileInput.files[0] && setImage(fileInput.files[0]));
  $(".picture-remove", overlay).addEventListener("click", () => {
    state.image = null;
    preview.hidden = true;
    fileInput.value = "";
  });
  overlay.addEventListener("click", (ev) => ev.target === overlay && close());
  $(".sheet-close", overlay).addEventListener("click", close);
  $(".sheet-cancel", overlay).addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  document.addEventListener("paste", onPaste);

  const send = $(".sheet-send", overlay);
  send.addEventListener("click", async () => {
    if (!state.useReply && !subject.value.trim()) {
      subject.focus();
      return toast("Please add a subject.");
    }
    if (!state.useReply && emails.length === 0) return toast("No other Whereabouts users yet.");
    send.disabled = true; // one click = one draft
    const label = send.textContent;
    try {
      // Upload the picture so Outlook can attach it (shared mode only).
      let picture = null;
      if (state.image && store?.uploadPicture) {
        send.textContent = "Preparing picture…";
        try {
          picture = await store.uploadPicture(state.image.jpegBlob);
        } catch {
          picture = null; // falls back to clipboard below
        }
      }
      const result = await openDraft({
        date: state.entry.date,
        emails,
        subject: subject.value.trim(),
        message: message.value.trim(),
        picture,
        pictureBlob: picture ? null : state.image?.pngBlob || null, // PNG: what the clipboard accepts
        reply: state.useReply,
      });
      close();
      const pic = {
        attached: " The picture is attached.",
        copied: " Picture copied: press Ctrl+V in the draft.",
        failed: " Couldn't attach the picture: add it in the draft.",
        none: "",
      }[result.picture];
      toast(`${result.via === "reply" ? "Reply all opened." : "Draft opened."} Check it and press Send.${pic}`);
    } catch {
      send.disabled = false;
      send.textContent = label;
      toast("Couldn't open an email draft here. Please try again in Outlook.");
    }
  });

  fillTexts();
  renderTo();
  checkThread();
  subject.focus();
}

/** "Tomorrow – Remote 08:00–17:00" / "Mon, Dec 7 – Not working (Vacation)" / "Dec 7 – Dec 18 (10 days)" */
function choiceLabel(e) {
  if (e.dates?.length > 1) {
    return `${dayLabel(e.dates[0])} – ${dayLabel(e.dates[e.dates.length - 1])} (${e.dates.length} days)`;
  }
  const day = dayLabel(e.date);
  if (e.off) return `${day} – Not working${e.note ? ` (${e.note})` : ""}`;
  const first = e.blocks[0];
  const last = e.blocks[e.blocks.length - 1];
  return `${day} – ${KINDS[badgeKind({ ...e, date: "" })].label} ${first.start}–${last.end}`;
}

/**
 * Resize a picture so its longest side is at most IMAGE_MAX_SIDE, as JPEG.
 * Keeps emails small and strips photo metadata (like GPS location).
 */
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85)); // to upload/attach
  const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png")); // clipboard fallback
  return { jpegBlob, pngBlob, dataUrl: canvas.toDataURL("image/jpeg", 0.85) };
}
