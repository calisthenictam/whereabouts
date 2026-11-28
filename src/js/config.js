/**
 * Runtime configuration.
 *
 * The production build (build.mjs) replaces the __WB_*__ placeholders with
 * values from environment variables (Cloudflare Pages settings, or a local .env).
 * Only public values go here: project URL, anon key, client ID. No secrets.
 *
 * When a value is empty (local preview, no .env), the app runs in demo mode.
 */

/* global __WB_SUPABASE_URL__, __WB_SUPABASE_ANON_KEY__, __WB_ENTRA_CLIENT_ID__ */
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
  entraClientId: read(() => __WB_ENTRA_CLIENT_ID__),
};

/** True when the shared database and sign-in are configured. */
export const isConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey && config.entraClientId);
