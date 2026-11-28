import type { MetadataRoute } from "next";
import { siteUrl } from "@/server/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/sell", "/account", "/auth", "/sign-in", "/sign-up", "/api"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
