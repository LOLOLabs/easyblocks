import {
  interpolateSeoTemplate,
  resolvePageSeo,
  toNextMetadata,
} from "./resolvePageSeo";
import { buildJsonLdGraph, serializeJsonLd } from "./jsonLd";
import {
  generateRobotsTxt,
  generateSitemapEntries,
  generateSitemapXml,
} from "./sitemap";
import { auditPageSeo } from "./auditPageSeo";
import type {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
  PageRecord,
  SiteSettings,
} from "../site/types";
import type { Locale } from "../locales";
import type { ExternalData, NoCodeComponentEntry } from "../types";

const LOCALES: Locale[] = [
  { code: "en-US", isDefault: true },
  { code: "fr-FR", fallback: "en-US" },
];

function createSiteSettings(overrides?: Partial<SiteSettings>): SiteSettings {
  return {
    id: "site-1",
    siteName: "Acme Corp",
    siteUrl: "https://acme.example.com/",
    defaultLayoutId: null,
    homePageId: "page-home",
    seo: {
      siteName: "Acme Corp",
      siteUrl: "https://acme.example.com/",
      titleTemplate: "%s | Acme Corp",
      defaultTitle: "Acme Corp — Build Faster",
      defaultDescription:
        "Default Acme Corp description that provides helpful context for search engines and social media previews.",
      defaultOgImage: "/og-default.png",
      twitterHandle: "@acmecorp",
      faviconUrl: "/favicon.ico",
      organization: {
        name: "Acme Corporation",
        logoUrl: "https://acme.example.com/logo.png",
        url: "https://acme.example.com",
        sameAs: ["https://twitter.com/acmecorp"],
        contactEmail: "hello@acme.example.com",
      },
      verification: {
        google: "google-verify-123",
        bing: "bing-verify-456",
      },
    },
    updatedAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  };
}

