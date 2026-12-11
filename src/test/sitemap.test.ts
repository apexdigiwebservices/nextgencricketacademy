import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("public sitemap", () => {
  it("includes all public pages including shop", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const paths = sitemapStaticPaths(router);
    expect(paths).toContain("/");
    expect(paths).toContain("/shop");
    expect(paths).toContain("/privacy");
    expect(paths).not.toContain("/admin");
    expect(paths).not.toContain("/my");
  });
  it("uses the public origin and omits invented lastmod dates", () => {
    const xml = sitemapXML("https://nextgencricketacademy.lovable.app", [{ path: "/trial" }]);
    expect(xml).toContain("<loc>https://nextgencricketacademy.lovable.app/trial</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
});