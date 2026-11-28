/**
 * Tiny DOM helpers. No framework: screens render HTML strings,
 * and every user-provided value goes through esc() first.
 */

/** Escape text for safe use inside HTML. */
export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Attributes that identify a button across re-renders (screens rebuild their HTML). */
const FOCUS_KEYS = ["data-date", "data-kind", "data-off", "data-rmode", "data-mode", "data-filter", "data-tab"];

/**
 * Re-draw part of the screen without losing keyboard focus:
 * remember which button had focus, run render(), then focus the same button again.
 * @param {HTMLElement} root
 * @param {() => void | Promise<void>} render
 */
export async function keepFocus(root, render) {
  const active = document.activeElement;
  let selector = null;
  if (active && root.contains(active) && active !== root) {
    const key = FOCUS_KEYS.find((k) => active.hasAttribute(k));
    if (key) {
      const block = active.closest("[data-i]")?.getAttribute("data-i");
      selector = `${block != null ? `[data-i="${block}"] ` : ""}[${key}="${CSS.escape(active.getAttribute(key))}"]`;
    } else if (active.className) {
      selector = `.${[...active.classList].map((c) => CSS.escape(c)).join(".")}`;
    }
  }
  await render();
  if (selector) root.querySelector(selector)?.focus({ preventScroll: true });
}

let toastTimer;

/**
 * Show a short message at the bottom of the panel.
 * @param {string} message
 * @param {{label: string, onClick: () => void}} [action] optional button
 */
export function toast(message, action) {
  const el = $("#toast");
  el.innerHTML = `<span>${esc(message)}</span>${
    action ? `<button type="button" class="toast-action">${esc(action.label)}</button>` : ""
  }`;
  if (action) {
    $(".toast-action", el).addEventListener("click", () => {
      el.classList.remove("show");
      action.onClick();
    });
  }
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), action ? 6000 : 3000);
}

/**
 * In-app dialog (bottom sheet).
 *
 * Why not window.confirm()? Outlook add-ins block alert/confirm/prompt,
 * so they silently return false and the action never happens.
 *
 * @param {{title: string, body?: string, actions: {label: string, value: any, kind?: "primary"|"danger"|"plain"}[]}} opts
 *        body is trusted HTML (escape any user values before passing them in)
 * @returns {Promise<any>} the chosen action's value, or null if dismissed
 */
export function dialog({ title, body = "", actions }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "sheet-overlay";
    overlay.innerHTML = `
      <div class="sheet dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title">
        <div class="sheet-handle" aria-hidden="true"></div>
        <h2 id="dialog-title">${esc(title)}</h2>
        ${body ? `<div class="dialog-body">${body}</div>` : ""}
        <div class="dialog-actions">
          ${actions
            .map(
              (a, i) =>
                `<button type="button" class="btn btn-block ${
                  a.kind === "danger" ? "btn-danger" : a.kind === "primary" ? "btn-primary" : "btn-secondary"
                }" data-i="${i}">${esc(a.label)}</button>`
            )
            .join("")}
        </div>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("open"));

    const finish = (value) => {
      overlay.classList.remove("open");
      document.removeEventListener("keydown", onKey);
      setTimeout(() => overlay.remove(), 200);
      resolve(value);
    };
    const onKey = (ev) => ev.key === "Escape" && finish(null);
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (ev) => ev.target === overlay && finish(null));
    $$(".dialog-actions button", overlay).forEach((b) =>
      b.addEventListener("click", () => finish(actions[Number(b.dataset.i)].value))
    );
    $(".dialog-actions button", overlay)?.focus();
  });
}

/** Yes/No helper on top of dialog(). */
export async function confirmDialog({ title, body, confirmLabel, danger = false }) {
  const result = await dialog({
    title,
    body,
    actions: [
      { label: confirmLabel, value: true, kind: danger ? "danger" : "primary" },
      { label: "Cancel", value: false, kind: "plain" },
    ],
  });
  return result === true;
}
