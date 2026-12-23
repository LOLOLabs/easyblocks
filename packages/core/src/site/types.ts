import type {
  ExternalData,
  FetchCompoundResourceResultValues,
  RenderableDocument,
  RequestedExternalData,
} from "../types";

export type PageKind = "static" | "dynamic" | "system";

export type SystemPageType = "404" | "500" | "error" | "maintenance";

export type PageStatus = "draft" | "published" | "archived";

export interface RobotsDirectives {
  index?: boolean;
  follow?: boolean;
  noarchive?: boolean;
  nosnippet?: boolean;
  maxImagePreview?: "none" | "standard" | "large";
  maxSnippet?: number;
  maxVideoPreview?: number;
}

export interface OpenGraphConfig {
  title?: string;
  description?: string;
  type?: "website" | "article" | "product" | "profile";
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  section?: string;
  tags?: string[];
}

export interface TwitterCardConfig {
  card?: "summary" | "summary_large_image";
  title?: string;
  description?: string;
  image?: string;
  creator?: string;
  site?: string;
}

export interface PageSitemapConfig {
  include?: boolean;
  priority?: number;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface PageStructuredDataConfig {
  preset?:
    | "WebPage"
    | "AboutPage"
    | "ContactPage"
    | "Article"
    | "BlogPosting"
    | "Product"
    | "FAQPage"
    | "none";
  faqItems?: FaqItem[];
  customJsonLd?: Record<string, unknown>;
}

export interface PageSeoConfig {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  keywords?: string[];
  robots?: RobotsDirectives;
  openGraph?: OpenGraphConfig;
  twitter?: TwitterCardConfig;
  sitemap?: PageSitemapConfig;
  structuredData?: PageStructuredDataConfig;
  disableTitleTemplate?: boolean;
}

export interface SiteOrganizationSchema {
  name?: string;
  logoUrl?: string;
  url?: string;
  sameAs?: string[];
  contactEmail?: string;
}

export interface SiteRobotsTxtConfig {
  allowAll?: boolean;
  disallowPaths?: string[];
  customRules?: string;
}

export interface SiteSeoSettings {
  siteName: string;
  siteUrl: string;
  titleTemplate?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultOgImage?: string;
  twitterHandle?: string;
  faviconUrl?: string;
  organization?: SiteOrganizationSchema;
  robotsTxt?: SiteRobotsTxtConfig;
  verification?: {
    google?: string;
    bing?: string;
    yandex?: string;
  };
}

export interface DynamicPageConfig {
  collectionId: string;
  paramName: string;
  rootParamProp: string;
  previewItemId?: string | null;
  seoTemplates?: {
    title?: string;
    description?: string;
    ogImage?: string;
  };
}

export interface PageRecord {
  id: string;
  title: string;
  slug: string;
  path: string;
  kind: PageKind;
  systemPageType?: SystemPageType;
  documentId: string;
  rootComponentId: string;
  layoutId?: string | null;
  status: PageStatus;
  parentPageId?: string | null;
  order?: number;
  dynamicConfig?: DynamicPageConfig;
  seo: PageSeoConfig;
  localizedPaths?: Record<string, string>;
  localizedSeo?: Record<string, Partial<PageSeoConfig>>;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

export interface LayoutRecord {
  id: string;
  name: string;
  description?: string;
  documentId: string;
  rootComponentId: string;
  /**
   * Optional normalized route folder path this layout wraps using Next.js App Router
   * inheritance semantics (e.g. "/" for root app/layout, "/posts" for app/posts/layout).
   */
  scopePath?: string | null;
  isDefault?: boolean;
  slots: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RedirectRecord {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302 | 307 | 308;
  enabled: boolean;
  createdAt: string;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  siteUrl: string;
  defaultLayoutId: string | null;
  homePageId?: string | null;
  seo: SiteSeoSettings;
  updatedAt: string;
}

export interface DynamicCollectionItemSeo {
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  type?: "article" | "product" | "website";
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
  jsonLd?: Record<string, unknown>;
}

export interface DynamicCollectionItem {
  id: string;
  slug: string;
  label: string;
  updatedAt?: string;
  published?: boolean;
  data: FetchCompoundResourceResultValues;
  seo?: DynamicCollectionItemSeo;
}

export interface DynamicCollectionDefinition {
  id: string;
  label: string;
  paramName: string;
  rootParamProp: string;
  listItems: (opts?: {
    locale?: string;
    query?: string;
    limit?: number;
  }) => Promise<DynamicCollectionItem[]>;
  getItemBySlug: (
    slug: string,
    opts?: { locale?: string }
  ) => Promise<DynamicCollectionItem | null>;
  getItemById: (
    id: string,
    opts?: { locale?: string }
  ) => Promise<DynamicCollectionItem | null>;
}

export interface PagesBackend {
  list: () => Promise<PageRecord[]>;
  get: (payload: { id: string }) => Promise<PageRecord | null>;
  getByPath: (payload: {
    path: string;
    locale?: string;
  }) => Promise<PageRecord | null>;
  getSystemPage: (payload: {
    type: SystemPageType;
  }) => Promise<PageRecord | null>;
  create: (
    payload: Omit<PageRecord, "id" | "createdAt" | "updatedAt"> & {
      id?: string;
    }
  ) => Promise<PageRecord>;
  update: (payload: PageRecord) => Promise<PageRecord>;
  put: (payload: PageRecord) => Promise<PageRecord>;
  delete: (payload: { id: string }) => Promise<void>;
}

export interface LayoutsBackend {
  list: () => Promise<LayoutRecord[]>;
  get: (payload: { id: string }) => Promise<LayoutRecord | null>;
  getDefault: () => Promise<LayoutRecord | null>;
  create: (
    payload: Omit<LayoutRecord, "id" | "createdAt" | "updatedAt"> & {
      id?: string;
    }
  ) => Promise<LayoutRecord>;
  update: (payload: LayoutRecord) => Promise<LayoutRecord>;
  put: (payload: LayoutRecord) => Promise<LayoutRecord>;
  delete: (payload: { id: string }) => Promise<void>;
}

export interface SiteSettingsBackend {
  get: () => Promise<SiteSettings | null>;
  save: (payload: SiteSettings) => Promise<SiteSettings>;
}

export interface RedirectsBackend {
  list: () => Promise<RedirectRecord[]>;
  get: (payload: { id: string }) => Promise<RedirectRecord | null>;
  create: (
    payload: Omit<RedirectRecord, "id" | "createdAt"> & { id?: string }
  ) => Promise<RedirectRecord>;
  update: (payload: RedirectRecord) => Promise<RedirectRecord>;
  put: (payload: RedirectRecord) => Promise<RedirectRecord>;
  delete: (payload: { id: string }) => Promise<void>;
}

export interface ResolvedPageSeo {
  title: string;
  rawTitle: string;
  description: string;
  canonicalUrl: string;
  keywords: string[];
  robots: {
    index: boolean;
    follow: boolean;
    noarchive?: boolean;
    nosnippet?: boolean;
    maxImagePreview?: "none" | "standard" | "large";
    maxSnippet?: number;
    maxVideoPreview?: number;
    content: string;
  };
  openGraph: {
    title: string;
    description: string;
    url: string;
    siteName: string;
    type: "website" | "article" | "product" | "profile";
    locale: string;
    image?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
    publishedTime?: string;
    modifiedTime?: string;
    authors?: string[];
    section?: string;
    tags?: string[];
  };
  twitter: {
    card: "summary" | "summary_large_image";
    title: string;
    description: string;
    image?: string;
    creator?: string;
    site?: string;
  };
  alternates: {
    canonical: string;
    languages: Record<string, string>;
  };
  faviconUrl?: string;
  verification?: {
    google?: string;
    bing?: string;
    yandex?: string;
  };
}

export type SeoAuditSeverity = "error" | "warning" | "pass";

export type SeoAuditCategory =
  | "metadata"
  | "content"
  | "accessibility"
  | "technical"
  | "structured-data"
  | "social";

export interface SeoAuditIssue {
  id: string;
  code: string;
  severity: SeoAuditSeverity;
  category: SeoAuditCategory;
  message: string;
  recommendation?: string;
  path?: string;
}

export interface SeoAuditResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  summary: {
    errors: number;
    warnings: number;
    passes: number;
    wordCount: number;
    h1Count: number;
    imageCount: number;
    imagesMissingAlt: number;
    linkCount: number;
    brokenLinkCount: number;
  };
  issues: SeoAuditIssue[];
}

export interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency?: PageSitemapConfig["changefreq"];
  priority?: number;
  alternates?: {
    languages: Record<string, string>;
  };
}

export type RouteResolutionResult =
  | {
      type: "redirect";
      statusCode: 301 | 302 | 307 | 308;
      redirect: RedirectRecord;
    }
  | {
      type: "page";
      statusCode: 200;
      page: PageRecord;
      params: Record<string, string | string[]>;
      matchedPath: string;
      dynamicItem?: DynamicCollectionItem | null;
    }
  | {
      type: "not-found";
      statusCode: 404;
      page: PageRecord | null;
      matchedPath: string;
    };

export interface BuildSitePageResult {
  statusCode: 200 | 301 | 302 | 307 | 308 | 404 | 500 | 503;
  redirect: RedirectRecord | null;
  page: PageRecord | null;
  layout: LayoutRecord | null;
  params: Record<string, string | string[]>;
  dynamicItem: DynamicCollectionItem | null;
  renderablePage: RenderableDocument | null;
  renderableLayout: RenderableDocument | null;
  pageExternalData: ExternalData;
  layoutExternalData: ExternalData;
  requestedPageExternalData: RequestedExternalData;
  requestedLayoutExternalData: RequestedExternalData;
  seo: ResolvedPageSeo;
  jsonLd: Record<string, unknown>[];
  siteSettings: SiteSettings;
}
