import type { MetadataRoute } from "next";
import { generateSitemapEntries } from "@lololabs/easyblocks-core";
import { postsCollection } from "@/data/posts";
import { easyblocksConfig } from "@/easyblocks/easyblocks.config";
import { readServerSiteState } from "@/easyblocks/siteStore";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { siteSettings, pages } = await readServerSiteState();

  const entries = await generateSitemapEntries({
    siteSettings,
    pages,
    collections: {
      posts: postsCollection,
    },
    locales: easyblocksConfig.locales,
    basePath: "/site",
  });

  return entries.map((entry) => ({
    url: entry.url,
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
    ...(entry.changeFrequency
      ? { changeFrequency: entry.changeFrequency }
      : {}),
    ...(entry.priority !== undefined ? { priority: entry.priority } : {}),
    ...(entry.alternates ? { alternates: entry.alternates } : {}),
  }));
}
