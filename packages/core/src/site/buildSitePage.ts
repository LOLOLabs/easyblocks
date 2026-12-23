import { buildDocument } from "../buildDocument";
import { buildJsonLdGraph } from "../seo/jsonLd";
import { resolvePageSeo } from "../seo/resolvePageSeo";
import type { Config, ExternalData, RequestedExternalData } from "../types";
import {
  getSystemPageFolderPath,
  normalizeRoutePath,
  resolveSiteRoute,
} from "./routeMatcher";
import type {
  BuildSitePageResult,
  DynamicCollectionItem,
  LayoutRecord,
  PageRecord,
  SiteSettings,
} from "./types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  siteName: "Easyblocks Site",
  siteUrl: "",
  defaultLayoutId: null,
  homePageId: null,
  seo: {
    siteName: "Easyblocks Site",
    siteUrl: "",
    titleTemplate: "%s | Easyblocks Site",
  },
  updatedAt: new Date(0).toISOString(),
};

export function createDefaultSiteSettings(
  overrides?: Partial<SiteSettings>
): SiteSettings {
  const siteName =
    overrides?.siteName ??
    overrides?.seo?.siteName ??
    DEFAULT_SITE_SETTINGS.siteName;
  const siteUrl =
    overrides?.siteUrl ??
    overrides?.seo?.siteUrl ??
    DEFAULT_SITE_SETTINGS.siteUrl;

  return {
    ...DEFAULT_SITE_SETTINGS,
    ...overrides,
    siteName,
    siteUrl,
    seo: {
      ...DEFAULT_SITE_SETTINGS.seo,
      siteName,
      siteUrl,
      titleTemplate: `%s | ${siteName}`,
      ...overrides?.seo,
    },
    updatedAt: overrides?.updatedAt ?? new Date().toISOString(),
  };
}

export interface BuildSitePageArgs {
  pathname: string;
  config: Config;
  locale: string;
  includeDrafts?: boolean;
  basePath?: string;
  fetchExternalData?: (
    resources: RequestedExternalData,
    context: {
      locale: string;
      isLayout: boolean;
      dynamicItem?: DynamicCollectionItem | null;
    }
  ) => Promise<ExternalData>;
  fallbackSiteSettings?: Partial<SiteSettings>;
}

function normalizePathname(pathname: string): string {
  const raw = (pathname || "/").split("?")[0].split("#")[0].trim();
  if (!raw || raw === "/") {
    return "/";
  }
  const withLeading = raw.startsWith("/") ? raw : `/${raw}`;
  return withLeading.length > 1 && withLeading.endsWith("/")
    ? withLeading.slice(0, -1)
    : withLeading;
}

function joinSiteUrl(
  siteUrl: string,
  basePath: string | undefined,
  path: string
): string {
  const cleanSite = (siteUrl || "").replace(/\/+$/, "");
  const cleanBase = basePath ? normalizePathname(basePath) : "";
  const normalizedBase = cleanBase === "/" ? "" : cleanBase;
  const normalizedPath = normalizePathname(path);
  const fullPath =
    normalizedPath === "/"
      ? normalizedBase || "/"
      : `${normalizedBase}${normalizedPath}`;
  return `${cleanSite}${fullPath}`;
}

function mergeSiteSettings(
  stored: SiteSettings | null,
  fallback?: Partial<SiteSettings>
): SiteSettings {
  const base = createDefaultSiteSettings(fallback);
  if (!stored) {
    return base;
  }

  const siteName = stored.siteName || base.siteName;
  const siteUrl = stored.siteUrl || base.siteUrl;

  return {
    ...base,
    ...stored,
    siteName,
    siteUrl,
    seo: {
      ...base.seo,
      ...stored.seo,
      siteName: stored.seo?.siteName || siteName,
      siteUrl: stored.seo?.siteUrl || siteUrl,
    },
  };
}

function getAncestorFolderPathsForLayout(pathname: string): string[] {
  const normalized = normalizeRoutePath(pathname);
  if (normalized === "/") {
    return ["/"];
  }
  const segments = normalized.slice(1).split("/").filter(Boolean);
  const paths: string[] = [];
  for (let i = segments.length; i >= 1; i--) {
    paths.push("/" + segments.slice(0, i).join("/"));
  }
  paths.push("/");
  return paths;
}

