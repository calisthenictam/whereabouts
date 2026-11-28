/**
 * Whereabouts – app entry point.
 *
 * Flow:
 *   1. Wait for Office.js (or run without it in a normal browser).
 *   2. Find out who the user is. First time: "Is this you?" confirm screen.
 *   3. Show the tabs: Team (default) and My schedule.
 */

import { $, $$, esc, dialog } from "./dom.js";
import { confirm, getProfile, initials, inOutlook, isConfirmed, signOut } from "./identity.js";
import { createStore } from "./store/store.js";
import { createTeamView } from "./views/team.js";
import { createScheduleView } from "./views/my-schedule.js";

function whenOfficeReady() {
  // Office.js is loaded from Microsoft's CDN. In a plain browser it still
  // loads and onReady resolves (with no host), so the same page works in both.
  if (typeof Office === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    Office.onReady(() => resolve());
    setTimeout(resolve, 3000); // never hang if Office.js misbehaves
  });
}

function start() {
  const user = getProfile();
  if (isConfirmed(user)) {
    showApp(user);
  } else {
    showConfirm(user);
  }
}

/** First-run screen: show name + email and let the user confirm. */
function showConfirm(user) {
  $("#app").innerHTML = `
    <section class="welcome">
      <div class="logo-mark"><img src="../assets/logo.png" alt="" /></div>
      <h1>Whereabouts</h1>
      <p class="muted">See who's in the office today.</p>

      <div class="card identity-card">
        <span class="avatar avatar-lg" aria-hidden="true">${esc(initials(user.name))}</span>
        <div>
          <div class="identity-name">${esc(user.name)}</div>
          <div class="muted">${esc(user.email)}</div>
        </div>
      </div>

      <p class="small muted">This is the Outlook account we'll use. Your colleagues will see your name and the hours you share.</p>
      <button type="button" class="btn btn-primary btn-block confirm-yes">Yes, that's me</button>
      ${inOutlook() ? "" : '<p class="small muted demo-note">Demo mode: running outside Outlook, data stays in this browser.</p>'}
    </section>`;
  $(".confirm-yes").addEventListener("click", () => {
    confirm(user);
    showApp(user);
  });
}

function showApp(user) {
  const store = createStore();

  $("#app").innerHTML = `
    <header class="topbar">
      <div class="brand">
        <span class="logo-mark small"><img src="../assets/logo.png" alt="" /></span>
        <span class="brand-name">Whereabouts</span>
      </div>
      <button type="button" class="avatar avatar-btn" title="${esc(user.name)} · ${esc(user.email)}"
        aria-label="Account: ${esc(user.name)}">${esc(initials(user.name))}</button>
    </header>

    <nav class="tabs" role="tablist">
      <button type="button" class="tab selected" role="tab" aria-selected="true" data-tab="team">👥 Team</button>
      <button type="button" class="tab" role="tab" aria-selected="false" data-tab="mine">🗓️ My schedule</button>
    </nav>

    <main id="view" tabindex="-1"></main>
    ${inOutlook() ? "" : '<p class="demo-banner">Demo mode · data stays in this browser</p>'}
  `;

  const mineView = createScheduleView({ store, user });
  const views = {
    team: createTeamView({
      store,
      user,
      onAddHours: (date) => go("mine", date),
      onNotify: (date) => mineView.notifyFor(date),
    }),
    mine: mineView,
  };
  let current;

  async function go(name, date) {
    current?.unmount();
    current = views[name];
    if (date) await current.showDate(date);
    $$(".tab").forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle("selected", on);
      t.setAttribute("aria-selected", String(on));
    });
    current.mount($("#view"));
    $("#view").scrollTop = 0;
  }

  $$(".tab").forEach((t) => t.addEventListener("click", () => go(t.dataset.tab)));

  // Account sheet (in-app: Outlook add-ins can't use window.confirm).
  $(".avatar-btn").addEventListener("click", async () => {
    const choice = await dialog({
      title: user.name,
      body: `<p class="muted">${esc(user.email)}</p>`,
      actions: [
        { label: "Close", value: null, kind: "primary" },
        { label: "Sign out on this device", value: "signout", kind: "plain" },
      ],
    });
    if (choice === "signout") {
      // Stop the old screens' timers and listeners before starting over.
      views.team.dispose();
      views.mine.dispose();
      store.dispose?.();
      signOut();
      start();
    }
  });

  go("team");
}

whenOfficeReady().then(start);
