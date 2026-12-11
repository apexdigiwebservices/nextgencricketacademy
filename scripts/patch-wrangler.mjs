// Patches .output/server/wrangler.json to inject runtime env vars.
// Run after `npm run build`, before `npx wrangler deploy`.
import { readFileSync, writeFileSync } from "fs";

const path = new URL("../.output/server/wrangler.json", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");

let cfg;
try {
  cfg = JSON.parse(readFileSync(path, "utf8"));
} catch {
  console.error("Could not read", path);
  process.exit(1);
}

cfg.vars = {
  ...cfg.vars,
  SUPABASE_URL: "https://szijbhrkblmartohwzuu.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6aWpiaHJrYmxtYXJ0b2h3enV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NDkxODMsImV4cCI6MjExMjAyNTE4M30.NYToxnOZ3LK6dVgtDHeD0ddmOMHg_c4HerAwD-WGcMk",
};

writeFileSync(path, JSON.stringify(cfg, null, 2));
console.log("Patched", path);
