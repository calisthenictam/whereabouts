/**
 * Shared store: schedules in Supabase, visible to every signed-in colleague.
 *
 * Same interface as LocalStore (see store/store.js), so the screens don't change.
 * Security lives in the database (Row Level Security): anyone signed in can read,
 * but only rows with your own email can be added, changed or deleted.
 * Live updates come from Supabase Realtime, so a colleague's change shows up
 * within a second without reloading.
 */

import { getClient } from "./client.js";
import { normalizeEntry, validateEntry } from "../store/validate.js";
import { compareEntries } from "../day.js";

const TABLE = "schedules";
const COLUMNS = "id, name, email, date, off, note, blocks";

/** Database row -> app entry (they're almost the same shape). */
const toEntry = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  date: row.date,
  off: row.off,
  note: row.note || "",
  blocks: Array.isArray(row.blocks) ? row.blocks : [],
});

/** Turn database errors into something a person can act on. */
function friendly(error) {
  const msg = error?.message || "";
  // 42501 = blocked by Row Level Security; PGRST116 = the update matched none of *my* rows.
  if (error?.code === "42501" || error?.code === "PGRST116" || /row-level security/i.test(msg)) {
    return new Error("You can only change your own days.");
  }
  if (error?.code === "23514") return new Error("That day couldn't be saved. Please check the times.");
  if (/JWT|token|not authenticated/i.test(msg)) return new Error("You've been signed out. Please sign in again.");
  if (/fetch|network/i.test(msg)) return new Error("No connection to the server. Check your internet and try again.");
  return new Error(msg || "Something went wrong. Please try again.");
}

export class SupabaseStore {
  /** @param {{name: string, email: string}} user the signed-in person */
  constructor(user) {
    this.user = user;
    this.db = getClient();
    this.listeners = new Set();
    this.channel = this.db
      .channel("schedules-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, () => this.emit())
      .subscribe();
  }

  emit() {
    this.listeners.forEach((cb) => cb());
  }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  async listByDate(date) {
    const { data, error } = await this.db.from(TABLE).select(COLUMNS).eq("date", date);
    if (error) throw friendly(error);
    return data.map(toEntry).sort(compareEntries);
  }

  async listMine(email, fromDate) {
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .eq("email", email)
      .gte("date", fromDate)
      .order("date");
    if (error) throw friendly(error);
    return data.map(toEntry);
  }

  /** Everyone who has shared at least one day: the "Notify team" recipients. */
  async listUsers() {
    const { data, error } = await this.db.from(TABLE).select("email").limit(5000);
    if (error) throw friendly(error);
    return [...new Set(data.map((r) => r.email))].sort();
  }

  async save(input) {
    const entry = normalizeEntry({ ...input, email: this.user.email, name: this.user.name });
    validateEntry(entry);
    const row = {
      name: entry.name,
      email: entry.email,
      date: entry.date,
      off: entry.off,
      note: entry.note,
      blocks: entry.blocks,
    };
    // Existing row: update it. New row: insert, or replace my row for that day (one per person per day).
    const query = entry.id
      ? this.db.from(TABLE).update(row).eq("id", entry.id)
      : this.db.from(TABLE).upsert(row, { onConflict: "email,date" });
    const { data, error } = await query.select(COLUMNS).single();
    if (error) throw friendly(error);
    this.emit(); // update my own screens right away (Realtime will also tell everyone else)
    return toEntry(data);
  }

  async remove(id) {
    const { error, count } = await this.db.from(TABLE).delete({ count: "exact" }).eq("id", id);
    if (error) throw friendly(error);
    if (count === 0) throw new Error("You can only delete your own days.");
    this.emit();
  }

  /**
   * Upload a picture for "Notify team" and return its link, so Outlook can attach it to the draft.
   * Stored as <my user id>/<random>.jpg in the "notify-pictures" bucket (see supabase/storage.sql).
   * @returns {Promise<{url: string, name: string}>}
   */
  async uploadPicture(blob) {
    const path = `${this.user.id}/${crypto.randomUUID()}.jpg`;
    const bucket = this.db.storage.from("notify-pictures");
    const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (error) throw friendly(error);
    return { url: bucket.getPublicUrl(path).data.publicUrl, name: "whereabouts-picture.jpg" };
  }

  /** Stop live updates (used on sign-out). */
  dispose() {
    this.db.removeChannel(this.channel);
    this.listeners.clear();
  }
}
