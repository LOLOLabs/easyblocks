import type { Locale } from "../locales";
import type {
  DynamicCollectionItem,
  PageRecord,
  PageSeoConfig,
  ResolvedPageSeo,
  SiteSettings,
} from "../site/types";

export interface ResolvePageSeoArgs {
  siteSettings: SiteSettings;
  page?: PageRecord | null;
  locale: string;
  locales?: Locale[];
  pathname: string;
  dynamicItem?: DynamicCollectionItem | null;
  basePath?: string;
  forceNoIndex?: boolean;
}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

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
  const withoutHashOrQuery = rawPath.split(/[?#]/)[0] || "/";
  const collapsed = withoutHashOrQuery.trim().replace(/\/+/g, "/");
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

  let fullPath: string;
  if (cleanBasePath) {
    fullPath =
      cleanPath === "/" ? cleanBasePath : `${cleanBasePath}${cleanPath}`;
  } else {
    fullPath = cleanPath;
  }

  if (!cleanSiteUrl) {
    return fullPath;
  }

  return `${cleanSiteUrl}${fullPath}`;
}

function ensureAbsoluteUrl(url: string, siteUrl: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  const cleanSiteUrl = normalizeSiteUrl(siteUrl);
  if (!cleanSiteUrl) return trimmed;
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${cleanSiteUrl}${normalized}`;
}

function getByPath(source: Record<string, any>, path: string): unknown {
  const segments = path
    .split(".")
    .map((s) => s.trim())
    .filter(Boolean);
  let current: any = source;

  for (const segment of segments) {
    if (UNSAFE_KEYS.has(segment)) return undefined;
    if (current === null || current === undefined) return undefined;
    if (typeof current !== "object") return undefined;
    if (!Object.prototype.hasOwnProperty.call(current, segment))
      return undefined;
    current = current[segment];
  }

  return current;
}

function resolveExpressionValue(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return null;
}

function collapseWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

/**
 * Interpolates `{{path.to.value}}` placeholders and `||` fallback chains
 * (e.g. `{{post.seoTitle || post.title || site.name}}`).
 * Missing keys resolve to empty strings and whitespace is collapsed.
 */
export function interpolateSeoTemplate(
  template: string,
  context: Record<string, any>
): string {
  if (!template) return "";

  const replaced = template.replace(/\{\{([^}]+)\}\}/g, (_match, rawExpr) => {
    const candidates = String(rawExpr)
      .split("||")
      .map((part) => part.trim())
      .filter(Boolean);

    for (const candidate of candidates) {
      const value = getByPath(context, candidate);
      const resolved = resolveExpressionValue(value);
      if (resolved !== null) {
        return resolved;
      }
    }

    return "";
  });

  return collapseWhitespace(replaced);
}

function pickFirstNonEmpty(
  values: Array<string | undefined | null>
): string | undefined {
  for (const value of values) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return undefined;
}

function buildDynamicEntityContext(
  dynamicItem: DynamicCollectionItem
): Record<string, any> {
  const flattened: Record<string, any> = {};

  if (dynamicItem.data && typeof dynamicItem.data === "object") {
    for (const [key, entry] of Object.entries(dynamicItem.data)) {
      if (UNSAFE_KEYS.has(key)) continue;
      if (entry && typeof entry === "object" && "value" in entry) {
        flattened[key] = entry.value;
      } else {
        flattened[key] = entry;
      }
    }
  }

  return {
    id: dynamicItem.id,
    slug: dynamicItem.slug,
    label: dynamicItem.label,
    updatedAt: dynamicItem.updatedAt,
    ...flattened,
    ...(dynamicItem.seo?.title ? { seoTitle: dynamicItem.seo.title } : {}),
    ...(dynamicItem.seo?.description
      ? { seoDescription: dynamicItem.seo.description }
      : {}),
    ...(dynamicItem.seo?.image ? { seoImage: dynamicItem.seo.image } : {}),
    seo: dynamicItem.seo ?? {},
    data: dynamicItem.data ?? {},
  };
}

function applyTitleTemplate(args: {
  rawTitle: string;
  siteName: string;
  titleTemplate?: string;
  disableTitleTemplate?: boolean;
  isHome: boolean;
  templateContext: Record<string, any>;
}): string {
  const {
    rawTitle,
    siteName,
    titleTemplate,
    disableTitleTemplate,
    isHome,
    templateContext,
  } = args;

  if (!rawTitle) return siteName;
  if (disableTitleTemplate || isHome || !siteName) return rawTitle;
  if (rawTitle.toLowerCase().includes(siteName.toLowerCase())) {
    return rawTitle;
  }

  const template = titleTemplate?.trim() || `%s | ${siteName}`;
  const withToken = template
    .replace(/%s/g, rawTitle)
    .replace(/\{\{\s*title\s*\}\}/g, rawTitle);

  return interpolateSeoTemplate(withToken, {
    ...templateContext,
    title: rawTitle,
  });
}

function buildLocalizedAlternates(args: {
  siteUrl: string;
  basePath: string;
  pathname: string;
  page?: PageRecord | null;
  locales?: Locale[];
}): Record<string, string> {
  const { siteUrl, basePath, pathname, page, locales } = args;
  const languages: Record<string, string> = {};

  if (!locales || locales.length === 0) {
    return languages;
  }

  const defaultLocale = locales.find((l) => l.isDefault) ?? locales[0];

  for (const loc of locales) {
    const explicitLocalizedPath = page?.localizedPaths?.[loc.code];
    let targetPath: string;

    if (explicitLocalizedPath) {
      targetPath = explicitLocalizedPath;
    } else if (
      loc.isDefault ||
      locales.length === 1 ||
      pathname === `/${loc.code}` ||
      pathname.startsWith(`/${loc.code}/`)
    ) {
      targetPath = pathname;
    } else {
      targetPath =
        pathname === "/" ? `/${loc.code}` : `/${loc.code}${pathname}`;
    }

    languages[loc.code] = buildAbsoluteUrl(siteUrl, basePath, targetPath);
  }

  if (defaultLocale && languages[defaultLocale.code]) {
    languages["x-default"] = languages[defaultLocale.code];
  }

  return languages;
}

function mergePageSeo(
  base?: PageSeoConfig,
  override?: Partial<PageSeoConfig>
): PageSeoConfig {
  if (!base && !override) return {};
  return {
    ...base,
    ...override,
    robots: {
      ...base?.robots,
      ...override?.robots,
    },
    openGraph: {
      ...base?.openGraph,
      ...override?.openGraph,
    },
    twitter: {
      ...base?.twitter,
      ...override?.twitter,
    },
    sitemap: {
      ...base?.sitemap,
      ...override?.sitemap,
    },
    structuredData: {
      ...base?.structuredData,
      ...override?.structuredData,
    },
  };
}

function buildRobots(args: {
  robotsConfig?: PageSeoConfig["robots"];
  forceNoIndex: boolean;
}): ResolvedPageSeo["robots"] {
  const { robotsConfig, forceNoIndex } = args;
  const index = forceNoIndex ? false : robotsConfig?.index !== false;
  const follow = forceNoIndex ? true : robotsConfig?.follow !== false;
  const maxImagePreview =
    robotsConfig?.maxImagePreview ?? (index ? "large" : undefined);

  const directives: string[] = [
    index ? "index" : "noindex",
    follow ? "follow" : "nofollow",
  ];

  if (robotsConfig?.noarchive) directives.push("noarchive");
  if (robotsConfig?.nosnippet) directives.push("nosnippet");
  if (maxImagePreview) {
    directives.push(`max-image-preview:${maxImagePreview}`);
  }
  if (typeof robotsConfig?.maxSnippet === "number") {
    directives.push(`max-snippet:${robotsConfig.maxSnippet}`);
  }
  if (typeof robotsConfig?.maxVideoPreview === "number") {
    directives.push(`max-video-preview:${robotsConfig.maxVideoPreview}`);
  }

  return {
    index,
    follow,
    ...(robotsConfig?.noarchive !== undefined
      ? { noarchive: robotsConfig.noarchive }
      : {}),
    ...(robotsConfig?.nosnippet !== undefined
      ? { nosnippet: robotsConfig.nosnippet }
      : {}),
    ...(maxImagePreview ? { maxImagePreview } : {}),
    ...(typeof robotsConfig?.maxSnippet === "number"
      ? { maxSnippet: robotsConfig.maxSnippet }
      : {}),
    ...(typeof robotsConfig?.maxVideoPreview === "number"
      ? { maxVideoPreview: robotsConfig.maxVideoPreview }
      : {}),
    content: directives.join(", "),
  };
}

/**
 * Resolves full page SEO metadata using a 4-tier cascade:
 * `siteSettings.seo` -> `page.seo` -> `page.localizedSeo[locale]` -> `dynamicItem.seo` / `dynamicConfig.seoTemplates`.
 */
export function resolvePageSeo(args: ResolvePageSeoArgs): ResolvedPageSeo {
  const {
    siteSettings,
    page,
    locale,
    locales,
    pathname,
    dynamicItem,
    basePath = "",
    forceNoIndex = false,
  } = args;

  const siteSeo = siteSettings.seo;
  const siteName = siteSeo.siteName || siteSettings.siteName || "";
  const siteUrl = normalizeSiteUrl(siteSeo.siteUrl || siteSettings.siteUrl);
  const normalizedPathname = normalizePath(pathname);
  const isHome = normalizedPathname === "/";

  // Build template interpolation context
  const templateContext: Record<string, any> = {
    site: {
      name: siteName,
      url: siteUrl,
      description: siteSeo.defaultDescription ?? "",
    },
    page: {
      title: page?.title ?? "",
      slug: page?.slug ?? "",
      path: normalizedPathname,
    },
  };

  if (dynamicItem) {
    const entityContext = buildDynamicEntityContext(dynamicItem);
    const rootParamProp = page?.dynamicConfig?.rootParamProp || "item";
    if (!UNSAFE_KEYS.has(rootParamProp)) {
      templateContext[rootParamProp] = entityContext;
    }
    templateContext.item = entityContext;
    templateContext.entity = entityContext;
  }

  // Merge tier 2 (page.seo) and tier 3 (page.localizedSeo[locale])
  const localizedOverride = page?.localizedSeo?.[locale];
  const mergedPageSeo = mergePageSeo(page?.seo, localizedOverride);
  const dynamicTemplates = page?.dynamicConfig?.seoTemplates;
  const itemSeo = dynamicItem?.seo;

  // Interpolate helper
  const interp = (val?: string | null): string | undefined => {
    if (!val) return undefined;
    const result = interpolateSeoTemplate(val, templateContext);
    return result.length > 0 ? result : undefined;
  };

  // Tier 4 (dynamicItem.seo -> dynamicConfig.seoTemplates) -> Tier 3 -> Tier 2 -> Tier 1
  const rawTitle =
    pickFirstNonEmpty([
      interp(itemSeo?.title),
      interp(dynamicTemplates?.title),
      interp(localizedOverride?.title),
      interp(page?.seo?.title),
      interp(dynamicItem?.label),
      interp(page?.title),
      interp(siteSeo.defaultTitle),
      siteName,
    ]) ?? "";

  const title = applyTitleTemplate({
    rawTitle,
    siteName,
    titleTemplate: siteSeo.titleTemplate,
    disableTitleTemplate: mergedPageSeo.disableTitleTemplate,
    isHome,
    templateContext,
  });

  const description =
    pickFirstNonEmpty([
      interp(itemSeo?.description),
      interp(dynamicTemplates?.description),
      interp(localizedOverride?.description),
      interp(page?.seo?.description),
      interp(siteSeo.defaultDescription),
    ]) ?? "";

  const resolvedOgImageRaw = pickFirstNonEmpty([
    interp(itemSeo?.image),
    interp(dynamicTemplates?.ogImage),
    interp(localizedOverride?.openGraph?.image),
    interp(page?.seo?.openGraph?.image),
    interp(siteSeo.defaultOgImage),
  ]);
  const ogImage = resolvedOgImageRaw
    ? ensureAbsoluteUrl(resolvedOgImageRaw, siteUrl)
    : undefined;

  const canonicalUrl = mergedPageSeo.canonicalUrl?.trim()
    ? ensureAbsoluteUrl(mergedPageSeo.canonicalUrl, siteUrl)
    : buildAbsoluteUrl(siteUrl, basePath, normalizedPathname);

  const shouldForceNoIndex =
    forceNoIndex || page?.kind === "system" || page?.status === "draft";
  const robots = buildRobots({
    robotsConfig: mergedPageSeo.robots,
    forceNoIndex: shouldForceNoIndex,
  });

  const keywords = Array.isArray(mergedPageSeo.keywords)
    ? mergedPageSeo.keywords.map((k) => k.trim()).filter((k) => k.length > 0)
    : [];

  const ogConfig = mergedPageSeo.openGraph;
  const ogTitle =
    pickFirstNonEmpty([interp(ogConfig?.title), rawTitle, title]) ?? "";
  const ogDescription =
    pickFirstNonEmpty([interp(ogConfig?.description), description]) ?? "";
  const ogType = itemSeo?.type ?? ogConfig?.type ?? "website";
  const ogImageAlt = pickFirstNonEmpty([
    interp(itemSeo?.imageAlt),
    interp(ogConfig?.imageAlt),
  ]);
  const publishedTime = itemSeo?.publishedTime ?? ogConfig?.publishedTime;
  const modifiedTime =
    itemSeo?.modifiedTime ?? ogConfig?.modifiedTime ?? dynamicItem?.updatedAt;
  const authors = itemSeo?.author
    ? [itemSeo.author]
    : ogConfig?.authors && ogConfig.authors.length > 0
    ? ogConfig.authors
    : undefined;
  const section = itemSeo?.section ?? ogConfig?.section;
  const tags =
    itemSeo?.tags && itemSeo.tags.length > 0
      ? itemSeo.tags
      : ogConfig?.tags && ogConfig.tags.length > 0
      ? ogConfig.tags
      : undefined;

  const twitterConfig = mergedPageSeo.twitter;
  const twitterImageRaw = pickFirstNonEmpty([
    interp(twitterConfig?.image),
    ogImage,
  ]);
  const twitterImage = twitterImageRaw
    ? ensureAbsoluteUrl(twitterImageRaw, siteUrl)
    : undefined;
  const twitterCard =
    twitterConfig?.card ?? (twitterImage ? "summary_large_image" : "summary");
  const twitterTitle =
    pickFirstNonEmpty([interp(twitterConfig?.title), ogTitle]) ?? "";
  const twitterDescription =
    pickFirstNonEmpty([interp(twitterConfig?.description), ogDescription]) ??
    "";
  const twitterSite = pickFirstNonEmpty([
    twitterConfig?.site,
    siteSeo.twitterHandle,
  ]);
  const twitterCreator = pickFirstNonEmpty([twitterConfig?.creator]);

  const alternateLanguages = buildLocalizedAlternates({
    siteUrl,
    basePath,
    pathname: normalizedPathname,
    page,
    locales,
  });

  const faviconUrl = siteSeo.faviconUrl
    ? ensureAbsoluteUrl(siteSeo.faviconUrl, siteUrl)
    : undefined;

  const hasVerification =
    siteSeo.verification &&
    Boolean(
      siteSeo.verification.google ||
        siteSeo.verification.bing ||
        siteSeo.verification.yandex
    );

  return {
    title,
    rawTitle,
    description,
    canonicalUrl,
    keywords,
    robots,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName,
      type: ogType,
      locale,
      ...(ogImage ? { image: ogImage } : {}),
      ...(ogImageAlt ? { imageAlt: ogImageAlt } : {}),
      ...(ogConfig?.imageWidth !== undefined
        ? { imageWidth: ogConfig.imageWidth }
        : {}),
      ...(ogConfig?.imageHeight !== undefined
        ? { imageHeight: ogConfig.imageHeight }
        : {}),
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      ...(authors ? { authors } : {}),
      ...(section ? { section } : {}),
      ...(tags ? { tags } : {}),
    },
    twitter: {
      card: twitterCard,
      title: twitterTitle,
      description: twitterDescription,
      ...(twitterImage ? { image: twitterImage } : {}),
      ...(twitterCreator ? { creator: twitterCreator } : {}),
      ...(twitterSite ? { site: twitterSite } : {}),
    },
    alternates: {
      canonical: canonicalUrl,
      languages: alternateLanguages,
    },
    ...(faviconUrl ? { faviconUrl } : {}),
    ...(hasVerification ? { verification: { ...siteSeo.verification } } : {}),
  };
}

/**
 * Converts a `ResolvedPageSeo` object into a plain object matching the
 * Next.js App Router `Metadata` shape without importing `next`.
 */
export function toNextMetadata(seo: ResolvedPageSeo): Record<string, any> {
  const hasLanguages = Object.keys(seo.alternates.languages).length > 0;

  const ogImageEntry = seo.openGraph.image
    ? [
        {
          url: seo.openGraph.image,
          ...(seo.openGraph.imageAlt ? { alt: seo.openGraph.imageAlt } : {}),
          ...(seo.openGraph.imageWidth !== undefined
            ? { width: seo.openGraph.imageWidth }
            : {}),
          ...(seo.openGraph.imageHeight !== undefined
            ? { height: seo.openGraph.imageHeight }
            : {}),
        },
      ]
    : undefined;

  const verification = seo.verification
    ? {
        ...(seo.verification.google ? { google: seo.verification.google } : {}),
        ...(seo.verification.yandex ? { yandex: seo.verification.yandex } : {}),
        ...(seo.verification.bing
          ? { other: { "msvalidate.01": seo.verification.bing } }
          : {}),
      }
    : undefined;

  return {
    title: { absolute: seo.title },
    description: seo.description || undefined,
    ...(seo.keywords.length > 0 ? { keywords: seo.keywords } : {}),
    alternates: {
      canonical: seo.alternates.canonical,
      ...(hasLanguages ? { languages: seo.alternates.languages } : {}),
    },
    robots: {
      index: seo.robots.index,
      follow: seo.robots.follow,
      ...(seo.robots.noarchive !== undefined
        ? { noarchive: seo.robots.noarchive }
        : {}),
      ...(seo.robots.nosnippet !== undefined
        ? { nosnippet: seo.robots.nosnippet }
        : {}),
      googleBot: {
        index: seo.robots.index,
        follow: seo.robots.follow,
        ...(seo.robots.maxImagePreview
          ? { "max-image-preview": seo.robots.maxImagePreview }
          : {}),
        ...(seo.robots.maxSnippet !== undefined
          ? { "max-snippet": seo.robots.maxSnippet }
          : {}),
        ...(seo.robots.maxVideoPreview !== undefined
          ? { "max-video-preview": seo.robots.maxVideoPreview }
          : {}),
      },
    },
    openGraph: {
      type: seo.openGraph.type,
      title: seo.openGraph.title,
      description: seo.openGraph.description,
      url: seo.openGraph.url,
      siteName: seo.openGraph.siteName,
      locale: seo.openGraph.locale,
      ...(ogImageEntry ? { images: ogImageEntry } : {}),
      ...(seo.openGraph.publishedTime
        ? { publishedTime: seo.openGraph.publishedTime }
        : {}),
      ...(seo.openGraph.modifiedTime
        ? { modifiedTime: seo.openGraph.modifiedTime }
        : {}),
      ...(seo.openGraph.authors ? { authors: seo.openGraph.authors } : {}),
      ...(seo.openGraph.section ? { section: seo.openGraph.section } : {}),
      ...(seo.openGraph.tags ? { tags: seo.openGraph.tags } : {}),
    },
    twitter: {
      card: seo.twitter.card,
      title: seo.twitter.title,
      description: seo.twitter.description,
      ...(seo.twitter.image ? { images: [seo.twitter.image] } : {}),
      ...(seo.twitter.creator ? { creator: seo.twitter.creator } : {}),
      ...(seo.twitter.site ? { site: seo.twitter.site } : {}),
    },
    ...(seo.faviconUrl ? { icons: { icon: seo.faviconUrl } } : {}),
    ...(verification && Object.keys(verification).length > 0
      ? { verification }
      : {}),
  };
}
