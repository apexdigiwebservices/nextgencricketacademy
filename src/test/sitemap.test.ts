import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("public sitemap", () => {
  it("includes only the five requested public pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/coach", "/contact", "/events", "/privacy", "/tournament", "/trial"]);
  });
  it("uses the public origin and omits invented lastmod dates", () => {
    const xml = sitemapXML("https://nextgencricketacademy.lovable.app", [{ path: "/trial" }]);
    expect(xml).toContain("<loc>https://nextgencricketacademy.lovable.app/trial</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
});