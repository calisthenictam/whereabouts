/**
 * "Notify team" sheet: slides up from the bottom of the panel.
 *
 *   To:       everyone on Whereabouts (N) ▸ list
 *   Subject:  [ editable – pre-filled, e.g. "Alex is working remote tomorrow, 08:00–17:00" ]
 *   Message:  [ optional ]
 *   Picture:  [ optional – attached into the email ]
 *   [Cancel] [Open email draft]
 *
 * Always a new, separate email; people reply to it as usual if they want.
 * Nothing is sent from here: the button opens an Outlook draft that the user checks and sends.
 */

import { esc, $, toast } from "../dom.js";
import { notifyText, openDraft } from "../notify.js";

const SUBJECT_MAX = 200;
const MESSAGE_MAX = 2000;
const IMAGE_MAX_SIDE = 1200; // px, pictures are shrunk to keep the email small
const IMAGE_MAX_INPUT = 15 * 1024 * 1024; // 15 MB before shrinking

/**
 * @param {{
 *   entry: object,     the day(s) to announce (may carry .dates for several days)
 *   emails: string[],  everyone on Whereabouts except me
 *   store?: object,    shared store (has uploadPicture) – absent in demo mode
 * }} opts
 */
export function openNotifySheet({ entry, emails, store }) {
  const state = { image: null }; // image: { jpegBlob, pngBlob, dataUrl }
  const defaultSubject = notifyText(entry).replace(/\.$/, "");

  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet notify-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">Notify team</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">✕</button>
      </div>

      <details class="to-list">
        <summary><span class="label">To</span> everyone on Whereabouts <span class="muted">(${emails.length} ${
          emails.length === 1 ? "person" : "people"
        })</span></summary>
        <div class="to-chips">${emails.map((e) => `<span class="to-chip">${esc(e)}</span>`).join("")}</div>
      </details>

      <label class="label" for="notify-subject">Subject</label>
      <input id="notify-subject" class="notify-input notify-subject" type="text" maxlength="${SUBJECT_MAX}"
        value="${esc(defaultSubject)}" />

      <label class="label" for="notify-message">Your message <span class="muted small">(optional)</span></label>
      <textarea id="notify-message" class="notify-message" rows="3" maxlength="${MESSAGE_MAX}"
        placeholder="Say something to the team… 🙂"></textarea>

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

      <p class="muted small sheet-hint">Opens a new email in Outlook. Check it and press Send yourself.</p>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost-neutral sheet-cancel">Cancel</button>
        <button type="button" class="btn btn-primary btn-grow sheet-send">✉️ Open email draft</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));

  const subject = $(".notify-subject", overlay);
  const message = $(".notify-message", overlay);
  const fileInput = $(".picture-input", overlay);
  const preview = $(".picture-preview", overlay);
  const img = $("img", preview);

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
    if (!subject.value.trim()) {
      subject.focus();
      return toast("Please add a subject.");
    }
    if (emails.length === 0) return toast("No other Whereabouts users yet.");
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
          picture = null; // falls back to the clipboard
        }
      }
      const result = await openDraft({
        emails,
        subject: subject.value.trim(),
        message: message.value.trim(),
        picture,
        pictureBlob: picture ? null : state.image?.pngBlob || null, // PNG: what the clipboard accepts
      });
      close();
      const pic = {
        attached: " The picture is attached.",
        copied: " Picture copied: press Ctrl+V in the draft.",
        failed: " Couldn't attach the picture: add it in the draft.",
        none: "",
      }[result.picture];
      toast(`Draft opened. Check it and press Send.${pic}`);
    } catch {
      send.disabled = false;
      send.textContent = label;
      toast("Couldn't open an email draft here. Please try again in Outlook.");
    }
  });

  subject.focus();
}

/**
 * Resize a picture so its longest side is at most IMAGE_MAX_SIDE.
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
