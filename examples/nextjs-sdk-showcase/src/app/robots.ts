import type { MetadataRoute } from "next";
import { readServerSiteState } from "@/easyblocks/siteStore";

export const dynamic = "force-dynamic";

const DEFAULT_DISALLOW_PATHS = ["/studio", "/canvas", "/preview", "/api"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { siteSettings } = await readServerSiteState();
  const robotsConfig = siteSettings.seo?.robotsTxt;
  const rawSiteUrl =
    siteSettings.seo?.siteUrl ||
    siteSettings.siteUrl ||
    "http://localhost:3000";
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");

  const allowAll = robotsConfig?.allowAll !== false;
  const disallowPaths =
    robotsConfig?.disallowPaths && robotsConfig.disallowPaths.length > 0
      ? robotsConfig.disallowPaths
      : DEFAULT_DISALLOW_PATHS;

  return {
    rules: allowAll
      ? {
          userAgent: "*",
          allow: "/",
          disallow: disallowPaths,
        }
      : {
          userAgent: "*",
          disallow: "/",
        },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
