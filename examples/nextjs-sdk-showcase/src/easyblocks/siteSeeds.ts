import type {
  Document,
  LayoutRecord,
  NoCodeComponentEntry,
  PageRecord,
  RedirectRecord,
  SiteSettings,
} from "@lololabs/easyblocks-core";
import { POST_WIDGET_ID } from "@/easyblocks/externalData/post/postShared";

export interface SerializedSiteState {
  documents: Document[];
  pages: PageRecord[];
  layouts: LayoutRecord[];
  redirects: RedirectRecord[];
  siteSettings: SiteSettings;
}

const SEED_TIMESTAMP = "2026-01-15T00:00:00.000Z";
const DEFAULT_SITE_URL = "http://localhost:3000";

function makeTextEntry(args: {
  id: string;
  en: string;
  de?: string;
  fontTokenId: string;
  colorTokenId?: string;
  colorValue?: string;
  accessibilityRole?: "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}): NoCodeComponentEntry {
  return {
    _id: args.id,
    _component: "@easyblocks/text",
    value: {
      id: `local.${args.id}`,
      value: {
        "en-US": args.en,
        ...(args.de ? { "de-DE": args.de } : {}),
      },
      widgetId: "@easyblocks/local-text",
    },
    font: {
      $res: true,
      xl: { tokenId: args.fontTokenId, value: {} },
    },
    color: {
      $res: true,
      xl: {
        tokenId: args.colorTokenId ?? "grey_05",
        value: args.colorValue ?? "#252525",
        widgetId: "@easyblocks/color",
      },
    },
    ...(args.accessibilityRole
      ? { accessibilityRole: args.accessibilityRole }
      : {}),
  };
}

function makeSimpleBannerEntry(args: {
  id: string;
  heading: string;
  headingDe?: string;
  backgroundColorTokenId?: string;
  backgroundColorValue?: string;
}): NoCodeComponentEntry {
  return {
    _id: args.id,
    _component: "SimpleBanner",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: args.backgroundColorTokenId ?? "beige_01",
        value: args.backgroundColorValue ?? "#f1f0ea",
        widgetId: "@easyblocks/color",
      },
    },
    hasBorder: { $res: true, xl: false },
    padding: {
      $res: true,
      xl: { tokenId: "48", value: "48px", widgetId: "@easyblocks/space" },
    },
    gap: {
      $res: true,
      xl: { tokenId: "24", value: "24px", widgetId: "@easyblocks/space" },
    },
    buttonsGap: {
      $res: true,
      xl: { tokenId: "12", value: "12px", widgetId: "@easyblocks/space" },
    },
    Title: [
      makeTextEntry({
        id: `${args.id}_title`,
        en: args.heading,
        de: args.headingDe,
        fontTokenId: "heading1",
        colorTokenId: "grey_05",
        colorValue: "#252525",
        accessibilityRole: "h1",
      }),
    ],
    Buttons: [],
  };
}

function makeSiteHeaderEntry(args: {
  id: string;
  links: Array<{ label: string; href: string }>;
  sticky?: boolean;
}): NoCodeComponentEntry {
  return {
    _id: args.id,
    _component: "SiteHeader",
    brandName: "Easyblocks Demo",
    brandHref: "/site",
    links: args.links,
    ctaLabel: "Open Studio",
    ctaHref: "/studio",
    sticky: args.sticky ?? true,
  };
}

function makeSiteFooterEntry(args: {
  id: string;
  tagline: string;
  links: Array<{ label: string; href: string }>;
  copyright: string;
}): NoCodeComponentEntry {
  return {
    _id: args.id,
    _component: "SiteFooter",
    brandName: "Easyblocks Demo",
    tagline: args.tagline,
    links: args.links,
    copyright: args.copyright,
  };
}

