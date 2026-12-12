# Site audit — NextGen Cricket Academy

Audit conducted 2026-12-11.

---

## Issue table

| ID | Severity | File / Page | What is wrong | How proved | Status |
|---|---|---|---|---|---|
| A-01 | Critical | `client.server.ts` + all server functions | `SUPABASE_SERVICE_ROLE_KEY` not set in Cloudflare Worker — every form (book trial, enrol, shop checkout, all admin ops) throws and fails | Read code; env not in wrangler.json and no `wrangler secret put` instructions existed | **Must fix** — run `wrangler secret put` (see DEPLOY.md §3) |
| A-02 | Critical | `auth-middleware.ts`, `/my` page | `process.env['SUPABASE_URL']` undefined in Worker — auth middleware throws, `/my` shows "page didn't load" | Cloudflare Runtime Variables screenshot; logs | Fixed — `patch-wrangler.mjs` injects vars; auth chain returns null instead of throwing |
| A-03 | High | `client.server.ts:41` | Error message leaks `"Connect Supabase in Lovable Cloud"` to browser when service role key is missing | Code read | Fixed in this audit — message replaced with generic "Service temporarily unavailable" |
| A-04 | High | `auth.server.ts` | Was using `adminClient()` (requires SERVICE_ROLE_KEY) for JWT validation; broke all authenticated pages | Code read | Fixed — switched to `anonClient()` |
| A-05 | Medium | No robots.txt | Search engines receive 404 for `/robots.txt`; sitemap not advertised | Manual check | Fixed — `src/routes/robots[.]txt.ts` added |
| A-06 | Medium | No `.env.example` | No documentation of required env vars; easy to misconfigure | File listing | Fixed — `.env.example` created |
| A-07 | Low | `cloud-audience.ts`, `cron-auth.ts`, `setup.ts` | Dead Lovable integration code — not imported by anything, adds bundle noise | Grep for imports | Acceptable — files are tiny server-only stubs; not worth removing now |
| A-08 | Low | `events.tsx`, `tournament.tsx` | Pages are placeholder content only | Read files | Acceptable — real content can be added later |
| A-09 | Low | `sign-in.ts` callbackURL | Reviewed for open-redirect — callbackURL values are all hardcoded relative paths in component files; `signIn` prepends `window.location.origin` so cannot redirect off-domain | Code read | No action needed |

---

## Notes

**A-01 is the only remaining live issue** — the service role key must be set in Cloudflare before any forms work. All other critical/high issues were fixed in prior or this audit session.

For the step-by-step Cloudflare/Supabase/Google configuration, see `docs/DEPLOY.md`.
