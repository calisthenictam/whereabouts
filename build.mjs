/**
 * Production build: bundles and minifies the add-in into dist/.
 *
 *   dist/
 *     taskpane.html   (paths rewritten for the flat layout)
 *     app.js          (all modules bundled + minified)
 *     app.css         (minified)
 *     assets/         (logo and icons)
 *     manifest.xml    (every URL pointing at PUBLIC_BASE_URL)
 *     index.html      (small landing page)
 *
 * Config comes from environment variables (Cloudflare Pages settings) or a local .env.
 * Only public values are used; see .env.example.
 */

import { build } from "esbuild";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";

/* ---------- config from env (and .env for local builds) ---------- */

if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const env = (name) => (process.env[name] || "").trim();

const baseUrl = env("PUBLIC_BASE_URL").replace(/\/+$/, "");
const supabaseUrl = env("SUPABASE_URL");
const supabaseAnonKey = env("SUPABASE_ANON_KEY");

// Guard: the service_role key must never reach the browser. Its JWT payload says role "service_role".
function looksLikeServiceRole(key) {
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    return payload.role === "service_role";
  } catch {
    return key.startsWith("sb_secret_"); // newer Supabase secret key format
  }
}
if (supabaseAnonKey && looksLikeServiceRole(supabaseAnonKey)) {
  console.error("SUPABASE_ANON_KEY is a service_role/secret key. Use the public anon key instead. Build stopped.");
  process.exit(1);
}

/* ---------- build ---------- */

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

// Two pages: the task pane (app.js) and the sign-in dialog (auth.js).
// Code they share (the Supabase library) goes into a common chunk file.
await build({
  entryPoints: { app: "src/js/app.js", auth: "src/js/auth-dialog.js" },
  bundle: true,
  splitting: true,
  minify: true,
  format: "esm",
  target: ["es2020"],
  outdir: "dist",
  chunkNames: "chunks/[name]-[hash]",
  legalComments: "none",
  define: {
    __WB_SUPABASE_URL__: JSON.stringify(supabaseUrl),
    __WB_SUPABASE_ANON_KEY__: JSON.stringify(supabaseAnonKey),
  },
});

await build({
  entryPoints: ["src/css/app.css"],
  bundle: true,
  minify: true,
  outfile: "dist/app.css",
  external: ["*.png", "*.webp"],
});

// Flat layout: fix relative paths that pointed out of src/ (the logo is referenced from app.js).
for (const file of ["dist/app.js", "dist/auth.js", ...(await readdir("dist/chunks")).map((f) => `dist/chunks/${f}`)]) {
  const js = await readFile(file, "utf8");
  if (js.includes("../assets/")) await writeFile(file, js.replaceAll("../assets/", "assets/"));
}

const html = (await readFile("src/taskpane.html", "utf8"))
  .replace("css/app.css", "app.css")
  .replace("js/app.js", "app.js")
  .replaceAll("../assets/", "assets/");
await writeFile("dist/taskpane.html", html);
await cp("src/auth.html", "dist/auth.html");

await cp("assets", "dist/assets", { recursive: true });

// Manifest: every URL points at the hosting address.
// (Cloudflare Pages serves "/taskpane" and redirects "/taskpane.html" there, so we use the short form.)
const manifest = (await readFile("manifest.xml", "utf8")).replaceAll("__BASE_URL__", baseUrl);
await writeFile("dist/manifest.xml", manifest);

await writeFile(
  "dist/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Whereabouts</title><style>body{font:16px/1.5 "Segoe UI",system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 16px;color:#1b1f24}</style></head>
<body><h1>Whereabouts</h1><p>An Outlook add-in: see who's in the office today.</p>
<p>Add it in Outlook with the manifest file your administrator gives you.</p></body></html>`
);

console.log(
  `Built dist/ (${baseUrl || "no PUBLIC_BASE_URL set: manifest URLs are empty"}; ` +
    `${supabaseUrl && supabaseAnonKey ? "shared database + Microsoft sign-in" : "demo mode"})`
);
