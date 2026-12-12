import { createFileRoute } from "@tanstack/react-router";
import { ACADEMY } from "@/lib/academy-config";

export const Route = createFileRoute("/robots.txt")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: () =>
        new Response(
          `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my\nSitemap: ${ACADEMY.siteUrl}/sitemap.xml\n`,
          { headers: { "Content-Type": "text/plain", "Cache-Control": "public, max-age=86400" } },
        ),
    },
  },
});
