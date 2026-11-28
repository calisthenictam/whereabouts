/**
 * Demo store: keeps entries in this browser's localStorage.
 *
 * Used until the shared database (Supabase) is connected. It seeds a few
 * sample colleagues so the team list is not empty on first open.
 * Data here is NOT shared with anyone else.
 */

import { normalizeEntry, validateEntry } from "./validate.js";
import { addDays, fromMinutes, nowMinutes, todayKey } from "../time.js";

const KEY = "whereabouts.demo.entries.v4"; // bump when the data shape or sample data changes

/**
 * Sample colleagues (fictional), rebuilt on every load.
 *
 * Today's times are placed around the current time, so whenever you open
 * the demo you see every status at once:
 *   Working now (On-site), Working now (Remote), Away until.. (appointment),
 *   Back at.. (gap), Starts.., Finished and Not working.
 */
function seed() {
  const t = todayKey();
  const n =Math.floor(nowMinutes() / 15) * 15; // now, rounded down to 15 min
  // Time relative to now, kept inside the day.
  const at = (offsetMin) => fromMinutes(Math.min(Math.max(n + offsetMin, 0), 23 * 60 + 45));
  const b = (start, end, kind, note = "") => ({ start, end, kind, note });
  const day = (id, name, email, date, blocks, off = false, note = "") => ({
    id, name, email, date, off, note, blocks, sample: true,
  });
  return [
    // Working now, on-site (green)
    day("s1", "Alex Morgan", "alex.morgan@example.com", t, [b(at(-180), at(180), "onsite")]),
    // Working now, from home (purple)
    day("s2", "Sam Rivera", "sam.rivera@example.com", t, [b(at(-120), at(240), "remote", "Home office")]),
    // At a doctor's appointment right now (amber), on-site before, home after
    day("s3", "Chris Novak", "chris.novak@example.com", t, [
      b(at(-240), at(-30), "onsite"),
      b(at(-30), at(60), "away", "Appointment"),
      b(at(60), at(240), "remote"),
    ]),
    // Short break between two blocks: "Back at .."
    day("s4", "Tom Becker", "tom.becker@example.com", t, [
      b(at(-180), at(-15), "onsite"),
      b(at(45), at(300), "onsite"),
    ]),
    // Starts later
    day("s5", "Jordan Lee", "jordan.lee@example.com", t, [b(at(120), at(480), "onsite")]),
    // Finished for today
    day("s6", "Priya Shah", "priya.shah@example.com", t, [b(at(-480), at(-60), "remote", "On the train")]),
    // Not working (red)
    day("s7", "Mia Fischer", "mia.fischer@example.com", t, [], true, "Vacation"),
    ...futureDays(t, b, day),
  ];
}

/**
 * Typical weekly patterns for the next ~2 months, so each person's
 * calendar (tap their picture) has something to show, including vacations.
 */
