/**
 * "Notify team" sheet: slides up from the bottom of the panel.
 *
 *   To: everyone on Whereabouts (N people)
 *   [standard line, can't be edited]
 *   [personal message, optional]
 *   [picture, optional: pick a file or paste one]
 *   [Cancel] [Open email draft]
 *
 * Nothing is sent from here: the button opens an Outlook draft
 * that the user checks and sends.
 */

import { esc, $, toast } from "../dom.js";
import { notifyText, openNotifyDraft } from "../notify.js";

const MESSAGE_MAX = 1000;
const IMAGE_MAX_SIDE = 1200; // px, pictures are shrunk to keep the email small
const IMAGE_MAX_INPUT = 15 * 1024 * 1024; // 15 MB before shrinking

export function openNotifySheet({ entry, emails }) {
  const state = { message: "", image: null }; // image: { name, base64, dataUrl }

  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">Notify team</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">✕</button>
      </div>
      <p class="muted small sheet-to">To: everyone on Whereabouts (${emails.length} ${emails.length === 1 ? "person" : "people"})</p>

      <div class="sheet-line">${esc(notifyText(entry))}</div>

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

      <p class="muted small sheet-hint">Opens an email draft. You check it and press Send yourself.</p>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost-neutral sheet-cancel">Cancel</button>
        <button type="button" class="btn btn-primary btn-grow sheet-send">✉️ Open email draft</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));

  const message = $(".notify-message", overlay);
  const fileInput = $(".picture-input", overlay);
  const preview = $(".picture-preview", overlay);
  const img = $("img", preview);
  message.focus();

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

  message.addEventListener("input", () => (state.message = message.value));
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
    send.disabled = true; // one click = one draft
    try {
      const { picture } = await openNotifyDraft(entry, emails, state);
      close();
      if (picture === "copied") toast("Draft opened. Picture copied: press Ctrl+V in the draft, then Send.");
      else if (picture === "failed") toast("Draft opened. Couldn't copy the picture: add it in the draft, then Send.");
      else toast("Draft opened. Check it and press Send.");
    } catch {
      send.disabled = false;
      toast("Couldn't open an email draft here. Please try again in Outlook.");
    }
  });
}

/**
 * Resize a picture so its longest side is at most IMAGE_MAX_SIDE, as JPEG.
 * Keeps emails small and strips photo metadata (like GPS location).
 * @returns {Promise<{name: string, base64: string, dataUrl: string}>}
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
  // PNG because it's the image type the clipboard API accepts everywhere.
  const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return { pngBlob, dataUrl: canvas.toDataURL("image/jpeg", 0.85) };
}
