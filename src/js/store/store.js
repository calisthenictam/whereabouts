/**
 * Data store interface.
 *
 * Every store (demo/local now, Supabase later) implements the same methods,
 * so the screens never need to know where the data lives.
 *
 * Entry shape: see src/js/day.js (one entry per person per day,
 * with time blocks, or off = true for "Not working").
 *
 * Interface:
 *   listByDate(date)        -> Promise<Entry[]>   all colleagues on that day
 *   listMine(email, from)   -> Promise<Entry[]>   my entries from a date on
 *   listUsers()             -> Promise<string[]>  emails of everyone using it
 *   save(entry)             -> Promise<Entry>     create (no id) or update (id)
 *   remove(id, email)       -> Promise<void>
 *   onChange(callback)      -> unsubscribe fn     called when data changes
 *   dispose()               -> void               stop listening (sign-out)
 */

import { LocalStore } from "./local-store.js";

export { NOTE_MAX, BLOCKS_MAX, validateEntry } from "./validate.js";

/** Pick the store. Later: return new SupabaseStore(config) when configured. */
export function createStore() {
  return new LocalStore();
}
