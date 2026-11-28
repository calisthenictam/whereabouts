/**
 * One shared Supabase client for the task pane.
 *
 * Sessions are kept in this browser's storage, so after the first sign-in
 * people stay signed in (the refresh token renews it automatically).
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

let client;

export function getClient() {
  if (!client) {
    client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        // Outside Outlook (plain browser) the sign-in returns to this page with ?code=...
        detectSessionInUrl: true,
        storageKey: "whereabouts.auth",
      },
    });
  }
  return client;
}
