/**
 * Time field with separate hour and minute parts:  [ 11 ] : [ 15 ]
 *
 * - Click the hour or the minutes to edit just that part (it gets selected).
 * - Type 2 digits for the hour and it jumps to the minutes by itself
 *   (or type ":" "." or space to jump). "7" then ":" works too.
 * - Arrow Up/Down: hour ±1, minutes ±5. Backspace in empty minutes goes back to the hour.
 * - Always 24-hour, whatever the computer's locale (a native time input
 *   could show AM/PM, which we don't want).
 */

import { esc, $ } from "../dom.js";

const pad = (n) => String(n).padStart(2, "0");

/**
 * @param {string} name   "start" | "end" (used for labels and lookup)
 * @param {string} value  "HH:MM"
 * @param {string} label  accessible name, e.g. "Block 1 start"
 */
export function timeFieldHtml(name, value, label) {
  const [h, m] = value.split(":");
  return `
    <div class="time-field" data-name="${esc(name)}" role="group" aria-label="${esc(label)}">
      <input type="text" class="tf-part tf-h" inputmode="numeric" maxlength="2" value="${esc(h)}"
        aria-label="${esc(label)} hour" autocomplete="off" />
      <span class="tf-colon" aria-hidden="true">:</span>
      <input type="text" class="tf-part tf-m" inputmode="numeric" maxlength="2" value="${esc(m)}"
        aria-label="${esc(label)} minutes" autocomplete="off" />
    </div>`;
}

/**
 * Wire one field.
 * @param {HTMLElement} el            the .time-field element
 * @param {(hhmm: string) => void} onChange  called whenever a valid time is entered
 * @returns {{ set(hhmm: string): void, commit(): boolean }}
 *          set: update from outside (e.g. the slider); commit: tidy up, returns false if invalid
 */
export function wireTimeField(el, onChange) {
  const hour = $(".tf-h", el);
  const min = $(".tf-m", el);

  const read = () => {
    const h = hour.value === "" ? NaN : Number(hour.value);
    const m = min.value === "" ? 0 : Number(min.value);
    if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return null;
    return `${pad(h)}:${pad(m)}`;
  };

  /** Valid -> report it. Invalid -> red outline (only once the user leaves the field). */
  function update({ final = false } = {}) {
    const value = read();
    el.classList.toggle("invalid", final && !value);
    if (value) {
      el.classList.remove("invalid");
      onChange(value);
    }
    return value;
  }

  function commit() {
    const value = update({ final: true });
    if (value) {
      [hour.value, min.value] = value.split(":");
    }
    return Boolean(value);
  }

  for (const part of [hour, min]) {
    // Select just this part on click/focus, so typing replaces it.
    part.addEventListener("focus", () => part.select());
    part.addEventListener("mouseup", (ev) => ev.preventDefault()); // keep the selection after the click
    part.addEventListener("blur", () => {
      // Leaving the whole field (not just moving between hour and minutes): tidy up.
      setTimeout(() => {
        if (!el.contains(document.activeElement)) commit();
      });
    });
  }

  hour.addEventListener("input", () => {
    hour.value = hour.value.replace(/\D/g, "");
    // Two digits, or a first digit that can't start a 2-digit hour (3-9): go to minutes.
    if (hour.value.length === 2 || (hour.value.length === 1 && Number(hour.value) > 2)) {
      if (hour.value.length === 1) hour.value = pad(hour.value);
      min.focus();
    }
    update();
  });

  min.addEventListener("input", () => {
    min.value = min.value.replace(/\D/g, "");
    if (min.value.length === 1 && Number(min.value) > 5) min.value = pad(min.value); // "7" -> "07"
    update();
  });

  hour.addEventListener("keydown", (ev) => {
    if ([":", ".", " ", ","].includes(ev.key) || (ev.key === "ArrowRight" && hour.selectionEnd === hour.value.length)) {
      ev.preventDefault();
      if (hour.value.length === 1) hour.value = pad(hour.value);
      min.focus();
    } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      ev.preventDefault();
      const h = (Number(hour.value || 0) + (ev.key === "ArrowUp" ? 1 : 23)) % 24;
      hour.value = pad(h);
      hour.select();
      update();
    }
  });

  min.addEventListener("keydown", (ev) => {
    if ((ev.key === "Backspace" && min.value === "") || (ev.key === "ArrowLeft" && min.selectionStart === 0)) {
      ev.preventDefault();
      hour.focus();
    } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      ev.preventDefault();
      const step = ev.key === "ArrowUp" ? 5 : -5;
      const m = (Math.round(Number(min.value || 0) / 5) * 5 + step + 60) % 60;
      min.value = pad(m);
      min.select();
      update();
    }
  });

  return {
    set(hhmm) {
      [hour.value, min.value] = hhmm.split(":");
      el.classList.remove("invalid");
    },
    commit,
  };
}
