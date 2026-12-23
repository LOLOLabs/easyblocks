import type {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
} from "@lololabs/easyblocks-core";
import type { PostRecord } from "./types";

export type { PostAuthor, PostCoverImage, PostRecord } from "./types";

function makeCoverSvg(opts: {
  bg: string;
  panel: string;
  accent: string;
  ink: string;
  kicker: string;
  label: string;
  motif: "grid" | "bars" | "layers" | "nodes" | "frames" | "brackets";
}): string {
  const { bg, panel, accent, ink, kicker, label, motif } = opts;

  let graphic = "";
  if (motif === "grid") {
    graphic = `
      <rect x="740" y="135" width="330" height="405" rx="20" fill="${panel}" stroke="${ink}" stroke-opacity="0.14" stroke-width="2"/>
      <rect x="772" y="170" width="124" height="100" rx="10" fill="${accent}" fill-opacity="0.9"/>
      <rect x="912" y="170" width="126" height="100" rx="10" fill="${ink}" fill-opacity="0.08"/>
      <rect x="772" y="286" width="266" height="20" rx="6" fill="${ink}" fill-opacity="0.18"/>
      <rect x="772" y="320" width="210" height="14" rx="6" fill="${ink}" fill-opacity="0.1"/>
      <rect x="772" y="366" width="124" height="140" rx="10" fill="${ink}" fill-opacity="0.07"/>
      <rect x="912" y="366" width="126" height="140" rx="10" fill="${accent}" fill-opacity="0.18"/>
    `;
  } else if (motif === "bars") {
    graphic = `
      <rect x="740" y="135" width="330" height="405" rx="20" fill="${panel}" stroke="${ink}" stroke-opacity="0.14" stroke-width="2"/>
      <rect x="786" y="360" width="46" height="130" rx="8" fill="${ink}" fill-opacity="0.15"/>
      <rect x="854" y="295" width="46" height="195" rx="8" fill="${ink}" fill-opacity="0.28"/>
      <rect x="922" y="220" width="46" height="270" rx="8" fill="${accent}"/>
      <rect x="990" y="180" width="46" height="310" rx="8" fill="${ink}" fill-opacity="0.88"/>
      <line x1="772" y1="490" x2="1044" y2="490" stroke="${ink}" stroke-opacity="0.25" stroke-width="2"/>
      <circle cx="809" cy="340" r="6" fill="${accent}"/>
      <circle cx="877" cy="275" r="6" fill="${accent}"/>
      <circle cx="945" cy="200" r="6" fill="${ink}"/>
      <circle cx="1013" cy="160" r="6" fill="${accent}"/>
    `;
  } else if (motif === "layers") {
    graphic = `
      <rect x="758" y="160" width="294" height="118" rx="16" fill="${ink}" fill-opacity="0.88"/>
      <rect x="784" y="206" width="120" height="14" rx="5" fill="${panel}" fill-opacity="0.85"/>
      <rect x="784" y="232" width="180" height="10" rx="5" fill="${panel}" fill-opacity="0.4"/>
      <rect x="758" y="296" width="294" height="118" rx="16" fill="${accent}"/>
      <rect x="784" y="342" width="150" height="14" rx="5" fill="#ffffff" fill-opacity="0.92"/>
      <rect x="784" y="368" width="210" height="10" rx="5" fill="#ffffff" fill-opacity="0.55"/>
      <rect x="758" y="432" width="294" height="118" rx="16" fill="${panel}" stroke="${ink}" stroke-opacity="0.18" stroke-width="2"/>
      <rect x="784" y="478" width="136" height="14" rx="5" fill="${ink}" fill-opacity="0.72"/>
      <rect x="784" y="504" width="194" height="10" rx="5" fill="${ink}" fill-opacity="0.22"/>
    `;
  } else if (motif === "nodes") {
    graphic = `
      <rect x="740" y="135" width="330" height="405" rx="20" fill="${panel}" stroke="${ink}" stroke-opacity="0.14" stroke-width="2"/>
      <line x1="825" y1="225" x2="985" y2="275" stroke="${ink}" stroke-opacity="0.25" stroke-width="3"/>
      <line x1="825" y1="225" x2="865" y2="410" stroke="${ink}" stroke-opacity="0.25" stroke-width="3"/>
      <line x1="985" y1="275" x2="965" y2="455" stroke="${accent}" stroke-width="3"/>
      <line x1="865" y1="410" x2="965" y2="455" stroke="${ink}" stroke-opacity="0.25" stroke-width="3"/>
      <circle cx="825" cy="225" r="34" fill="${ink}"/>
      <circle cx="985" cy="275" r="42" fill="${accent}"/>
      <circle cx="865" cy="410" r="28" fill="${ink}" fill-opacity="0.2"/>
      <circle cx="965" cy="455" r="32" fill="${ink}" fill-opacity="0.82"/>
      <circle cx="825" cy="225" r="10" fill="#ffffff"/>
      <circle cx="985" cy="275" r="12" fill="#ffffff"/>
    `;
  } else if (motif === "frames") {
    graphic = `
      <rect x="740" y="135" width="330" height="405" rx="20" fill="${panel}" stroke="${ink}" stroke-opacity="0.14" stroke-width="2"/>
      <rect x="770" y="165" width="270" height="44" rx="10" fill="${ink}"/>
      <circle cx="794" cy="187" r="6" fill="${accent}"/>
      <circle cx="814" cy="187" r="6" fill="#ffffff" fill-opacity="0.45"/>
      <circle cx="834" cy="187" r="6" fill="#ffffff" fill-opacity="0.25"/>
      <rect x="770" y="229" width="270" height="190" rx="12" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="10 8"/>
      <rect x="794" y="253" width="222" height="60" rx="8" fill="${accent}" fill-opacity="0.16"/>
      <rect x="794" y="329" width="104" height="66" rx="8" fill="${ink}" fill-opacity="0.09"/>
      <rect x="912" y="329" width="104" height="66" rx="8" fill="${ink}" fill-opacity="0.09"/>
      <rect x="770" y="439" width="270" height="72" rx="10" fill="${ink}" fill-opacity="0.08"/>
    `;
  } else {
    graphic = `
      <rect x="740" y="135" width="330" height="405" rx="20" fill="${ink}"/>
      <text x="792" y="302" font-family="ui-monospace, monospace" font-size="78" font-weight="700" fill="${accent}">&lt;/&gt;</text>
      <rect x="790" y="346" width="192" height="12" rx="5" fill="#f8f7f4" fill-opacity="0.72"/>
      <rect x="790" y="374" width="224" height="12" rx="5" fill="#f8f7f4" fill-opacity="0.35"/>
      <rect x="790" y="402" width="148" height="12" rx="5" fill="${accent}" fill-opacity="0.85"/>
      <rect x="790" y="430" width="184" height="12" rx="5" fill="#f8f7f4" fill-opacity="0.24"/>
      <rect x="790" y="476" width="110" height="28" rx="14" fill="#f8f7f4" fill-opacity="0.14"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675" role="img" aria-label="${label}">
    <rect width="1200" height="675" fill="${bg}"/>
    <circle cx="110" cy="610" r="220" fill="${accent}" fill-opacity="0.08"/>
    <rect x="78" y="84" width="1200" height="1" fill="${ink}" fill-opacity="0.08"/>
    <rect x="78" y="150" width="118" height="34" rx="17" fill="${accent}"/>
    <text x="137" y="172" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="#ffffff">${kicker}</text>
    <text x="78" y="276" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="56" font-weight="800" letter-spacing="-1.6" fill="${ink}">${label}</text>
    <rect x="78" y="316" width="76" height="5" rx="2.5" fill="${accent}"/>
    <text x="78" y="378" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="22" font-weight="500" fill="${ink}" fill-opacity="0.62">Easyblocks Editorial · Multi-Page &amp; SEO Guide</text>
    <text x="78" y="592" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="600" letter-spacing="1" fill="${ink}" fill-opacity="0.46">EASYBLOCKS SDK SHOWCASE</text>
    ${graphic}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const POSTS: PostRecord[] = [
  {
    id: "post-core-web-vitals",
    slug: "core-web-vitals-visual-builders",
    title: "Passing Core Web Vitals With Visual Page Builders",
    excerpt:
      "How zero-copy iframes, server-rendered markup, and predictable image aspect ratios keep Largest Contentful Paint under two seconds.",
    content: [
      "Visual page builders have historically struggled with production performance. Editors drag freely on a canvas, publish bloated client bundles, and ship megabytes of layout JavaScript just to render static marketing copy. When search engines measure Largest Contentful Paint and Cumulative Layout Shift on mid-tier mobile hardware, those architectural shortcuts immediately hurt rankings.",
      "The solution starts with separating the authoring runtime from the delivery runtime. By rendering published pages strictly on the server with React Server Components, visitors receive complete HTML on the very first byte. Zero drag-and-drop listeners, selection overlays, or schema validators ever ship to production users.",
      "Image discipline matters just as much as bundle size. Every hero and card visual should carry explicit width, height, and CSS aspect-ratio declarations before the network request finishes. Marking above-the-fold media with high fetch priority while lazy-loading secondary sections prevents bandwidth contention during initial page paint.",
      "Offscreen paint containment offers a quiet win for long editorial layouts. Applying content-visibility auto with an explicit intrinsic block size lets the browser skip layout and paint work for sections far below the viewport while preserving smooth anchor jumps and accurate scrollbars.",
      "Finally, treat performance budgets as part of the component contract. When every section component enforces predictable spacing, restrained typography, and lightweight inline styles, editors gain complete creative freedom without accidentally regressing Core Web Vitals after launch.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f8f7f4",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "PERF",
        label: "Core Web Vitals",
        motif: "bars",
      }),
      alt: "Editorial chart illustration representing improving Core Web Vitals scores",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Maya Lin",
      role: "Principal Performance Engineer",
    },
    category: "Performance",
    publishedAt: "2026-10-14",
    updatedAt: "2026-10-20",
    readingTime: "6 min read",
    tags: ["Core Web Vitals", "SSR", "LCP", "Performance"],
    published: true,
  },
  {
    id: "post-dynamic-routing",
    slug: "dynamic-routing-for-editorial-sites",
    title: "Designing Dynamic Routes That Scale Beyond Static Pages",
    excerpt:
      "Bind one visual template to an entire collection of articles or products with clean slugs, deterministic metadata, and instant previews.",
    content: [
      "Hardcoding individual pages works for a five-page launch site, yet editorial teams quickly outgrow manual duplication. As soon as you manage dozens of blog posts, case studies, or product guides, every layout tweak turns into a risky copy-paste chore across separate documents.",
      "Dynamic route patterns solve this by pairing a single reusable template with a typed collection definition. A route pattern like /site/posts/[slug] declares which URL parameter maps to which root data prop, letting editors design the article layout once inside the studio canvas while switching live preview records on demand.",
      "Deterministic slug resolution is the backbone of healthy dynamic routing. Each collection implements clean list, slug lookup, and ID lookup helpers so both runtime rendering and automated sitemap generation agree on every canonical URL. Draft items stay hidden from public routes and XML sitemaps until explicitly marked published.",
      "Graceful empty states keep the authoring experience sharp. When a template is opened without a preview record selected, components should explain clearly how to pick a sample item in the Dynamic Preview Bar rather than throwing runtime errors or collapsing to a blank canvas.",
      "Because metadata is resolved from the same collection item as the rendered body, titles, excerpts, author attributions, and article timestamps never drift out of sync. One source of truth powers both the human reading experience and every search crawler visiting the site.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f2f0ea",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "ROUTING",
        label: "Dynamic Routes",
        motif: "nodes",
      }),
      alt: "Connected node diagram illustrating dynamic route resolution and collection binding",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Daniel Okafor",
      role: "Staff Frontend Architect",
    },
    category: "Architecture",
    publishedAt: "2026-10-08",
    updatedAt: "2026-10-12",
    readingTime: "5 min read",
    tags: ["Dynamic Routing", "Collections", "Next.js", "CMS"],
    published: true,
  },
  {
    id: "post-structured-data",
    slug: "structured-data-json-ld-playbook",
    title: "A Practical JSON-LD Structured Data Playbook",
    excerpt:
      "Generate accurate Article, BreadcrumbList, and WebSite schema automatically from your page documents without manual script tags.",
    content: [
      "Search engines no longer rely solely on visible headings to understand what a page represents. Rich snippets, article dates, author bylines, and breadcrumb trails depend on clean JSON-LD graphs embedded directly inside the document head. Writing those payloads by hand across templates almost always produces stale fields or syntax mistakes.",
      "Automating structured data at the page-resolution layer guarantees accuracy. When the server already holds the site settings, resolved canonical URL, and active dynamic collection item, emitting a compliant schema graph requires zero manual bookkeeping from content authors.",
      "For editorial articles, include headline, description, image URL, publication and modification timestamps, author name, and publisher details. Pair that Article entity with a BreadcrumbList reflecting the actual navigation hierarchy from the homepage through the index to the current post.",
      "Avoid fabricating schema fields you do not render visibly on the page. Search engines penalize misleading markup, and validators will flag mismatches between hidden JSON-LD properties and the visible document. Derive every field from real content props so structured data stays honest by construction.",
      "Finally, sanitize serialized JSON carefully before embedding it in script tags, and verify rendered output periodically during QA checks. Consistent, trustworthy structured data compounds quietly over time, improving click-through rates whenever your articles appear in search results.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f8f7f4",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "SCHEMA",
        label: "Structured Data",
        motif: "brackets",
      }),
      alt: "Minimal dark code card graphic symbolizing JSON-LD structured data",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Sofia Alvarez",
      role: "Technical SEO Lead",
    },
    category: "SEO",
    publishedAt: "2026-09-29",
    updatedAt: "2026-10-03",
    readingTime: "7 min read",
    tags: ["JSON-LD", "Schema.org", "Technical SEO", "Rich Results"],
    published: true,
  },
  {
    id: "post-reusable-layouts",
    slug: "multi-page-layouts-with-page-slots",
    title: "Multi-Page Layouts With Shared Headers, Footers, and Page Slots",
    excerpt:
      "Compose persistent site chrome once in a layout document and project every route seamlessly through an editable page slot.",
    content: [
      "Consistent navigation is one of the strongest usability and crawlability signals on any multi-page site. Visitors expect the header, primary links, call-to-action button, and footer to remain stable as they move from a landing page to an article archive or a system error screen.",
      "Instead of repeating header and footer instances inside every individual page JSON, Easyblocks models shared chrome as a dedicated SiteLayout document. Inside that layout sits a single page slot marking exactly where the matched route content renders during server assembly.",
      "Editors can refine global navigation links, toggle sticky positioning, or update legal footer copy once and watch every page in the site reflect the change immediately. Meanwhile, page authors remain focused strictly on the content sections inside their assigned route.",
      "Layout composition also supports clean fallback strategies. A default layout wraps standard marketing pages, dynamic article routes, and 404 screens alike, ensuring dead links still offer clear pathways back to the homepage or latest writing.",
      "When evaluating visual builders for production sites, check whether layouts are true first-class documents rather than copy-pasted symbol blocks. Genuine slot-based composition dramatically reduces maintenance debt and keeps internal linking uniform across hundreds of URLs.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f4f2ec",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "LAYOUT",
        label: "Shared Layouts",
        motif: "frames",
      }),
      alt: "Wireframe layout illustration showing header, dashed page slot, and footer regions",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Henrik Lindholm",
      role: "Design Systems Engineer",
    },
    category: "Architecture",
    publishedAt: "2026-09-18",
    updatedAt: "2026-09-22",
    readingTime: "5 min read",
    tags: ["Layouts", "Page Slots", "Navigation", "Design Systems"],
    published: true,
  },
  {
    id: "post-semantic-html",
    slug: "semantic-html-for-accessible-seo",
    title: "Why Semantic HTML Still Wins for Accessibility and Search",
    excerpt:
      "Practical patterns for heading hierarchy, landmark regions, descriptive alt text, and accessible navigation links in custom components.",
    content: [
      "Modern design tools make it effortless to render a page composed entirely of nested divs and styled spans. Visually the result may look crisp, yet screen readers, keyboard users, and search indexers lose the structural map that makes content navigable and unambiguous.",
      "Start every component with the right HTML landmark. Headers wrap primary navigation inside a nav element with an explicit aria-label. Main page content sits inside semantic section and article boundaries. Footers anchor secondary links and copyright details cleanly at the bottom of the document.",
      "Heading hierarchy deserves strict discipline across reusable sections. Reserve h1 exclusively for the primary topic of a page, and allow listing components to switch between h1 on dedicated index routes and h2 when embedded beneath a hero banner. Never choose a heading tag solely to shrink or enlarge font size.",
      "Links and media complete the accessibility contract. Navigation items should always be real anchor elements with clear href targets rather than clickable divs, enabling prefetching, middle-click tabs, and proper link-equity discovery. Every informative image carries purposeful alt text written for human comprehension.",
      "Building semantic structure directly into component definitions removes guesswork for editors. No matter how sections are reordered on the canvas, the published HTML remains clean, accessible, and effortless for both people and crawlers to parse.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f8f7f4",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "HTML",
        label: "Semantic HTML",
        motif: "layers",
      }),
      alt: "Stacked semantic layer blocks representing accessible HTML landmarks",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Priya Nair",
      role: "Accessibility Specialist",
    },
    category: "Accessibility",
    publishedAt: "2026-09-09",
    updatedAt: "2026-09-14",
    readingTime: "6 min read",
    tags: ["Accessibility", "Semantic HTML", "WCAG", "SEO"],
    published: true,
  },
  {
    id: "post-internal-linking",
    slug: "internal-linking-and-crawl-budget",
    title: "Internal Linking Architecture for Fast Editorial Discovery",
    excerpt:
      "Connect index archives, category badges, related posts, and clean 404 recovery paths so search bots reach every article reliably.",
    content: [
      "Publishing thoughtful articles means little if crawlers struggle to discover them or understand how topics relate. Internal links distribute authority from high-traffic entry pages down into deeper evergreen guides, reducing orphan URLs and shortening crawl depth across your entire domain.",
      "Every article archive should render clean anchor links directly inside responsive card grids. Avoiding JavaScript-only click handlers ensures both search spiders and privacy-focused browsers can follow paths straight from /site/posts to each article slug without executing scripts.",
      "Related reading sections at the end of every post turn single-visit readers into engaged explorers while reinforcing topical clusters. Showing two or three sibling articles with concise excerpts and clear metadata keeps bounce rates low and helps search engines map subject expertise.",
      "System error pages play an underappreciated role in crawl hygiene. A well-crafted 404 page returns the proper HTTP status code, avoids soft-404 indexing traps, and guides visitors smoothly back toward the homepage and active article archive using high-contrast call-to-action links.",
      "Review your internal link graph periodically alongside your sitemap. When every published post is reachable within three clicks of the homepage and linked contextually from peers, indexing becomes faster, steadier, and more resilient as your library grows.",
    ],
    coverImage: {
      url: makeCoverSvg({
        bg: "#f2f1ec",
        panel: "#ffffff",
        accent: "#e04826",
        ink: "#111318",
        kicker: "GROWTH",
        label: "Internal Linking",
        motif: "grid",
      }),
      alt: "Editorial card grid graphic illustrating interconnected blog articles",
      width: 1200,
      height: 675,
    },
    author: {
      name: "Tomasz Kowalski",
      role: "Search & Content Strategist",
    },
    category: "SEO",
    publishedAt: "2026-08-28",
    updatedAt: "2026-09-02",
    readingTime: "5 min read",
    tags: ["Internal Linking", "Sitemaps", "Crawl Budget", "SEO"],
    published: true,
  },
];

export function getAllPosts(options?: {
  category?: string;
  query?: string;
  limit?: number;
  includeDrafts?: boolean;
}): PostRecord[] {
  let result = options?.includeDrafts
    ? [...POSTS]
    : POSTS.filter((post) => post.published);

  if (options?.category && options.category.trim().length > 0) {
    const normalized = options.category.trim().toLowerCase();
    result = result.filter(
      (post) => post.category.toLowerCase() === normalized
    );
  }

  if (options?.query && options.query.trim().length > 0) {
    const q = options.query.trim().toLowerCase();
    result = result.filter(
      (post) =>
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }

  if (typeof options?.limit === "number" && options.limit > 0) {
    result = result.slice(0, options.limit);
  }

  return result;
}

export function getPostBySlug(slug: string): PostRecord | null {
  if (!slug) {
    return null;
  }
  const normalized = slug.trim().toLowerCase();
  return POSTS.find((post) => post.slug.toLowerCase() === normalized) ?? null;
}

export function getPostById(id: string): PostRecord | null {
  if (!id) {
    return null;
  }
  return POSTS.find((post) => post.id === id) ?? null;
}

export function postToDynamicCollectionItem(
  post: PostRecord
): DynamicCollectionItem {
  return {
    id: post.id,
    slug: post.slug,
    label: post.title,
    updatedAt: post.updatedAt,
    published: post.published,
    data: {
      self: {
        type: "post",
        value: post,
      },
      title: {
        type: "text",
        value: post.title,
      },
      excerpt: {
        type: "text",
        value: post.excerpt,
      },
      authorName: {
        type: "text",
        value: post.author.name,
      },
      category: {
        type: "text",
        value: post.category,
      },
      publishedAt: {
        type: "text",
        value: post.publishedAt,
      },
      readingTime: {
        type: "text",
        value: post.readingTime,
      },
      coverImage: {
        type: "@easyblocks/image",
        value: {
          url: post.coverImage.url,
          alt: post.coverImage.alt,
          aspectRatio: post.coverImage.width / post.coverImage.height,
          mimeType: "image/svg+xml",
          srcset: [
            {
              w: post.coverImage.width,
              h: post.coverImage.height,
              url: post.coverImage.url,
            },
          ],
        },
      },
    },
    seo: {
      title: post.title,
      description: post.excerpt,
      image: post.coverImage.url,
      imageAlt: post.coverImage.alt,
      type: "article",
      publishedTime: `${post.publishedAt}T00:00:00.000Z`,
      modifiedTime: `${post.updatedAt}T00:00:00.000Z`,
      author: post.author.name,
      section: post.category,
      tags: post.tags,
    },
  };
}

export const postsCollection: DynamicCollectionDefinition = {
  id: "posts",
  label: "Blog Posts",
  paramName: "slug",
  rootParamProp: "post",
  listItems: async (opts) => {
    const items = getAllPosts({
      query: opts?.query,
      limit: opts?.limit,
    });
    return items.map(postToDynamicCollectionItem);
  },
  getItemBySlug: async (slug) => {
    const post = getPostBySlug(slug);
    return post ? postToDynamicCollectionItem(post) : null;
  },
  getItemById: async (id) => {
    const post = getPostById(id);
    return post ? postToDynamicCollectionItem(post) : null;
  },
};
