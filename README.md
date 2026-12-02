# Whereabouts

**See who's in the office today.**

An Outlook add-in where colleagues share which days and hours they work, and whether they're on-site, remote, away for a while, or not working. It opens as a side panel in Outlook on the web and the new Outlook for Windows.

▶️ **[Try the live demo](https://calisthenictam.github.io/whereabouts/)** (no sign-in, fictional colleagues, data stays in your browser)
🎬 **[1-minute video](https://youtu.be/ZdXLUL23Qao)** · 📄 **[Project story and screenshots](https://github.com/calisthenictam/whereabouts-showcase)**

## Features

- **Team:** today by default, any day up to 90 days ahead. Everyone's hours, a badge (On-site, Remote, Hybrid, Off), a live status that follows the clock (*Working now*, *Away until 13:00*, *Back at 14:00*, *Starts 12:00*, *Finished*, *Not working*) and notes. Split days get a coloured timeline. Filter by All / On-site / Remote / Off. You're always at the top.
- **Person calendar:** tap anyone's picture to see their month, the blocks and hours per day, and their upcoming time off.
- **My schedule:** Working or Not working per day. Split a day into **On-site**, **Remote** and **Away** time blocks (break, appointment…) with hour and minute fields; hours add up automatically. Pick **several days at once** (from – to, weekends skipped, or separate days). Edit, delete with **Undo**.
- **Notify team about my availability:** opens a normal Outlook draft to everyone on Whereabouts, with an editable subject, an optional message and picture. Saving never sends email; you press Send yourself.
- **English dates** everywhere, light and dark mode, built for narrow side panels.

## How it works

| Part | Technology |
|---|---|
| Add-in | Outlook task pane, Office.js, vanilla JavaScript (ES modules), HTML, CSS |
| Sign-in | Microsoft Entra ID through Supabase Auth, in an Office dialog (OAuth 2.0 + PKCE) |
| Data | Supabase PostgreSQL with Row Level Security (read when signed in, change only your own rows), Realtime, Storage for email pictures |
| Build | esbuild (bundled, minified); config from environment variables, no secrets in the repo |
| Hosting | Cloudflare Pages for the real add-in; GitHub Pages (`gh-pages` branch) for the demo |

Without Supabase settings the app runs in **demo mode** with sample colleagues and browser storage. That's what the live demo is.

```
manifest.xml                 Outlook add-in manifest (template, URLs filled in by the build)
build.mjs                    production build into dist/
src/taskpane.html            the side panel
src/auth.html                sign-in dialog page
src/css/app.css              styles
src/js/app.js                start-up, sign-in / confirm screens, tabs
src/js/cloud/                Supabase client, Microsoft sign-in, shared data store
src/js/store/                demo store (browser storage) and entry validation
src/js/views/                Team, My schedule, calendars, Notify sheet
src/js/day.js, time.js       statuses, timelines, totals, date helpers
supabase/schema.sql          table, Row Level Security, grants, realtime
supabase/storage.sql         picture bucket and its policies
demo/index.html              landing page for the GitHub Pages demo
tools/serve.ps1              local preview server (Windows, no installs)
```

## Run it locally

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Then open http://localhost:8080/src/taskpane.html on the same computer and make the window narrow. It runs in demo mode.

## Set up your own copy

1. **Supabase:** create a project and run `supabase/schema.sql` and `supabase/storage.sql` in the SQL editor.
2. **Microsoft Entra:** register an app with the Supabase callback URL as a Web redirect, then enable the Azure provider in Supabase Auth.
3. **Hosting:** deploy with `npm run build` (output `dist/`), setting `PUBLIC_BASE_URL`, `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the publishable key only, see `.env.example`). The build refuses secret keys.
4. **Outlook:** add `dist/manifest.xml` under *Get add-ins → My add-ins → Add a custom add-in → Add from file*.

## License

[MIT](LICENSE). The logo files in `assets/` are a company trademark and not covered by the license.