export function resolveLayoutForPath(args: {
  page?: PageRecord | null;
  pathname?: string;
  layouts: LayoutRecord[];
  siteSettings?: SiteSettings | null;
}): LayoutRecord | null {
  const { page, pathname, layouts, siteSettings } = args;

  if (page?.layoutId === null) {
    return null;
  }

  if (typeof page?.layoutId === "string" && page.layoutId.length > 0) {
    return layouts.find((layout) => layout.id === page.layoutId) ?? null;
  }

  const targetPath = page
    ? page.kind === "system"
      ? getSystemPageFolderPath(page)
      : normalizeRoutePath(page.path)
    : normalizeRoutePath(pathname ?? "/");

  const ancestors = getAncestorFolderPathsForLayout(targetPath);

  for (const prefix of ancestors) {
    const scopedMatch = layouts.find((layout) => {
      if (typeof layout.scopePath === "string" && layout.scopePath.trim()) {
        return normalizeRoutePath(layout.scopePath) === prefix;
      }
      if (
        prefix === "/" &&
        (layout.id === siteSettings?.defaultLayoutId || layout.isDefault)
      ) {
        return true;
      }
      return false;
    });
    if (scopedMatch) {
      return scopedMatch;
    }
  }

  if (siteSettings?.defaultLayoutId) {
    const defaultById = layouts.find(
      (layout) => layout.id === siteSettings.defaultLayoutId
    );
    if (defaultById) {
      return defaultById;
    }
  }

  return layouts.find((layout) => layout.isDefault) ?? null;
}

function buildBreadcrumbs(args: {
  page: PageRecord | null;
  pages: PageRecord[];
  siteUrl: string;
  basePath?: string;
  locale: string;
  pathname: string;
  dynamicItem: DynamicCollectionItem | null;
  statusCode: number;
}): Array<{ name: string; url: string }> {
  const {
    page,
    pages,
    siteUrl,
    basePath,
    locale,
    pathname,
    dynamicItem,
    statusCode,
  } = args;

  if (!page || statusCode !== 200) {
    return [];
  }

  const pagesById = new Map<string, PageRecord>();
  for (const candidate of pages) {
    pagesById.set(candidate.id, candidate);
  }

  const chain: PageRecord[] = [];
  const visited = new Set<string>([page.id]);
  let currentParentId = page.parentPageId ?? null;

  while (currentParentId && !visited.has(currentParentId)) {
    const parent = pagesById.get(currentParentId);
    if (!parent) {
      break;
    }
    visited.add(parent.id);
    chain.unshift(parent);
    currentParentId = parent.parentPageId ?? null;
  }

  const breadcrumbs: Array<{ name: string; url: string }> = chain.map(
    (ancestor) => {
      const ancestorPath = ancestor.localizedPaths?.[locale] ?? ancestor.path;
      return {
        name: ancestor.title,
        url: joinSiteUrl(siteUrl, basePath, ancestorPath),
      };
    }
  );

  if (dynamicItem) {
    breadcrumbs.push({
      name: dynamicItem.label || dynamicItem.seo?.title || dynamicItem.slug,
      url: joinSiteUrl(siteUrl, basePath, pathname),
    });
  } else {
    const pagePath = page.localizedPaths?.[locale] ?? page.path ?? pathname;
    breadcrumbs.push({
      name: page.title,
      url: joinSiteUrl(siteUrl, basePath, pagePath),
    });
  }

  return breadcrumbs;
}

