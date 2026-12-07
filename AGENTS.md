<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Sign-in uses Lovable Auth (managed_oidc); never supabase.auth. Why: Cloud data requests carry the Lovable token for RLS.
- Admin access = `admin` row in `user_roles`, checked via `has_role` in RLS and server functions. Why: roles off the profile prevent self-escalation.
- Fee maths lives only in `src/lib/fees.ts` (tested in `src/test/fees.test.ts`). Why: one source for due dates on My Page and admin.
- Coach UPI ID and WhatsApp number live in `src/lib/academy-config.ts`. Why: one place to change payment details.
- Trial bookings insert server-side with the service-role client; anon has no table access. Why: visitors must never read bookings.

- Student date integrity is enforced by the database insert/update trigger, not client payloads. Why: direct student inserts must not invent joining or payment dates.
- Trial phone limits and duplicate checks run in a database trigger under a per-phone transaction lock; the public server function discards honeypots. Why: stateless servers and concurrent requests must not bypass abuse controls.
- Sitemap URLs derive from required staticData.sitemap route decisions. Why: private pages stay excluded and new pages must explicitly opt in.
- Enrollment is an explicit "Enroll now" action creating the students row; sign-in never creates it. `enrollment_seen` is admin-only via the protect trigger. Why: fee clock must start only on consented enrollment.
