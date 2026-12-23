import type { Locale } from "../locales";
import type {
  DynamicCollectionDefinition,
  PageRecord,
  SiteSettings,
  SitemapEntry,
} from "../site/types";

export interface GenerateSitemapEntriesArgs {
  siteSettings: SiteSettings;
  pages: PageRecord[];
  collections?: Record<string, DynamicCollectionDefinition>;
  locales?: Locale[];
  basePath?: string;
}

export interface GenerateRobotsTxtArgs {
  siteSettings: SiteSettings;
  sitemapPath?: string;
  disallowPaths?: string[];
}

const DEFAULT_DISALLOW_PATHS = ["/studio", "/canvas", "/preview", "/api"];

function normalizeSiteUrl(siteUrl?: string): string {
  if (!siteUrl) return "";
  return siteUrl.trim().replace(/\/+$/, "");
}

function normalizeBasePath(basePath?: string): string {
  if (!basePath) return "";
  const trimmed = basePath.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function normalizePath(rawPath?: string): string {
  if (!rawPath) return "/";
  const collapsed = rawPath.trim().replace(/\/+/g, "/");
  if (!collapsed || collapsed === "/") return "/";
  const withLeadingSlash = collapsed.startsWith("/")
    ? collapsed
    : `/${collapsed}`;
  return withLeadingSlash.replace(/\/+$/, "") || "/";
}

function buildAbsoluteUrl(
  siteUrl: string,
  basePath: string,
  pathname: string
): string {
  const cleanSiteUrl = normalizeSiteUrl(siteUrl);
  const cleanBasePath = normalizeBasePath(basePath);
  const cleanPath = normalizePath(pathname);
  const fullPath = cleanBasePath
    ? cleanPath === "/"
      ? cleanBasePath
      : `${cleanBasePath}${cleanPath}`
    : cleanPath;
  return cleanSiteUrl ? `${cleanSiteUrl}${fullPath}` : fullPath;
}

function substituteRouteParam(
  patternPath: string,
  paramName: string,
  slug: string
): string {
  const encodedSlug = slug
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const catchAllOptional = new RegExp(
    `\\[\\[\\.\\.\\.${escapeRegex(paramName)}\\]\\]`,
    "g"
  );
  const catchAll = new RegExp(`\\[\\.\\.\\.${escapeRegex(paramName)}\\]`, "g");
  const single = new RegExp(`\\[${escapeRegex(paramName)}\\]`, "g");

  return patternPath
    .replace(catchAllOptional, encodedSlug)
    .replace(catchAll, encodedSlug)
    .replace(single, encodedSlug);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildLocalizedAlternates(args: {
  siteUrl: string;
  basePath: string;
  page: PageRecord;
  locales?: Locale[];
  dynamicSlug?: string;
}): Record<string, string> | undefined {
  const { siteUrl, basePath, page, locales, dynamicSlug } = args;
  if (!locales || locales.length === 0) return undefined;

  const languages: Record<string, string> = {};
  const defaultLocale = locales.find((l) => l.isDefault) ?? locales[0];
  const paramName = page.dynamicConfig?.paramName;

  for (const loc of locales) {
    const explicitLocalizedPath = page.localizedPaths?.[loc.code];
    let targetPath = explicitLocalizedPath
      ? explicitLocalizedPath
      : loc.isDefault || locales.length === 1
      ? page.path
      : page.path === "/"
      ? `/${loc.code}`
      : `/${loc.code}${
          page.path.startsWith("/") ? page.path : `/${page.path}`
        }`;

    if (dynamicSlug && paramName) {
      targetPath = substituteRouteParam(targetPath, paramName, dynamicSlug);
    }

    languages[loc.code] = buildAbsoluteUrl(siteUrl, basePath, targetPath);
  }

  if (defaultLocale && languages[defaultLocale.code]) {
    languages["x-default"] = languages[defaultLocale.code];
  }

  return languages;
}

/**
 * Generates sitemap entries for all published, indexable static and dynamic pages.
 */
export async function generateSitemapEntries(
  args: GenerateSitemapEntriesArgs
): Promise<SitemapEntry[]> {
  const { siteSettings, pages, collections, locales, basePath = "" } = args;
  const siteUrl = siteSettings.seo.siteUrl || siteSettings.siteUrl || "";
  const defaultLocale =
    locales?.find((l) => l.isDefault)?.code ?? locales?.[0]?.code;
  const entries: SitemapEntry[] = [];

  for (const page of pages) {
    if (page.status !== "published") continue;
    if (page.kind === "system") continue;
    if (page.seo?.sitemap?.include === false) continue;
    if (page.seo?.robots?.index === false) continue;

    const changeFrequency = page.seo?.sitemap?.changefreq;
    const priority = page.seo?.sitemap?.priority;

    if (page.kind === "dynamic") {
      const dynamicConfig = page.dynamicConfig;
      if (!dynamicConfig) continue;

      const collection = collections?.[dynamicConfig.collectionId];
      if (!collection) continue;

      const items = await collection.listItems({ locale: defaultLocale });

      for (const item of items) {
        if (item.published === false) continue;

        const resolvedPath = substituteRouteParam(
          page.path,
          dynamicConfig.paramName,
          item.slug
        );
        const url = buildAbsoluteUrl(siteUrl, basePath, resolvedPath);
        const languages = buildLocalizedAlternates({
          siteUrl,
          basePath,
          page,
          locales,
          dynamicSlug: item.slug,
        });

        entries.push({
          url,
          ...(item.updatedAt || page.updatedAt
            ? { lastModified: item.updatedAt || page.updatedAt }
            : {}),
          ...(changeFrequency ? { changeFrequency } : {}),
          ...(priority !== undefined ? { priority } : {}),
          ...(languages ? { alternates: { languages } } : {}),
        });
      }
    } else {
      const url = buildAbsoluteUrl(siteUrl, basePath, page.path);
      const languages = buildLocalizedAlternates({
        siteUrl,
        basePath,
        page,
        locales,
      });

      entries.push({
        url,
        ...(page.updatedAt || page.publishedAt
          ? { lastModified: page.updatedAt || page.publishedAt || undefined }
          : {}),
        ...(changeFrequency ? { changeFrequency } : {}),
        ...(priority !== undefined ? { priority } : {}),
        ...(languages ? { alternates: { languages } } : {}),
      });
    }
  }

  return entries;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Serializes sitemap entries into valid XML with `xhtml:link` hreflang alternates.
 */
export function generateSitemapXml(entries: SitemapEntry[]): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];

  for (const entry of entries) {
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(entry.url)}</loc>`);
    if (entry.lastModified) {
      lines.push(`    <lastmod>${escapeXml(entry.lastModified)}</lastmod>`);
    }
    if (entry.changeFrequency) {
      lines.push(
        `    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`
      );
    }
    if (entry.priority !== undefined) {
      lines.push(`    <priority>${entry.priority}</priority>`);
    }
    if (entry.alternates?.languages) {
      for (const [lang, href] of Object.entries(entry.alternates.languages)) {
        lines.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(
            lang
          )}" href="${escapeXml(href)}" />`
        );
      }
    }
    lines.push("  </url>");
  }

  lines.push("</urlset>");
  return lines.join("\n");
}

