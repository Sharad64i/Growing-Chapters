import type { MetadataRoute } from "next";

/**
 * The marketing page is public. Authenticated workspaces, signed file routes
 * and API endpoints are never useful to a crawler.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/files", "/auth", "/access-pending"],
      },
    ],
  };
}
