import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/sell", "/account", "/sign-in", "/sign-up", "/api"],
    },
  };
}
