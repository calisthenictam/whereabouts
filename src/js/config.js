/**
 * Runtime configuration.
 *
 * The production build (build.mjs) replaces the __WB_*__ placeholders with
 * values from environment variables (Cloudflare Pages settings, or a local .env).
 * Only public values go here: the Supabase project URL and its publishable/anon key.
 * Microsoft sign-in is configured inside Supabase (Auth > Providers > Azure),
 * so the client secret never reaches the browser.
 *
 * When a value is empty (local preview, no .env), the app runs in demo mode.
 */

/* global __WB_SUPABASE_URL__, __WB_SUPABASE_ANON_KEY__ */
const read = (fn) => {
  try {
    return fn() || "";
  } catch {
    return ""; // placeholder not replaced (unbundled local preview)
  }
};

export const config = {
  supabaseUrl: read(() => __WB_SUPABASE_URL__),
  supabaseAnonKey: read(() => __WB_SUPABASE_ANON_KEY__),
};

/** True when the shared database and sign-in are configured. */
export const isConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey);
