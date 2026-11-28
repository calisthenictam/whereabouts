# Whereabouts

**See who's in the office today.**

An Outlook add-in where colleagues share which days and hours they work, and whether they're on-site or remote. It opens as a side panel in Outlook on the web and the new Outlook for Windows.

> Status: **demo mode.** All screens work, but data is saved only in your own browser. Shared database (Supabase) and Microsoft sign-in come next.

## Features

- **Team** – Today by default. Everyone's hours, a badge (On-site, Remote, Hybrid or Off), a live status (*Working now*, *Away until 13:00*, *Back at 14:00*, *Starts 12:00*, *Finished*, *Not working*) and notes. People with several time blocks get a coloured timeline; tap the card for details. Switch days with the strip, the ‹ › arrows or the 📅 calendar (up to 90 days ahead), and filter by All / On-site / Remote / Off.
- **Person calendar** – tap anyone's round profile picture to see their shared schedule as a month calendar (colour per day: On-site, Remote, Hybrid, Off), tap a day for its blocks and hours, and see their upcoming time off grouped ("Jan 4 – Jan 13 · 8 days · Vacation").
- **My schedule** – pick a day, then **Working** or **Not working**.
  - Working: one or more time blocks, each **On-site**, **Remote** or **Away** (not available, e.g. an appointment). Drag the slider (15-minute steps) or type exact times like `07:52`. **Add appointment / break** splits your day in one tap (08–17 becomes 08–12, 12–13 Away, 13–17); adjust from there.
  - Not working: an optional reason ("Vacation", "Sick leave", "Day off", ...).
  - **Several days**: on Whereabouts' own calendar (📅 or the "Several days" switch), either tap the first and last day (**From – to**, weekends skipped by default) or tap separate days (**Pick days**). The same settings are saved for all of them, e.g. two weeks of vacation in one go.
  - **↩ Back to today** above the day strip jumps back when you've scrolled or picked a later day.
  - Delete asks inside the app (Outlook add-ins can't show browser pop-ups) and offers **Undo**.
  - Remote and Away blocks can have an optional note. Edit or delete your own days.
- **Notify team** – from the 📣 button for any of your upcoming days (Team screen, My schedule, or the toast after saving). Pick the day, edit the **subject** and **message**, optionally add a **picture**, then open the Outlook draft and press Send yourself. Saving never sends email.
  - **To:** everyone who has signed in to Whereabouts.
  - **Picture:** uploaded to the `notify-pictures` storage bucket (see `supabase/storage.sql`) and attached into the draft, since Outlook only attaches files from a link.
  - **One thread per day:** every email carries a small footer `Whereabouts · YYYY-MM-DD`. If that day's Whereabouts email is open in Outlook when you press Notify, the add-in creates a **Reply all** to it instead of a new email.

## Logo

The company logo lives in `assets/logo.png` (header and welcome screen) and `assets/icon-*.png` (Outlook ribbon button and add-in icons). The original file is `assets/logo.webp`. If this repository is public as a portfolio piece, consider swapping these files for a neutral icon there, since the logo is the company's trademark.

## Tech

Plain HTML, CSS and JavaScript (ES modules). No build step, so it runs as-is on GitHub Pages.

```
manifest.xml               Outlook add-in manifest (XML)
src/taskpane.html          the side panel
src/css/app.css            styles (narrow widths, light + dark)
src/js/app.js              start-up, confirm screen, tabs
src/js/identity.js         who the user is (Outlook profile; Entra sign-in later)
src/js/time.js             time and date helpers (local time zone)
src/js/day.js              a person's day: kinds, live status, timeline
src/js/notify.js           "Notify team" email draft
src/js/views/team.js       Team screen
src/js/views/my-schedule.js  My schedule screen
src/js/views/day-strip.js    day picker (strip, arrows, calendar)
src/js/views/notify-sheet.js Notify team sheet (message + picture)
src/js/store/validate.js     entry rules (shared by all stores)
src/js/store/store.js      data store interface + validation
src/js/store/local-store.js  demo store (browser storage)
supabase/schema.sql        database table + row-level security (for later)
tools/serve.ps1            local preview server, no installs needed
```

## Try it locally

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Open http://localhost:8080/src/taskpane.html and make the browser window narrow.

## Coming next

1. Microsoft sign-in (Entra app registration) so the database can trust who you are.
2. Supabase project + `supabase/schema.sql`, and a `supabase-store.js` that replaces the demo store.
3. GitHub repo + GitHub Pages, then sideload `manifest.xml` in Outlook.
4. Full setup guide, user guide for colleagues, and a note for IT.
