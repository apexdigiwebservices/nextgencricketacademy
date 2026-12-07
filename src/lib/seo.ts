import { ACADEMY } from "@/lib/academy-config";

const SITE_URL = ACADEMY.siteUrl;

export function pageHead(title: string, description: string, path = "") {
  const url = SITE_URL && path ? `${SITE_URL}${path}` : "";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      ...(url ? [{ property: "og:url", content: url }] : []),
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: url ? [{ rel: "canonical" as const, href: url }] : [],
  };
}