export async function buildSitePage(
  args: BuildSitePageArgs
): Promise<BuildSitePageResult> {
  const {
    pathname,
    config,
    locale,
    includeDrafts,
    basePath,
    fetchExternalData,
    fallbackSiteSettings,
  } = args;

  const [pages, layouts, redirects, storedSiteSettings] = await Promise.all([
    config.backend.pages ? config.backend.pages.list() : Promise.resolve([]),
    config.backend.layouts
      ? config.backend.layouts.list()
      : Promise.resolve([]),
    config.backend.redirects
      ? config.backend.redirects.list()
      : Promise.resolve([]),
    config.backend.siteSettings
      ? config.backend.siteSettings.get()
      : Promise.resolve(null),
  ]);

  const siteSettings = mergeSiteSettings(
    storedSiteSettings,
    fallbackSiteSettings
  );
  const normalizedPathname = normalizePathname(pathname);

  const route = await resolveSiteRoute({
    pathname: normalizedPathname,
    pages,
    redirects,
    collections: config.collections,
    locale,
    includeDrafts,
  });

  if (route.type === "redirect") {
    const seo = resolvePageSeo({
      siteSettings,
      page: null,
      locale,
      locales: config.locales,
      pathname: normalizedPathname,
      dynamicItem: null,
      basePath,
      forceNoIndex: true,
    });

    return {
      statusCode: route.statusCode,
      redirect: route.redirect,
      page: null,
      layout: null,
      params: {},
      dynamicItem: null,
      renderablePage: null,
      renderableLayout: null,
      pageExternalData: {},
      layoutExternalData: {},
      requestedPageExternalData: {},
      requestedLayoutExternalData: {},
      seo,
      jsonLd: [],
      siteSettings,
    };
  }

  const targetPage = route.page;
  const statusCode = route.type === "not-found" ? 404 : 200;
  const dynamicItem = route.type === "page" ? route.dynamicItem ?? null : null;
  const params = route.type === "page" ? route.params : {};
  const layout = resolveLayoutForPath({
    page: targetPage,
    pathname: normalizedPathname,
    layouts,
    siteSettings,
  });

  let renderablePage: BuildSitePageResult["renderablePage"] = null;
  let requestedPageExternalData: RequestedExternalData = {};
  const pageExternalData: ExternalData = {};

  if (targetPage) {
    const pageResult = await buildDocument({
      documentId: targetPage.documentId,
      config,
      locale,
    });

    renderablePage = pageResult.renderableDocument;
    requestedPageExternalData = pageResult.externalData;

    const rootParamProp = targetPage.dynamicConfig?.rootParamProp;
    const rootParamKey =
      route.type === "page" && dynamicItem && rootParamProp
        ? rootParamProp.startsWith("$.")
          ? rootParamProp
          : `$.${rootParamProp}`
        : null;

    if (rootParamKey && dynamicItem) {
      pageExternalData[rootParamKey] = {
        type: "object",
        value: dynamicItem.data,
      };
    }

    if (fetchExternalData) {
      const resourcesToFetch: RequestedExternalData = {};
      for (const [key, value] of Object.entries(requestedPageExternalData)) {
        if (rootParamKey && key === rootParamKey) {
          continue;
        }
        resourcesToFetch[key] = value;
      }

      if (Object.keys(resourcesToFetch).length > 0) {
        const fetched = await fetchExternalData(resourcesToFetch, {
          locale,
          isLayout: false,
          dynamicItem,
        });
        Object.assign(pageExternalData, fetched);
        if (rootParamKey && dynamicItem) {
          pageExternalData[rootParamKey] = {
            type: "object",
            value: dynamicItem.data,
          };
        }
      }
    }
  }

  let renderableLayout: BuildSitePageResult["renderableLayout"] = null;
  let requestedLayoutExternalData: RequestedExternalData = {};
  let layoutExternalData: ExternalData = {};

  if (layout) {
    const layoutResult = await buildDocument({
      documentId: layout.documentId,
      config,
      locale,
    });

    renderableLayout = layoutResult.renderableDocument;
    requestedLayoutExternalData = layoutResult.externalData;

    if (
      fetchExternalData &&
      Object.keys(requestedLayoutExternalData).length > 0
    ) {
      layoutExternalData = await fetchExternalData(
        requestedLayoutExternalData,
        {
          locale,
          isLayout: true,
          dynamicItem,
        }
      );
    }
  }

  const breadcrumbs = buildBreadcrumbs({
    page: targetPage,
    pages,
    siteUrl: siteSettings.siteUrl,
    basePath,
    locale,
    pathname: normalizedPathname,
    dynamicItem,
    statusCode,
  });

  const seo = resolvePageSeo({
    siteSettings,
    page: targetPage,
    locale,
    locales: config.locales,
    pathname: normalizedPathname,
    dynamicItem,
    basePath,
    forceNoIndex: statusCode !== 200,
  });

  const jsonLd = buildJsonLdGraph({
    siteSettings,
    page: targetPage,
    seo,
    dynamicItem,
    breadcrumbs,
  });

  return {
    statusCode,
    redirect: null,
    page: targetPage,
    layout,
    params,
    dynamicItem,
    renderablePage,
    renderableLayout,
    pageExternalData,
    layoutExternalData,
    requestedPageExternalData,
    requestedLayoutExternalData,
    seo,
    jsonLd,
    siteSettings,
  };
}
