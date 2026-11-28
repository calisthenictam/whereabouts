/**
 * Runs inside the Office sign-in dialog (auth.html).
 *
 *   1st load:  no ?code   -> go to Microsoft (via Supabase) to sign in
 *   2nd load:  ?code=...  -> swap the code for a session, send it to the task pane, done
 *
 * The PKCE code verifier is kept in this dialog's own storage between the two loads.
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";

const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
  auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: false, storageKey: "whereabouts.dialog" },
});

function send(message) {
  const text = JSON.stringify(message);
  if (typeof Office !== "undefined" && Office.context?.ui?.messageParent) {
    Office.context.ui.messageParent(text);
  } else {
    document.body.textContent = message.error || "Signed in. You can close this window.";
  }
}

function show(text) {
  const el = document.getElementById("status");
  if (el) el.textContent = text;
}

async function main() {
  const params = new URLSearchParams(location.search);

  // Microsoft or Supabase reported a problem (e.g. user cancelled).
  const err = params.get("error_description") || params.get("error");
  if (err) {
    send({ error: `Sign-in didn't complete: ${err}` });
    return;
  }

  const code = params.get("code");
  if (!code) {
    show("Opening Microsoft sign-in…");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "azure",
      options: {
        redirectTo: location.origin + location.pathname,
        scopes: "openid email profile",
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) send({ error: error.message });
    return; // the page navigates to Microsoft
  }

  show("Finishing sign-in…");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) {
    send({ error: error?.message || "Sign-in didn't complete." });
    return;
  }
  // Hand the session to the task pane, then forget it here.
  send({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  try {
    localStorage.removeItem("whereabouts.dialog");
  } catch {
    /* ignore */
  }
}

// Office.js must be ready before messageParent works; outside Office, just run.
if (typeof Office !== "undefined") Office.onReady(() => main());
else main();