function futureDays(t, b, day) {
  const people = [
    // [name, email, (weekday 1-5, dayIndex) => blocks | "off:<note>" | null]
    ["Alex Morgan", "alex.morgan@example.com", (wd, i) =>
      i >= 35 && i <= 46 ? "off:Vacation" : wd === 5 ? [b("08:00", "16:00", "remote", i === 1 ? "Visiting a customer" : "")] : [b("08:00", "16:00", "onsite")]],
    ["Sam Rivera", "sam.rivera@example.com", (wd) =>
      wd === 1 || wd === 5 ? [b("09:00", "17:30", "remote", "Home office")] : [b("09:00", "17:30", "onsite")]],
    ["Chris Novak", "chris.novak@example.com", (wd, i) =>
      wd === 3 ? [b("08:00", "12:00", "onsite"), b("12:00", "13:00", "away", "Lunch"), b("13:00", "17:00", "remote")]
        : i === 9 ? [b("08:00", "10:00", "onsite"), b("10:00", "11:30", "away", "Appointment"), b("11:30", "16:30", "onsite")]
        : [b("08:00", "16:30", "onsite")]],
    ["Tom Becker", "tom.becker@example.com", (wd, i) =>
      i >= 20 && i <= 22 ? [b("07:00", "18:00", "remote", "Business trip")] : [b("07:00", "15:30", "onsite")]],
    ["Jordan Lee", "jordan.lee@example.com", (wd, i) => (i >= 50 && i <= 53 ? "off:Day off" : [b("12:00", "20:00", "onsite")])],
    ["Priya Shah", "priya.shah@example.com", (wd) => [b("06:00", "14:00", wd === 2 ? "onsite" : "remote")]],
    ["Mia Fischer", "mia.fischer@example.com", (wd, i) => (i <= 9 ? "off:Vacation" : [b("08:00", "17:00", "onsite")])],
  ];
  const out = [];
  for (let i = 1; i <= 60; i++) {
    const date = addDays(t, i);
    const wd = new Date(`${date}T12:00`).getDay(); // 0 Sun ... 6 Sat
    if (wd === 0 || wd === 6) continue;
    people.forEach(([name, email, plan], p) => {
      const result = plan(wd, i);
      if (!result) return;
      out.push(
        typeof result === "string"
          ? day(`f${p}-${i}`, name, email, date, [], true, result.slice(4))
          : day(`f${p}-${i}`, name, email, date, result)
      );
    });
  }
  return out;
}

/** Off days go last, then by start time, then by name. */
function byStart(a, b) {
  const sa = a.off ? "99" : a.blocks[0]?.start ?? "99";
  const sb = b.off ? "99" : b.blocks[0]?.start ?? "99";
  return sa.localeCompare(sb) || a.name.localeCompare(b.name);
}

export class LocalStore {
  constructor() {
    this.listeners = new Set();
    this.entries = this.load();
    // Other tabs changing the data (handy when testing two "users").
    this.onStorage = (e) => {
      if (e.key === KEY) {
        this.entries = this.load();
        this.emit();
      }
    };
    window.addEventListener("storage", this.onStorage);
  }

  /** Stop listening (used on sign-out). */
  dispose() {
    window.removeEventListener("storage", this.onStorage);
    this.listeners.clear();
  }

  /** Your own saved days from storage + freshly generated sample colleagues. */
  load() {
    let own = [];
    try {
      own = JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      /* storage blocked or corrupt: start empty */
    }
    return [...own, ...seed()];
  }

  /** Only real (non-sample) entries are stored; samples are rebuilt each load. */
  persist(entries = this.entries) {
    try {
      localStorage.setItem(KEY, JSON.stringify(entries.filter((e) => !e.sample)));
    } catch {
      /* storage blocked: keep working in memory */
    }
  }

  emit() {
    this.listeners.forEach((cb) => cb());
  }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  async listByDate(date) {
    return this.entries.filter((e) => e.date === date).sort(byStart);
  }

  async listMine(email, fromDate) {
    return this.entries
      .filter((e) => e.email === email && e.date >= fromDate)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /** Everyone who has ever shared a day: the "Notify team" recipients. */
  async listUsers() {
    return [...new Set(this.entries.map((e) => e.email))].sort();
  }

  async save(input) {
    let entry = normalizeEntry(input);
    validateEntry(entry);
    // One entry per person per day (the database has the same unique rule).
    if (!entry.id) {
      const sameDay = this.entries.find((e) => e.email === entry.email && e.date === entry.date);
      if (sameDay) entry = { ...entry, id: sameDay.id };
    }
    if (entry.id) {
      const i = this.entries.findIndex((e) => e.id === entry.id);
      // Same rule the database will enforce: you can only change your own entry.
      if (i === -1 || this.entries[i].email !== entry.email) {
        throw new Error("You can only edit your own entries.");
      }
      this.entries[i] = entry;
    } else {
      entry = { ...entry, id: crypto.randomUUID() };
      this.entries.push(entry);
    }
    this.persist();
    this.emit();
    return entry;
  }

  async remove(id, email) {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry || entry.email !== email) throw new Error("You can only delete your own entries.");
    this.entries = this.entries.filter((e) => e.id !== id);
    this.persist();
    this.emit();
  }
}
