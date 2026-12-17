import { ACADEMY } from "@/lib/academy-config";

const SITE_URL = ACADEMY.siteUrl;
const OG_IMAGE = `${SITE_URL}/hero.jpg`;

export function pageHead(title: string, description: string, path = "") {
  const url = SITE_URL && path ? `${SITE_URL}${path}` : "";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
      ...(url ? [{ property: "og:url", content: url }] : []),
    ],
    links: url ? [{ rel: "canonical" as const, href: url }] : [],
  };
}