/**
 * Generates a `robots.txt` string respecting `siteSettings.seo.robotsTxt`.
 */
export function generateRobotsTxt(args: GenerateRobotsTxtArgs): string {
  const { siteSettings, sitemapPath = "/sitemap.xml", disallowPaths } = args;
  const robotsConfig = siteSettings.seo.robotsTxt;
  const siteUrl = normalizeSiteUrl(
    siteSettings.seo.siteUrl || siteSettings.siteUrl
  );

  const lines: string[] = ["User-agent: *"];

  if (robotsConfig?.allowAll === false) {
    lines.push("Disallow: /");
  } else {
    lines.push("Allow: /");
    const effectiveDisallows =
      robotsConfig?.disallowPaths ?? disallowPaths ?? DEFAULT_DISALLOW_PATHS;

    for (const path of effectiveDisallows) {
      const trimmed = path.trim();
      if (trimmed) {
        lines.push(`Disallow: ${trimmed}`);
      }
    }
  }

  if (robotsConfig?.customRules && robotsConfig.customRules.trim().length > 0) {
    lines.push("");
    lines.push(robotsConfig.customRules.trim());
  }

  const normalizedSitemapPath = sitemapPath.startsWith("/")
    ? sitemapPath
    : `/${sitemapPath}`;
  const absoluteSitemapUrl = siteUrl
    ? `${siteUrl}${normalizedSitemapPath}`
    : normalizedSitemapPath;

  lines.push("");
  lines.push(`Sitemap: ${absoluteSitemapUrl}`);

  return lines.join("\n");
}
