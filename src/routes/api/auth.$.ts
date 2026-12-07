import { createFileRoute } from "@tanstack/react-router";

// Lovable Auth OIDC callbacks — not used with Supabase OAuth.
// Supabase redirects directly to the callbackURL specified in signInWithOAuth.
export const Route = createFileRoute("/api/auth/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: () => new Response(null, { status: 302, headers: { Location: "/" } }),
      POST: () => new Response(null, { status: 302, headers: { Location: "/" } }),
    },
  },
});