export function createSeedSiteState(): SerializedSiteState {
  const siteSettings: SiteSettings = {
    id: "default",
    siteName: "Easyblocks Demo Site",
    siteUrl: DEFAULT_SITE_URL,
    defaultLayoutId: "default-layout",
    homePageId: "page-home",
    seo: {
      siteName: "Easyblocks Demo Site",
      siteUrl: DEFAULT_SITE_URL,
      titleTemplate: "%s | Easyblocks Demo Site",
      defaultTitle: "Easyblocks Demo Site",
      defaultDescription:
        "Live Next.js App Router site powered by Easyblocks SDK — featuring editable layouts, dynamic routes, SEO metadata, JSON-LD structured data, sitemaps, and robots.txt.",
      organization: {
        name: "Easyblocks Demo",
        url: DEFAULT_SITE_URL,
        sameAs: ["https://github.com/LOLOLabs"],
      },
      robotsTxt: {
        allowAll: true,
        disallowPaths: ["/studio", "/canvas", "/preview", "/api"],
      },
    },
    updatedAt: SEED_TIMESTAMP,
  };

  const layouts: LayoutRecord[] = [
    {
      id: "default-layout",
      name: "Default Layout",
      description:
        "Standard site shell with sticky navigation header, main content slot, and full footer.",
      documentId: "doc-layout-default",
      rootComponentId: "SiteLayout",
      scopePath: "/",
      isDefault: true,
      slots: ["page-slot"],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
    {
      id: "landing-layout",
      name: "Landing Layout",
      description:
        "Minimal header and compact footer designed for focused landing pages.",
      documentId: "doc-layout-landing",
      rootComponentId: "SiteLayout",
      isDefault: false,
      slots: ["page-slot"],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
    {
      id: "error-layout",
      name: "Error Layout",
      description:
        "Clean chrome for system error pages (404 / 500) without footer clutter.",
      documentId: "doc-layout-error",
      rootComponentId: "SiteLayout",
      isDefault: false,
      slots: ["page-slot"],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
  ];

  const pages: PageRecord[] = [
    {
      id: "page-home",
      title: "Home",
      slug: "",
      path: "/",
      kind: "static",
      documentId: "doc-site-home",
      rootComponentId: "StandardPage",
      status: "published",
      order: 0,
      seo: {
        title: "Easyblocks Demo Site",
        description:
          "Build fast, SEO-ready Next.js 15 sites visually with Easyblocks SDK — editable layouts, dynamic collections, metadata templates, and JSON-LD.",
        openGraph: {
          type: "website",
        },
        sitemap: {
          include: true,
          priority: 1.0,
          changefreq: "weekly",
        },
        structuredData: {
          preset: "WebPage",
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-about",
      title: "About",
      slug: "about",
      path: "/about",
      kind: "static",
      documentId: "doc-site-about",
      rootComponentId: "StandardPage",
      status: "published",
      order: 1,
      seo: {
        title: "About",
        description:
          "Learn how the Easyblocks SDK unifies visual page editing, SSR metadata cascades, editable layouts, and automated technical SEO.",
        openGraph: {
          type: "website",
        },
        sitemap: {
          include: true,
          priority: 0.8,
          changefreq: "monthly",
        },
        structuredData: {
          preset: "AboutPage",
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-contact",
      title: "Contact",
      slug: "contact",
      path: "/contact",
      kind: "static",
      documentId: "doc-site-contact",
      rootComponentId: "StandardPage",
      status: "published",
      order: 2,
      seo: {
        title: "Contact",
        description:
          "Connect with the Easyblocks Demo team, explore documentation, or contribute to the SDK on GitHub.",
        openGraph: {
          type: "website",
        },
        sitemap: {
          include: true,
          priority: 0.6,
          changefreq: "monthly",
        },
        structuredData: {
          preset: "ContactPage",
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-posts",
      title: "Blog",
      slug: "posts",
      path: "/posts",
      kind: "static",
      documentId: "doc-site-posts",
      rootComponentId: "StandardPage",
      status: "published",
      order: 3,
      seo: {
        title: "Blog",
        description:
          "Engineering guides, tutorials, and architecture deep-dives on visual page building and SSR SEO with Easyblocks.",
        openGraph: {
          type: "website",
        },
        sitemap: {
          include: true,
          priority: 0.9,
          changefreq: "weekly",
        },
        structuredData: {
          preset: "WebPage",
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-post-detail",
      title: "Post Detail",
      slug: "[slug]",
      path: "/posts/[slug]",
      kind: "dynamic",
      documentId: "doc-site-post-detail",
      rootComponentId: "PostDetailPage",
      parentPageId: "page-posts",
      status: "published",
      order: 4,
      dynamicConfig: {
        collectionId: "posts",
        paramName: "slug",
        rootParamProp: "post",
        previewItemId: "post-1",
        seoTemplates: {
          title: "{{post.seoTitle || post.title}}",
          description: "{{post.excerpt}}",
        },
      },
      seo: {
        title: "{{post.title}}",
        description: "{{post.excerpt}}",
        structuredData: {
          preset: "BlogPosting",
        },
        openGraph: {
          type: "article",
        },
        sitemap: {
          include: true,
          priority: 0.7,
          changefreq: "monthly",
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-404",
      title: "404 Not Found",
      slug: "404",
      path: "/404",
      kind: "system",
      systemPageType: "404",
      documentId: "doc-site-404",
      rootComponentId: "StandardPage",
      status: "published",
      order: 100,
      seo: {
        title: "Page Not Found",
        description: "The requested page could not be found.",
        robots: {
          index: false,
          follow: true,
        },
        sitemap: {
          include: false,
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
    {
      id: "page-500",
      title: "500 Server Error",
      slug: "500",
      path: "/500",
      kind: "system",
      systemPageType: "500",
      documentId: "doc-site-500",
      rootComponentId: "StandardPage",
      status: "published",
      order: 101,
      seo: {
        title: "Server Error",
        description: "An unexpected error occurred while loading this page.",
        robots: {
          index: false,
          follow: true,
        },
        sitemap: {
          include: false,
        },
      },
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
    },
  ];

  const redirects: RedirectRecord[] = [
    {
      id: "redir-blog",
      fromPath: "/blog",
      toPath: "/posts",
      statusCode: 301,
      enabled: true,
      createdAt: SEED_TIMESTAMP,
    },
  ];

  const documents: Document[] = [
    {
      id: "doc-layout-default",
      version: 1,
      entry: {
        _id: "root_layout_default",
        _component: "SiteLayout",
        sections: [
          makeSiteHeaderEntry({
            id: "default_header",
            sticky: true,
            links: [
              { label: "Home", href: "/site" },
              { label: "About", href: "/site/about" },
              { label: "Blog", href: "/site/posts" },
              { label: "Contact", href: "/site/contact" },
            ],
          }),
          {
            _id: "default_page_slot",
            _component: "@easyblocks/page-slot",
            tag: "main",
          },
          makeSiteFooterEntry({
            id: "default_footer",
            tagline:
              "Live SSR site showcase powered by @lololabs/easyblocks-core, editable layouts, and automated technical SEO.",
            links: [
              { label: "Home", href: "/site" },
              { label: "About", href: "/site/about" },
              { label: "Blog", href: "/site/posts" },
              { label: "Contact", href: "/site/contact" },
              { label: "Sitemap", href: "/sitemap.xml" },
            ],
            copyright: "© 2026 Easyblocks Demo Site. Built with Next.js 15.",
          }),
        ],
      },
    },
    {
      id: "doc-layout-landing",
      version: 1,
      entry: {
        _id: "root_layout_landing",
        _component: "SiteLayout",
        sections: [
          makeSiteHeaderEntry({
            id: "landing_header",
            sticky: false,
            links: [{ label: "Home", href: "/site" }],
          }),
          {
            _id: "landing_page_slot",
            _component: "@easyblocks/page-slot",
            tag: "main",
          },
          makeSiteFooterEntry({
            id: "landing_footer",
            tagline: "Focused landing page layout.",
            links: [
              { label: "Home", href: "/site" },
              { label: "Blog", href: "/site/posts" },
            ],
            copyright: "© 2026 Easyblocks Demo Site.",
          }),
        ],
      },
    },
    {
      id: "doc-layout-error",
      version: 1,
      entry: {
        _id: "root_layout_error",
        _component: "SiteLayout",
        sections: [
          makeSiteHeaderEntry({
            id: "error_header",
            sticky: false,
            links: [
              { label: "Home", href: "/site" },
              { label: "Blog", href: "/site/posts" },
            ],
          }),
          {
            _id: "error_page_slot",
            _component: "@easyblocks/page-slot",
            tag: "main",
          },
        ],
      },
    },
    {
      id: "doc-site-home",
      version: 1,
      entry: {
        _id: "root_site_home",
        _component: "StandardPage",
        data: [
          makeSimpleBannerEntry({
            id: "home_hero_banner",
            heading:
              "Build visual, SEO-first Next.js sites with Easyblocks SDK",
            headingDe:
              "Erstellen Sie visuelle, SEO-first Next.js-Seiten mit dem Easyblocks SDK",
            backgroundColorTokenId: "beige_01",
            backgroundColorValue: "#f1f0ea",
          }),
          {
            _id: "home_intro_features",
            _component: "FeatureListSection",
            heading: "Full-stack visual publishing, built for SSR",
            subheading:
              "Every route under /site is server-rendered from Easyblocks documents, wrapped in reusable layouts, and enriched with canonical URLs, Open Graph tags, JSON-LD, and XML sitemaps.",
            layout: "grid",
            columns: "3",
            backgroundColor: {
              $res: true,
              xl: {
                tokenId: "grey_01",
                value: "#f9f8f3",
                widgetId: "@easyblocks/color",
              },
            },
            padding: {
              $res: true,
              xl: {
                tokenId: "48",
                value: "48px",
                widgetId: "@easyblocks/space",
              },
            },
            items: [
              {
                title: "Editable Layouts & Slots",
                description:
                  "Compose headers, footers, and semantic <main> slots once and share them across static, dynamic, and error pages.",
                badge: "Layouts",
                metric: 3,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "terracotta",
                    value: "#823735",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/site/about",
                  widgetId: "url",
                },
              },
              {
                title: "Dynamic Route Collections",
                description:
                  "Resolve /posts/[slug] directly against typed collections with automatic SEO template interpolation.",
                badge: "Dynamic",
                metric: 6,
                category: "Feature",
                highlighted: true,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "sky-blue",
                    value: "#7DABDA",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/site/posts",
                  widgetId: "url",
                },
              },
              {
                title: "Automated Technical SEO",
                description:
                  "Generate Next.js Metadata, JSON-LD graphs, /sitemap.xml, and /robots.txt from a single source of truth.",
                badge: "SEO",
                metric: 100,
                category: "Metric",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "emerald",
                    value: "#8BC6AD",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/sitemap.xml",
                  widgetId: "url",
                },
              },
            ],
          },
          {
            _id: "home_latest_posts",
            _component: "PostListSection",
            heading: "Latest Articles",
            subheading:
              "Fresh engineering posts rendered from the dynamic posts collection.",
            categoryFilter: "",
            columns: "3",
            basePath: "/site/posts",
            limit: 3,
            headingLevel: "h2",
          },
        ],
      },
    },
    {
      id: "doc-site-about",
      version: 1,
      entry: {
        _id: "root_site_about",
        _component: "StandardPage",
        data: [
          makeSimpleBannerEntry({
            id: "about_hero_banner",
            heading: "About the Easyblocks SEO Architecture",
            headingDe: "Über die Easyblocks SEO-Architektur",
            backgroundColorTokenId: "beige_01",
            backgroundColorValue: "#f1f0ea",
          }),
          {
            _id: "about_architecture_section",
            _component: "FeatureListSection",
            heading: "How rendering and metadata fit together",
            subheading:
              "buildSitePage() resolves redirects, matches static or dynamic routes, compiles both page and layout documents, fetches external data, and outputs Next.js-ready metadata plus JSON-LD.",
            layout: "list",
            columns: "2",
            backgroundColor: {
              $res: true,
              xl: {
                tokenId: "grey_01",
                value: "#f9f8f3",
                widgetId: "@easyblocks/color",
              },
            },
            padding: {
              $res: true,
              xl: {
                tokenId: "48",
                value: "48px",
                widgetId: "@easyblocks/space",
              },
            },
            items: [
              {
                title: "4-Tier SEO Metadata Cascade",
                description:
                  "Site defaults flow into page settings, locale overrides, and dynamic item templates using {{post.seoTitle || post.title}} interpolation.",
                badge: "Tier 1–4",
                metric: 4,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "dark-blue",
                    value: "#31426A",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/studio",
                  widgetId: "url",
                },
              },
              {
                title: "Hybrid Studio & SSR Persistence",
                description:
                  "Authors edit visually in Studio while /api/site/state syncs snapshots to the server so live /site routes reflect updates on every request.",
                badge: "SSR",
                metric: 1,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "terracotta",
                    value: "#823735",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/site",
                  widgetId: "url",
                },
              },
              {
                title: "First-Class System Pages & Redirects",
                description:
                  "Editable 404/500 pages inherit layout chrome and automatically enforce noindex, follow while 301/302/307/308 redirects execute before rendering.",
                badge: "Routing",
                metric: 301,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "emerald",
                    value: "#8BC6AD",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/site/blog",
                  widgetId: "url",
                },
              },
            ],
          },
        ],
      },
    },
    {
      id: "doc-site-contact",
      version: 1,
      entry: {
        _id: "root_site_contact",
        _component: "StandardPage",
        data: [
          makeSimpleBannerEntry({
            id: "contact_hero_banner",
            heading: "Get in touch with the Easyblocks team",
            headingDe: "Kontaktieren Sie das Easyblocks-Team",
            backgroundColorTokenId: "beige_01",
            backgroundColorValue: "#f1f0ea",
          }),
          {
            _id: "contact_channels",
            _component: "FeatureListSection",
            heading: "Explore, customize, and contribute",
            subheading:
              "Use the links below to inspect the source repository, jump back into Easyblocks Studio, or browse our published engineering articles.",
            layout: "grid",
            columns: "3",
            backgroundColor: {
              $res: true,
              xl: {
                tokenId: "grey_01",
                value: "#f9f8f3",
                widgetId: "@easyblocks/color",
              },
            },
            padding: {
              $res: true,
              xl: {
                tokenId: "48",
                value: "48px",
                widgetId: "@easyblocks/space",
              },
            },
            items: [
              {
                title: "Open Source on GitHub",
                description:
                  "Browse issues, SDK releases, and architecture discussions in the LOLOLabs organization.",
                badge: "GitHub",
                metric: 1,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "dark-blue",
                    value: "#31426A",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "https://github.com/LOLOLabs",
                  widgetId: "url",
                },
              },
              {
                title: "Launch Visual Studio",
                description:
                  "Edit pages, reusable layouts, redirects, and site-wide SEO settings in real time.",
                badge: "Studio",
                metric: 2,
                category: "Feature",
                highlighted: true,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "terracotta",
                    value: "#823735",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/studio",
                  widgetId: "url",
                },
              },
              {
                title: "Read Engineering Blog",
                description:
                  "Explore practical guides covering App Router SSR, structured data, and dynamic routing.",
                badge: "Blog",
                metric: 3,
                category: "Feature",
                highlighted: false,
                accentColor: {
                  $res: true,
                  xl: {
                    tokenId: "emerald",
                    value: "#8BC6AD",
                    widgetId: "@easyblocks/color",
                  },
                },
                linkUrl: {
                  value: "http://localhost:3000/site/posts",
                  widgetId: "url",
                },
              },
            ],
          },
        ],
      },
    },
    {
      id: "doc-site-posts",
      version: 1,
      entry: {
        _id: "root_site_posts",
        _component: "StandardPage",
        data: [
          {
            _id: "posts_list_section",
            _component: "PostListSection",
            heading: "Engineering Blog",
            subheading:
              "Guides, architecture deep-dives, and tutorials powered by Easyblocks dynamic collections.",
            categoryFilter: "",
            columns: "3",
            basePath: "/site/posts",
            limit: 6,
            headingLevel: "h1",
          },
        ],
      },
    },
    {
      id: "doc-site-post-detail",
      version: 1,
      entry: {
        _id: "root_site_post_detail",
        _component: "PostDetailPage",
        post: {
          id: "post-1",
          widgetId: POST_WIDGET_ID,
        },
        data: [
          {
            _id: "post_detail_section",
            _component: "PostDetailSection",
            post: {
              id: "$.post",
              key: "self",
              widgetId: "@easyblocks/document-data",
            },
            backLabel: "← Back to all articles",
            backHref: "/site/posts",
            showRelated: true,
          },
        ],
      },
    },
    {
      id: "doc-site-404",
      version: 1,
      entry: {
        _id: "root_site_404",
        _component: "StandardPage",
        data: [
          {
            _id: "error_404_section",
            _component: "ErrorStateSection",
            statusCode: "404",
            heading: "Page not found",
            message:
              "The page you are looking for does not exist, was removed, or its URL has changed.",
            primaryCtaLabel: "Back to Home",
            primaryCtaHref: "/site",
            secondaryCtaLabel: "Browse Blog",
            secondaryCtaHref: "/site/posts",
          },
        ],
      },
    },
    {
      id: "doc-site-500",
      version: 1,
      entry: {
        _id: "root_site_500",
        _component: "StandardPage",
        data: [
          {
            _id: "error_500_section",
            _component: "ErrorStateSection",
            statusCode: "500",
            heading: "Something went wrong",
            message:
              "An unexpected server error occurred while rendering this page. Please try again in a moment.",
            primaryCtaLabel: "Back to Home",
            primaryCtaHref: "/site",
            secondaryCtaLabel: "Open Studio",
            secondaryCtaHref: "/studio",
          },
        ],
      },
    },
  ];

  return {
    documents,
    pages,
    layouts,
    redirects,
    siteSettings,
  };
}
