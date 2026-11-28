/**
 * Whereabouts – app entry point.
 *
 * Two modes:
 *   - Shared (live): Supabase is configured. People sign in with their Microsoft
 *     account; schedules are shared with everyone who uses the add-in.
 *   - Demo: no configuration (e.g. local preview). Name/email from the Outlook
 *     profile (or a demo user), data stays in this browser, sample colleagues.
 *
 * Flow:
 *   1. Wait for Office.js (or run without it in a normal browser).
 *   2. Shared mode: signed in? If not, show "Sign in with Microsoft".
 *   3. First time: "Is this you?" confirm screen.
 *   4. Show the tabs: Team (default) and My schedule.
 */

import { $, $$, esc, dialog } from "./dom.js";
import { confirm, getProfile, initials, isConfirmed, signOut as forgetConfirm } from "./identity.js";
import { isConfigured } from "./config.js";
import { LocalStore } from "./store/local-store.js";
import { createTeamView } from "./views/team.js";
import { createScheduleView } from "./views/my-schedule.js";

const LOGO = `<img src="../assets/logo.png" alt="" />`;

/** Shared-mode code (Supabase) is only loaded when it's configured. */
let cloud = null;
async function loadCloud() {
  if (!cloud) {
    const [auth, store] = await Promise.all([import("./cloud/auth.js"), import("./cloud/supabase-store.js")]);
    cloud = { ...auth, SupabaseStore: store.SupabaseStore };
  }
  return cloud;
}

function whenOfficeReady() {
  // Office.js is loaded from Microsoft's CDN. In a plain browser it still
  // loads and onReady resolves (with no host), so the same page works in both.
  if (typeof Office === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    Office.onReady(() => resolve());
    setTimeout(resolve, 3000); // never hang if Office.js misbehaves
  });
}

async function start() {
  if (!isConfigured) {
    const user = getProfile();
    return isConfirmed(user) ? showApp(user) : showConfirm(user);
  }

  showLoading("Checking your sign-in…");
  try {
    const { currentUser } = await loadCloud();
    const user = await currentUser();
    if (!user) return showSignIn();
    return isConfirmed(user) ? showApp(user) : showConfirm(user);
  } catch (err) {
    showSignIn(err.message);
  }
}

function showLoading(text) {
  $("#app").innerHTML = `<p class="loading muted">${esc(text)}</p>`;
}

/** Shared mode, not signed in yet. */
function showSignIn(errorText = "") {
  $("#app").innerHTML = `
    <section class="welcome">
      <div class="logo-mark">${LOGO}</div>
      <h1>Whereabouts</h1>
      <p class="muted">See who's in the office today.</p>

      <button type="button" class="btn btn-ms btn-block sign-in">
        <span class="ms-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        Sign in with Microsoft
      </button>
      <p class="small muted">Use the Microsoft account you use for Outlook. No new password, nothing to set up.</p>
      <p class="form-error sign-in-error" role="alert">${esc(errorText)}</p>
    </section>`;

  const button = $(".sign-in");
  button.addEventListener("click", async () => {
    button.disabled = true;
    $(".sign-in-error").textContent = "";
    try {
      const { signIn } = await loadCloud();
      const user = await signIn();
      isConfirmed(user) ? showApp(user) : showConfirm(user);
    } catch (err) {
      button.disabled = false;
      $(".sign-in-error").textContent = err.message || "Sign-in didn't work. Please try again.";
    }
  });
}

/** First-run screen: show name + email and let the user confirm. */
function showConfirm(user) {
  $("#app").innerHTML = `
    <section class="welcome">
      <div class="logo-mark">${LOGO}</div>
      <h1>Whereabouts</h1>
      <p class="muted">See who's in the office today.</p>

      <div class="card identity-card">
        <span class="avatar avatar-lg" aria-hidden="true">${esc(initials(user.name))}</span>
        <div>
          <div class="identity-name">${esc(user.name)}</div>
          <div class="muted">${esc(user.email)}</div>
        </div>
      </div>

      <p class="small muted">This is the ${isConfigured ? "Microsoft" : "Outlook"} account we'll use. Your colleagues will see your name and the hours you share.</p>
      <button type="button" class="btn btn-primary btn-block confirm-yes">Yes, that's me</button>
      ${
        isConfigured
          ? '<button type="button" class="btn btn-ghost-neutral btn-block confirm-no">Not me – use another account</button>'
          : '<p class="small muted demo-note">Demo mode: data stays in this browser.</p>'
      }
    </section>`;
  $(".confirm-yes").addEventListener("click", () => {
    confirm(user);
    showApp(user);
  });
  $(".confirm-no")?.addEventListener("click", async () => {
    const { signOut } = await loadCloud();
    await signOut();
    showSignIn();
  });
}

async function showApp(user) {
  const store = isConfigured ? new (await loadCloud()).SupabaseStore(user) : new LocalStore();

  $("#app").innerHTML = `
    <header class="topbar">
      <div class="brand">
        <span class="logo-mark small">${LOGO}</span>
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
    ${isConfigured ? "" : '<p class="demo-banner">Demo mode · data stays in this browser</p>'}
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

  /** Stop the old screens' timers and listeners before starting over. */
  let stopWatchingSession = () => {};
  function teardown() {
    stopWatchingSession();
    views.team.dispose();
    views.mine.dispose();
    store.dispose?.();
  }

  // Session ended without the user pressing Sign out (expired, or revoked): back to the sign-in screen.
  if (isConfigured) {
    stopWatchingSession = (await loadCloud()).onSignedOut(() => {
      teardown();
      showSignIn("You've been signed out. Please sign in again.");
    });
  }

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
      teardown();
      forgetConfirm();
      if (isConfigured) await (await loadCloud()).signOut();
      start();
    }
  });

  go("team");
}

whenOfficeReady().then(start);