function createPage(overrides?: Partial<PageRecord>): PageRecord {
  return {
    id: "page-about",
    title: "About Us",
    slug: "about-us",
    path: "/about-us",
    kind: "static",
    documentId: "doc-about",
    rootComponentId: "root",
    status: "published",
    seo: {
      title: "About Our Engineering Team",
      description:
        "Learn about Acme Corp's engineering culture, mission, and the distributed team building developer tools.",
      keywords: ["acme", "about", "engineering"],
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

describe("resolvePageSeo & interpolateSeoTemplate", () => {
  test("interpolates nested keys, fallback chains, missing keys, and collapses whitespace", () => {
    const context = {
      post: {
        seoTitle: "   ",
        title: "Hello   World",
      },
      site: {
        name: "Acme Corp",
      },
    };

    expect(
      interpolateSeoTemplate(
        "{{post.seoTitle || post.title || site.name}}   —   {{missing.key}}  {{site.name}}",
        context
      )
    ).toBe("Hello World — Acme Corp");

    expect(
      interpolateSeoTemplate("{{does.not.exist || also.missing}}", context)
    ).toBe("");

    // Prototype pollution safety
    expect(interpolateSeoTemplate("{{__proto__.polluted}}", context)).toBe("");
    expect(interpolateSeoTemplate("{{constructor.name}}", context)).toBe("");
  });

  test("resolves 4-tier cascade with dynamic item context and titleTemplate", () => {
    const siteSettings = createSiteSettings();
    const page = createPage({
      id: "page-blog-post",
      title: "Blog Post",
      slug: "[slug]",
      path: "/blog/[slug]",
      kind: "dynamic",
      dynamicConfig: {
        collectionId: "posts",
        paramName: "slug",
        rootParamProp: "post",
        seoTemplates: {
          title: "{{post.title}} - Blog",
          description: "Read {{post.title}} by {{post.author}}",
          ogImage: "{{post.coverImage}}",
        },
      },
      seo: {
        title: "Fallback Page Title",
        description: "Fallback Page Description",
        openGraph: {
          image: "/fallback.png",
        },
      },
      localizedSeo: {
        "fr-FR": {
          title: "Titre FR",
          description: "Description FR",
        },
      },
      localizedPaths: {
        "fr-FR": "/fr/blog/mon-article",
      },
    });

    const dynamicItem: DynamicCollectionItem = {
      id: "post-1",
      slug: "launch-day",
      label: "Launch Day",
      updatedAt: "2026-02-01T12:00:00.000Z",
      published: true,
      data: {
        title: { type: "text", value: "Easyblocks Launch Day" },
        author: { type: "text", value: "Ada Lovelace" },
        coverImage: { type: "text", value: "/images/launch.png" },
      },
      seo: {
        description: "Official announcement of our brand new SDK launch.",
        type: "article",
        author: "Ada Lovelace",
        publishedTime: "2026-02-01T10:00:00.000Z",
        tags: ["launch", "sdk"],
      },
    };

    const seo = resolvePageSeo({
      siteSettings,
      page,
      locale: "fr-FR",
      locales: LOCALES,
      pathname: "/blog/launch-day/",
      dynamicItem,
      basePath: "/docs",
    });

    // Tier 4 seoTemplate wins over localizedSeo title since item.seo.title is unset
    expect(seo.rawTitle).toBe("Easyblocks Launch Day - Blog");
    expect(seo.title).toBe("Easyblocks Launch Day - Blog | Acme Corp");
    // Tier 4 dynamicItem.seo.description wins over template
    expect(seo.description).toBe(
      "Official announcement of our brand new SDK launch."
    );
    expect(seo.canonicalUrl).toBe(
      "https://acme.example.com/docs/blog/launch-day"
    );
    expect(seo.openGraph.image).toBe(
      "https://acme.example.com/images/launch.png"
    );
    expect(seo.openGraph.type).toBe("article");
    expect(seo.openGraph.authors).toEqual(["Ada Lovelace"]);
    expect(seo.openGraph.tags).toEqual(["launch", "sdk"]);
    expect(seo.twitter.card).toBe("summary_large_image");
    expect(seo.twitter.site).toBe("@acmecorp");
    expect(seo.robots.index).toBe(true);
    expect(seo.robots.follow).toBe(true);
    expect(seo.robots.content).toBe("index, follow, max-image-preview:large");
    expect(seo.alternates.languages["en-US"]).toBe(
      "https://acme.example.com/docs/blog/launch-day"
    );
    expect(seo.alternates.languages["fr-FR"]).toBe(
      "https://acme.example.com/docs/fr/blog/mon-article"
    );
    expect(seo.alternates.languages["x-default"]).toBe(
      "https://acme.example.com/docs/blog/launch-day"
    );
  });

  test("skips titleTemplate for home page, disableTitleTemplate, or when title already includes siteName", () => {
    const siteSettings = createSiteSettings();

    const homeSeo = resolvePageSeo({
      siteSettings,
      page: createPage({ path: "/", slug: "", seo: { title: "Welcome Home" } }),
      locale: "en-US",
      pathname: "/",
    });
    expect(homeSeo.title).toBe("Welcome Home");

    const disabledSeo = resolvePageSeo({
      siteSettings,
      page: createPage({
        seo: { title: "Custom Standalone Title", disableTitleTemplate: true },
      }),
      locale: "en-US",
      pathname: "/about-us",
    });
    expect(disabledSeo.title).toBe("Custom Standalone Title");

    const includesSiteSeo = resolvePageSeo({
      siteSettings,
      page: createPage({
        seo: { title: "Careers at Acme Corp" },
      }),
      locale: "en-US",
      pathname: "/careers",
    });
    expect(includesSiteSeo.title).toBe("Careers at Acme Corp");
  });

  test("forces noindex, follow for system pages, draft pages, and forceNoIndex", () => {
    const siteSettings = createSiteSettings();

    const systemSeo = resolvePageSeo({
      siteSettings,
      page: createPage({
        kind: "system",
        systemPageType: "404",
        seo: { robots: { index: true, follow: false } },
      }),
      locale: "en-US",
      pathname: "/404",
    });
    expect(systemSeo.robots.index).toBe(false);
    expect(systemSeo.robots.follow).toBe(true);
    expect(systemSeo.robots.content).toBe("noindex, follow");

    const draftSeo = resolvePageSeo({
      siteSettings,
      page: createPage({ status: "draft" }),
      locale: "en-US",
      pathname: "/draft",
    });
    expect(draftSeo.robots.index).toBe(false);
    expect(draftSeo.robots.follow).toBe(true);

    const forcedSeo = resolvePageSeo({
      siteSettings,
      page: createPage({ status: "published" }),
      locale: "en-US",
      pathname: "/preview-page",
      forceNoIndex: true,
    });
    expect(forcedSeo.robots.index).toBe(false);
    expect(forcedSeo.robots.follow).toBe(true);
  });

  test("toNextMetadata returns plain Next.js Metadata-compatible object", () => {
    const seo = resolvePageSeo({
      siteSettings: createSiteSettings(),
      page: createPage(),
      locale: "en-US",
      locales: LOCALES,
      pathname: "/about-us",
    });

    const meta = toNextMetadata(seo);
    expect(meta.title).toEqual({ absolute: seo.title });
    expect(meta.description).toBe(seo.description);
    expect(meta.keywords).toEqual(["acme", "about", "engineering"]);
    expect(meta.alternates.canonical).toBe(seo.canonicalUrl);
    expect(meta.alternates.languages["x-default"]).toBe(seo.canonicalUrl);
    expect(meta.robots.index).toBe(true);
    expect(meta.robots.googleBot["max-image-preview"]).toBe("large");
    expect(meta.openGraph.images).toEqual([
      { url: "https://acme.example.com/og-default.png" },
    ]);
    expect(meta.twitter.images).toEqual([
      "https://acme.example.com/og-default.png",
    ]);
    expect(meta.icons).toEqual({
      icon: "https://acme.example.com/favicon.ico",
    });
    expect(meta.verification).toEqual({
      google: "google-verify-123",
      other: { "msvalidate.01": "bing-verify-456" },
    });
  });
});

describe("jsonLd", () => {
  test("serializeJsonLd escapes XSS-sensitive characters and Unicode line terminators", () => {
    const serialized = serializeJsonLd({
      "@type": "WebPage",
      name: "</script><script>alert('xss' & \"more\")</script>\u2028\u2029",
    });

    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
    expect(JSON.parse(serialized).name).toContain("</script>");
  });

  test("buildJsonLdGraph emits Organization, WebSite, BlogPosting, BreadcrumbList, FAQPage, and custom schemas", () => {
    const siteSettings = createSiteSettings();
    const page = createPage({
      seo: {
        title: "SDK Guide",
        structuredData: {
          faqItems: [
            { question: "Is it SSR safe?", answer: "Yes, zero DOM APIs." },
          ],
          customJsonLd: {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Easyblocks",
          },
        },
      },
    });
    const dynamicItem: DynamicCollectionItem = {
      id: "p1",
      slug: "sdk-guide",
      label: "SDK Guide",
      data: {},
      seo: {
        type: "article",
        author: "Grace Hopper",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "How to install",
        },
      },
    };
    const seo = resolvePageSeo({
      siteSettings,
      page,
      locale: "en-US",
      pathname: "/blog/sdk-guide",
      dynamicItem,
    });

    const graph = buildJsonLdGraph({
      siteSettings,
      page,
      seo,
      dynamicItem,
      breadcrumbs: [
        { name: "Home", url: "https://acme.example.com/" },
        { name: "Blog", url: "https://acme.example.com/blog" },
      ],
    });

    const types = graph.map((node) => node["@type"]);
    expect(types).toEqual([
      "Organization",
      "WebSite",
      "BlogPosting",
      "BreadcrumbList",
      "FAQPage",
      "SoftwareApplication",
      "HowTo",
    ]);

    const blogPosting = graph[2] as Record<string, any>;
    expect(blogPosting.author).toEqual({
      "@type": "Person",
      name: "Grace Hopper",
    });

    const breadcrumbList = graph[3] as Record<string, any>;
    expect(breadcrumbList.itemListElement).toHaveLength(2);
    expect(breadcrumbList.itemListElement[0].position).toBe(1);
    expect(breadcrumbList.itemListElement[1].position).toBe(2);
  });

  test("buildJsonLdGraph skips page schema when preset is 'none'", () => {
    const siteSettings = createSiteSettings();
    const page = createPage({
      seo: { structuredData: { preset: "none" } },
    });
    const seo = resolvePageSeo({
      siteSettings,
      page,
      locale: "en-US",
      pathname: "/about-us",
    });

    const graph = buildJsonLdGraph({ siteSettings, page, seo });
    const types = graph.map((node) => node["@type"]);
    expect(types).toEqual(["Organization", "WebSite"]);
  });
});

describe("sitemap & robots.txt", () => {
  test("generateSitemapEntries filters non-indexable pages and expands dynamic collections", async () => {
    const siteSettings = createSiteSettings();
    const pages: PageRecord[] = [
      createPage({
        id: "home",
        path: "/",
        slug: "",
        seo: { sitemap: { priority: 1, changefreq: "daily" } },
      }),
      createPage({
        id: "draft-page",
        path: "/draft",
        status: "draft",
      }),
      createPage({
        id: "sys-404",
        path: "/404",
        kind: "system",
        systemPageType: "404",
      }),
      createPage({
        id: "excluded",
        path: "/hidden",
        seo: { sitemap: { include: false } },
      }),
      createPage({
        id: "noindex",
        path: "/private",
        seo: { robots: { index: false } },
      }),
      createPage({
        id: "blog-post",
        path: "/blog/[slug]",
        kind: "dynamic",
        dynamicConfig: {
          collectionId: "posts",
          paramName: "slug",
          rootParamProp: "post",
        },
        localizedPaths: {
          "fr-FR": "/fr/articles/[slug]",
        },
        seo: { sitemap: { priority: 0.8, changefreq: "weekly" } },
      }),
    ];

    const postsCollection: DynamicCollectionDefinition = {
      id: "posts",
      label: "Posts",
      paramName: "slug",
      rootParamProp: "post",
      listItems: async () => [
        {
          id: "1",
          slug: "hello&world",
          label: "Hello",
          published: true,
          updatedAt: "2026-03-01T00:00:00.000Z",
          data: {},
        },
        {
          id: "2",
          slug: "unpublished-post",
          label: "Unpublished",
          published: false,
          data: {},
        },
      ],
      getItemBySlug: async () => null,
      getItemById: async () => null,
    };

    const entries = await generateSitemapEntries({
      siteSettings,
      pages,
      collections: { posts: postsCollection },
      locales: LOCALES,
    });

    expect(entries).toHaveLength(2);
    expect(entries[0].url).toBe("https://acme.example.com/");
    expect(entries[0].priority).toBe(1);
    expect(entries[0].changeFrequency).toBe("daily");
    expect(entries[1].url).toBe("https://acme.example.com/blog/hello%26world");
    expect(entries[1].lastModified).toBe("2026-03-01T00:00:00.000Z");
    expect(entries[1].alternates?.languages["fr-FR"]).toBe(
      "https://acme.example.com/fr/articles/hello%26world"
    );

    const xml = generateSitemapXml(entries);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain(
      "<loc>https://acme.example.com/blog/hello%26world</loc>"
    );
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="x-default"');

    // Verify XML escaping on raw special chars
    const escapedXml = generateSitemapXml([
      {
        url: "https://acme.example.com/search?a=1&b=2<test>",
        alternates: {
          languages: {
            "en-US": "https://acme.example.com/?x=\"1\"&y='2'",
          },
        },
      },
    ]);
    expect(escapedXml).toContain("?a=1&amp;b=2&lt;test&gt;");
    expect(escapedXml).toContain("?x=&quot;1&quot;&amp;y=&apos;2&apos;");
  });

  test("generateRobotsTxt respects defaults, custom disallowPaths, allowAll: false, and customRules", () => {
    const defaultTxt = generateRobotsTxt({
      siteSettings: createSiteSettings(),
    });
    expect(defaultTxt).toContain("User-agent: *");
    expect(defaultTxt).toContain("Allow: /");
    expect(defaultTxt).toContain("Disallow: /studio");
    expect(defaultTxt).toContain("Disallow: /canvas");
    expect(defaultTxt).toContain("Disallow: /preview");
    expect(defaultTxt).toContain("Disallow: /api");
    expect(defaultTxt).toContain(
      "Sitemap: https://acme.example.com/sitemap.xml"
    );

    const blockedTxt = generateRobotsTxt({
      siteSettings: createSiteSettings({
        seo: {
          ...createSiteSettings().seo,
          robotsTxt: {
            allowAll: false,
            customRules: "User-agent: BadBot\nDisallow: /",
          },
        },
      }),
      sitemapPath: "custom-sitemap.xml",
    });
    expect(blockedTxt).toContain("User-agent: *\nDisallow: /");
    expect(blockedTxt).not.toContain("Allow: /");
    expect(blockedTxt).toContain("User-agent: BadBot\nDisallow: /");
    expect(blockedTxt).toContain(
      "Sitemap: https://acme.example.com/custom-sitemap.xml"
    );
  });
});

describe("auditPageSeo", () => {
  test("scores a well-optimized page highly with grade A", () => {
    const siteSettings = createSiteSettings();
    const longCopy = new Array(160).fill("word").join(" ");
    const page = createPage({
      seo: {
        title: "About Acme Engineering Team",
        description:
          "Discover how our engineering team designs reliable developer tools for modern web applications worldwide.",
      },
    });
    const allPages = [
      page,
      createPage({ id: "home", path: "/", slug: "", title: "Home" }),
    ];
    const resolvedSeo = resolvePageSeo({
      siteSettings,
      page,
      locale: "en-US",
      pathname: "/about-us",
    });
    const entry: NoCodeComponentEntry = {
      _component: "Page",
      _id: "root",
      data: [
        {
          _component: "Heading",
          _id: "h1-1",
          accessibilityRole: "h1",
          text: {
            id: "local.1",
            widgetId: "@easyblocks/local-text",
            value: { "en-US": "About Acme Engineering" },
          },
        },
        {
          _component: "Heading",
          _id: "h2-1",
          accessibilityRole: "h2",
          text: "Our Mission",
        },
        {
          _component: "Text",
          _id: "p-1",
          text: longCopy,
        },
        {
          _component: "Image",
          _id: "img-1",
          alt: "Team working together in office",
          src: "https://acme.example.com/team.jpg",
        },
        {
          _component: "Link",
          _id: "lnk-1",
          url: "/",
          label: "Back home",
        },
      ],
    };

    const result = auditPageSeo({
      page,
      siteSettings,
      entry,
      resolvedSeo,
      allPages,
    });

    expect(result.score).toBe(100);
    expect(result.grade).toBe("A");
    expect(result.summary.errors).toBe(0);
    expect(result.summary.warnings).toBe(0);
    expect(result.summary.h1Count).toBe(1);
    expect(result.summary.imageCount).toBe(1);
    expect(result.summary.imagesMissingAlt).toBe(0);
    expect(result.summary.brokenLinkCount).toBe(0);
    expect(result.summary.wordCount).toBeGreaterThanOrEqual(150);
  });

  test("flags errors and warnings with exact paths (H1, skipped heading, missing alt, thin content, broken link, duplicate slug, noindex published)", () => {
    const siteSettings = createSiteSettings({
      seo: {
        ...createSiteSettings().seo,
        defaultDescription: undefined,
        defaultOgImage: undefined,
      },
    });
    const page = createPage({
      id: "page-bad",
      slug: "Bad_Slug",
      path: "/bad-slug",
      status: "published",
      kind: "static",
      seo: {
        title: "Hi",
        description: "",
        disableTitleTemplate: true,
        robots: { index: false },
      },
    });
    const duplicatePage = createPage({
      id: "page-dup",
      path: "/bad-slug",
      title: "Duplicate Page",
    });
    const resolvedSeo = resolvePageSeo({
      siteSettings,
      page,
      locale: "en-US",
      pathname: "/bad-slug",
    });

    const externalData: ExternalData = {
      "ext-img-with-alt": {
        type: "image",
        value: { url: "https://acme.example.com/ok.png", alt: "Has alt" },
      },
      "ext-img-no-alt": {
        type: "image",
        value: { url: "https://acme.example.com/missing.png" },
      },
    };

    const entry: NoCodeComponentEntry = {
      _component: "Page",
      _id: "root",
      data: [
        {
          _component: "Heading",
          _id: "h1-a",
          accessibilityRole: "h1",
          text: "First H1",
        },
        {
          _component: "Heading",
          _id: "h3-skip",
          accessibilityRole: "h3",
          text: "Skipped H2",
        },
        {
          _component: "Heading",
          _id: "h1-b",
          accessibilityRole: "h1",
          text: "Second H1",
        },
        {
          _component: "HeroImage",
          _id: "img-missing",
          src: "/hero.jpg",
        },
        {
          _component: "Card",
          _id: "card-1",
          image: { id: "ext-img-no-alt", widgetId: "@acme/image" },
        },
        {
          _component: "Card",
          _id: "card-2",
          image: { id: "ext-img-with-alt", widgetId: "@acme/image" },
        },
        {
          _component: "Button",
          _id: "btn-broken",
          url: "/does-not-exist",
          label: "Broken",
        },
      ],
    };

    const result = auditPageSeo({
      page,
      siteSettings,
      entry,
      resolvedSeo,
      externalData,
      allPages: [page, duplicatePage],
    });

    const codes = result.issues.map((i) => i.code);
    expect(codes).toContain("title-too-short");
    expect(codes).toContain("description-missing");
    expect(codes).toContain("og-image-missing");
    expect(codes).toContain("robots-noindex-published");
    expect(codes).toContain("h1-multiple");
    expect(codes).toContain("heading-level-skipped");
    expect(codes).toContain("image-missing-alt");
    expect(codes).toContain("thin-content");
    expect(codes).toContain("duplicate-slug");
    expect(codes).toContain("slug-not-kebab-case");
    expect(codes).toContain("broken-internal-link");

    const skippedIssue = result.issues.find(
      (i) => i.code === "heading-level-skipped"
    );
    expect(skippedIssue?.path).toBe("data.1");

    const missingAltPaths = result.issues
      .filter((i) => i.code === "image-missing-alt")
      .map((i) => i.path);
    expect(missingAltPaths).toEqual(["data.3", "data.4.image"]);

    const brokenLinkIssue = result.issues.find(
      (i) => i.code === "broken-internal-link"
    );
    expect(brokenLinkIssue?.path).toBe("data.6.url");

    expect(result.summary.h1Count).toBe(2);
    expect(result.summary.imageCount).toBe(3);
    expect(result.summary.imagesMissingAlt).toBe(2);
    expect(result.summary.brokenLinkCount).toBe(1);
    expect(result.score).toBe(
      Math.max(
        0,
        100 - result.summary.errors * 15 - result.summary.warnings * 5
      )
    );
  });
});
