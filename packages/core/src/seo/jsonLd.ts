import type {
  DynamicCollectionItem,
  PageRecord,
  PageStructuredDataConfig,
  ResolvedPageSeo,
  SiteSettings,
} from "../site/types";

export interface BuildJsonLdGraphArgs {
  siteSettings: SiteSettings;
  page?: PageRecord | null;
  seo: ResolvedPageSeo;
  dynamicItem?: DynamicCollectionItem | null;
  breadcrumbs?: Array<{ name: string; url: string }>;
}

/**
 * Safely serializes JSON-LD data for embedding inside `<script type="application/ld+json">`.
 * Escapes `<`, `>`, `&`, U+2028, and U+2029 to prevent XSS and JS parse issues.
 */
export function serializeJsonLd(
  data: Record<string, unknown> | Record<string, unknown>[]
): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function inferPageSchemaType(args: {
  preset?: PageStructuredDataConfig["preset"];
  dynamicItem?: DynamicCollectionItem | null;
}): Exclude<NonNullable<PageStructuredDataConfig["preset"]>, "none"> | null {
  const { preset, dynamicItem } = args;

  if (preset === "none") return null;
  if (preset) return preset;

  if (dynamicItem?.seo?.type === "article") return "BlogPosting";
  if (dynamicItem?.seo?.type === "product") return "Product";

  return "WebPage";
}

function buildFaqEntities(
  faqItems: NonNullable<PageStructuredDataConfig["faqItems"]>
): Record<string, unknown>[] {
  return faqItems.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  }));
}

/**
 * Builds an array of schema.org JSON-LD graph entries for a resolved page.
 */
export function buildJsonLdGraph(
  args: BuildJsonLdGraphArgs
): Record<string, unknown>[] {
  const { siteSettings, page, seo, dynamicItem, breadcrumbs } = args;
  const graph: Record<string, unknown>[] = [];

  const siteSeo = siteSettings.seo;
  const siteName = siteSeo.siteName || siteSettings.siteName || "";
  const siteUrl = (siteSeo.siteUrl || siteSettings.siteUrl || "").replace(
    /\/+$/,
    ""
  );
  const org = siteSeo.organization;
  const orgName = org?.name || siteName;

  // 1. Organization
  if (org || orgName) {
    const organizationSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Organization",
      ...(orgName ? { name: orgName } : {}),
      ...(org?.url || siteUrl ? { url: org?.url || siteUrl } : {}),
      ...(org?.logoUrl ? { logo: org.logoUrl } : {}),
      ...(org?.sameAs && org.sameAs.length > 0 ? { sameAs: org.sameAs } : {}),
      ...(org?.contactEmail
        ? {
            contactPoint: {
              "@type": "ContactPoint",
              email: org.contactEmail,
              contactType: "customer support",
            },
          }
        : {}),
    };
    graph.push(organizationSchema);
  }

  // 2. WebSite
  if (siteName || siteUrl) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      ...(siteName ? { name: siteName } : {}),
      ...(siteUrl ? { url: siteUrl } : {}),
    });
  }

  // 3. Page schema
  const structuredData = page?.seo?.structuredData;
  const faqItems = structuredData?.faqItems ?? [];
  const schemaType = inferPageSchemaType({
    preset: structuredData?.preset,
    dynamicItem,
  });

  let emittedFaqPage = false;

  if (schemaType) {
    if (schemaType === "Article" || schemaType === "BlogPosting") {
      const authorName = dynamicItem?.seo?.author ?? seo.openGraph.authors?.[0];
      const articleSchema: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": schemaType,
        headline: seo.rawTitle || seo.title,
        ...(seo.description ? { description: seo.description } : {}),
        url: seo.canonicalUrl,
        mainEntityOfPage: seo.canonicalUrl,
        ...(seo.openGraph.image ? { image: seo.openGraph.image } : {}),
        ...(seo.openGraph.publishedTime
          ? { datePublished: seo.openGraph.publishedTime }
          : {}),
        ...(seo.openGraph.modifiedTime
          ? { dateModified: seo.openGraph.modifiedTime }
          : {}),
        ...(authorName
          ? {
              author: {
                "@type": "Person",
                name: authorName,
              },
            }
          : {}),
        ...(orgName
          ? {
              publisher: {
                "@type": "Organization",
                name: orgName,
                ...(org?.logoUrl ? { logo: org.logoUrl } : {}),
              },
            }
          : {}),
        ...(seo.openGraph.tags && seo.openGraph.tags.length > 0
          ? { keywords: seo.openGraph.tags.join(", ") }
          : seo.keywords.length > 0
          ? { keywords: seo.keywords.join(", ") }
          : {}),
      };
      graph.push(articleSchema);
    } else if (schemaType === "Product") {
      graph.push({
        "@context": "https://schema.org",
        "@type": "Product",
        name: seo.rawTitle || seo.title,
        ...(seo.description ? { description: seo.description } : {}),
        url: seo.canonicalUrl,
        ...(seo.openGraph.image ? { image: seo.openGraph.image } : {}),
      });
    } else if (schemaType === "FAQPage") {
      if (faqItems.length > 0) {
        graph.push({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          name: seo.rawTitle || seo.title,
          url: seo.canonicalUrl,
          mainEntity: buildFaqEntities(faqItems),
        });
        emittedFaqPage = true;
      }
    } else {
      graph.push({
        "@context": "https://schema.org",
        "@type": schemaType,
        name: seo.rawTitle || seo.title,
        ...(seo.description ? { description: seo.description } : {}),
        url: seo.canonicalUrl,
        ...(seo.openGraph.image ? { image: seo.openGraph.image } : {}),
      });
    }
  }

  // 4. BreadcrumbList
  if (breadcrumbs && breadcrumbs.length > 0) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    });
  }

  // 5. FAQPage (if not already emitted via preset)
  if (!emittedFaqPage && faqItems.length > 0) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: buildFaqEntities(faqItems),
    });
  }

  // 6. Custom page JSON-LD
  if (
    structuredData?.customJsonLd &&
    typeof structuredData.customJsonLd === "object"
  ) {
    graph.push(structuredData.customJsonLd);
  }

  // 7. Dynamic item JSON-LD
  if (dynamicItem?.seo?.jsonLd && typeof dynamicItem.seo.jsonLd === "object") {
    graph.push(dynamicItem.seo.jsonLd);
  }

  return graph;
}
