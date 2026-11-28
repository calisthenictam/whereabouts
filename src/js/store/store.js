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

// Implementations:
//   store/local-store.js     demo mode (browser storage + sample colleagues)
//   cloud/supabase-store.js  shared mode (Supabase, with live updates)
// app.js picks one depending on whether Supabase is configured.

export { NOTE_MAX, BLOCKS_MAX, validateEntry } from "./validate.js";
