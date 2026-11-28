/**
 * Sign-in with Microsoft, through Supabase.
 *
 * Inside Outlook the task pane can't navigate to Microsoft's login page, so we
 * open an Office dialog (auth.html). The dialog runs the normal sign-in, then
 * sends the resulting session tokens back to the task pane with messageParent.
 * Both pages are on the same domain; nothing is sent anywhere else.
 *
 * Outside Outlook (browser preview) we simply redirect this page to Microsoft
 * and back.
 */

import { getClient } from "./client.js";

const AUTH_PATH = "/auth"; // Cloudflare Pages serves auth.html at /auth

function inOffice() {
  return typeof Office !== "undefined" && Boolean(Office.context?.ui?.displayDialogAsync);
}

/** The signed-in person, or null. */
export async function currentUser() {
  const { data } = await getClient().auth.getSession();
  // Coming back from Microsoft in a plain browser: drop the one-time ?code=… from the address.
  if (new URLSearchParams(location.search).has("code")) {
    history.replaceState(null, "", location.pathname);
  }
  return data.session ? toProfile(data.session.user) : null;
}

/** Name + email from the Microsoft account (verified by Supabase). */
export function toProfile(user) {
  const m = user.user_metadata || {};
  const email = (user.email || m.email || "").toLowerCase();
  const name = m.full_name || m.name || m.preferred_username || email.split("@")[0];
  return { id: user.id, name, email };
}

/**
 * Start sign-in. Resolves with the profile when done (Outlook dialog),
 * or never resolves because the page navigates away (browser).
 */
export async function signIn() {
  if (!inOffice()) {
    await getClient().auth.signInWithOAuth({
      provider: "azure",
      options: {
        redirectTo: location.origin + location.pathname,
        scopes: "openid email profile",
        queryParams: { prompt: "select_account" },
      },
    });
    return new Promise(() => {}); // page is leaving
  }

  const tokens = await openSignInDialog();
  const { data, error } = await getClient().auth.setSession(tokens);
  if (error) throw error;
  return toProfile(data.user);
}

/** Sign out on THIS device only (Supabase's default would end every device's session). */
export async function signOut() {
  await getClient().auth.signOut({ scope: "local" });
}

/** Call `callback` when the session ends (expired, revoked, or signed out elsewhere in this browser). */
export function onSignedOut(callback) {
  const { data } = getClient().auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") callback();
  });
  return () => data.subscription.unsubscribe();
}

/** Opens auth.html in an Office dialog and waits for its message. */
function openSignInDialog() {
  return new Promise((resolve, reject) => {
    const url = `${location.origin}${AUTH_PATH}`;
    Office.context.ui.displayDialogAsync(url, { height: 60, width: 30, promptBeforeOpen: false }, (result) => {
      if (result.status !== Office.AsyncResultStatus.Succeeded) {
        reject(new Error(dialogError(result.error?.code)));
        return;
      }
      const dialog = result.value;
      dialog.addEventHandler(Office.EventType.DialogMessageReceived, (arg) => {
        dialog.close();
        let msg;
        try {
          msg = JSON.parse(arg.message);
        } catch {
          return reject(new Error("Sign-in returned an unexpected answer."));
        }
        if (msg.error) return reject(new Error(msg.error));
        resolve({ access_token: msg.access_token, refresh_token: msg.refresh_token });
      });
      dialog.addEventHandler(Office.EventType.DialogEventReceived, (arg) => {
        reject(new Error(dialogError(arg.error)));
      });
    });
  });
}

function dialogError(code) {
  switch (code) {
    case 12006:
      return "The sign-in window was closed.";
    case 12007:
      return "A sign-in window is already open.";
    case 12009:
      return "Your browser blocked the sign-in window. Allow pop-ups for Outlook and try again.";
    default:
      return "Couldn't open the sign-in window. Please try again.";
  }
}
