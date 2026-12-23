import type { InternalComponentDefinitions } from "../compiler/types";
import type {
  ExternalData,
  NoCodeComponentEntry,
  PageRecord,
  ResolvedPageSeo,
  SeoAuditIssue,
  SeoAuditResult,
  SiteSettings,
} from "../types";

export interface AuditPageSeoArgs {
  page?: PageRecord | null;
  siteSettings: SiteSettings;
  entry?: NoCodeComponentEntry | null;
  resolvedSeo: ResolvedPageSeo;
  externalData?: ExternalData;
  allPages?: PageRecord[];
  definitions?: InternalComponentDefinitions;
}

interface HeadingFinding {
  level: number;
  path: string;
}

interface ImageFinding {
  path: string;
  hasAlt: boolean;
}

interface LinkFinding {
  path: string;
  url: string;
}

interface TraversalStats {
  headings: HeadingFinding[];
  images: ImageFinding[];
  links: LinkFinding[];
  wordCount: number;
}

const SKIP_TEXT_KEYS = new Set([
  "_id",
  "_component",
  "id",
  "widgetId",
  "tokenId",
  "key",
  "url",
  "href",
  "src",
  "color",
  "backgroundColor",
  "accessibilityRole",
  "target",
  "rel",
  "type",
  "aspectRatio",
  "objectFit",
  "align",
  "direction",
  "size",
  "variant",
  "role",
  "slug",
  "alt",
  "mimeType",
  "className",
  "style",
  "name",
  "valueType",
  "device",
  "breakpoint",
]);

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function countWords(text: string): number {
  const stripped = text.replace(/<[^>]+>/g, " ").trim();
  if (!stripped) return 0;
  return stripped.split(/\s+/).filter(Boolean).length;
}

function isLocalTextRef(value: Record<string, any>): boolean {
  return (
    value.widgetId === "@easyblocks/local-text" ||
    (typeof value.id === "string" &&
      value.id.startsWith("local.") &&
      isPlainObject(value.value))
  );
}

function isExternalRef(
  value: Record<string, any>
): value is { id: string; widgetId: string; key?: string } {
  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.widgetId === "string" &&
    value.widgetId !== "@easyblocks/local-text"
  );
}

function extractLocalizedString(
  localized: Record<string, any>,
  preferredLocale: string
): string | null {
  if (
    preferredLocale &&
    typeof localized[preferredLocale] === "string" &&
    localized[preferredLocale].trim().length > 0
  ) {
    return localized[preferredLocale];
  }

  for (const val of Object.values(localized)) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }

  return null;
}

function resolveExternalValue(
  ref: { id: string; widgetId: string; key?: string },
  externalData?: ExternalData
): unknown {
  if (!externalData) return undefined;
  const entry = externalData[ref.id];
  if (!entry || "error" in entry) return undefined;

  if (ref.key && entry.type === "object" && isPlainObject(entry.value)) {
    const field = entry.value[ref.key];
    return isPlainObject(field) && "value" in field ? field.value : field;
  }

  return entry.value;
}

function resolveAltText(
  candidate: unknown,
  preferredLocale: string,
  externalData?: ExternalData
): boolean {
  if (typeof candidate === "string") {
    return candidate.trim().length > 0;
  }

  if (isPlainObject(candidate)) {
    if (isLocalTextRef(candidate) && isPlainObject(candidate.value)) {
      const str = extractLocalizedString(candidate.value, preferredLocale);
      return Boolean(str && str.trim().length > 0);
    }

    if (isExternalRef(candidate)) {
      const resolved = resolveExternalValue(candidate, externalData);
      if (typeof resolved === "string") return resolved.trim().length > 0;
      if (isPlainObject(resolved) && typeof resolved.alt === "string") {
        return resolved.alt.trim().length > 0;
      }
      return false;
    }

    if (typeof candidate.alt === "string") {
      return candidate.alt.trim().length > 0;
    }

    if (isPlainObject(candidate.alt)) {
      return resolveAltText(candidate.alt, preferredLocale, externalData);
    }
  }

  return false;
}

function joinPath(base: string, segment: string | number): string {
  return base ? `${base}.${segment}` : String(segment);
}

function traverseEntry(
  node: unknown,
  path: string,
  stats: TraversalStats,
  preferredLocale: string,
  visited: WeakSet<object>,
  externalData?: ExternalData,
  parentIsImageComponent = false
): void {
  if (node === null || node === undefined) return;

  if (Array.isArray(node)) {
    if (visited.has(node)) return;
    visited.add(node);
    for (let i = 0; i < node.length; i++) {
      traverseEntry(
        node[i],
        joinPath(path, i),
        stats,
        preferredLocale,
        visited,
        externalData,
        false
      );
    }
    return;
  }

  if (!isPlainObject(node)) return;
  if (visited.has(node)) return;
  visited.add(node);

  // Heading detection via accessibilityRole
  if (typeof node.accessibilityRole === "string") {
    const match = /^h([1-6])$/i.exec(node.accessibilityRole.trim());
    if (match) {
      stats.headings.push({
        level: Number(match[1]),
        path: path || "root",
      });
    }
  }

  // Image component detection
  const isImageComponent =
    typeof node._component === "string" &&
    node._component.toLowerCase().includes("image");

  if (isImageComponent) {
    const hasAlt =
      resolveAltText(node.alt, preferredLocale, externalData) ||
      (isPlainObject(node.image) &&
        resolveAltText(node.image, preferredLocale, externalData)) ||
      (isPlainObject(node.src) &&
        resolveAltText(node.src, preferredLocale, externalData));
    stats.images.push({
      path: path || "root",
      hasAlt,
    });
  }

  // Inspect props
  for (const [key, value] of Object.entries(node)) {
    if (value === null || value === undefined) continue;
    const childPath = joinPath(path, key);

    // Link detection
    if ((key === "url" || key === "href") && typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        stats.links.push({ path: childPath, url: trimmed });
      }
      continue;
    }

    if (
      (key === "url" || key === "href") &&
      isPlainObject(value) &&
      isExternalRef(value)
    ) {
      const resolved = resolveExternalValue(value, externalData);
      if (typeof resolved === "string" && resolved.trim().length > 0) {
        stats.links.push({ path: childPath, url: resolved.trim() });
      }
      continue;
    }

    // Image prop detection (avoid double-counting when parent is already an image component)
    if (key === "image" && !isImageComponent && !parentIsImageComponent) {
      if (isPlainObject(value)) {
        const hasAlt =
          resolveAltText(value, preferredLocale, externalData) ||
          resolveAltText(node.alt, preferredLocale, externalData);
        stats.images.push({
          path: childPath,
          hasAlt,
        });
      }
      continue;
    }

    // Local text reference
    if (isPlainObject(value) && isLocalTextRef(value)) {
      if (isPlainObject(value.value)) {
        const text = extractLocalizedString(value.value, preferredLocale);
        if (text) {
          stats.wordCount += countWords(text);
        }
      }
      continue;
    }

    // External reference
    if (isPlainObject(value) && isExternalRef(value)) {
      const resolved = resolveExternalValue(value, externalData);
      if (typeof resolved === "string" && !SKIP_TEXT_KEYS.has(key)) {
        stats.wordCount += countWords(resolved);
      }
      continue;
    }

    // Plain string value
    if (typeof value === "string") {
      if (!SKIP_TEXT_KEYS.has(key) && !/^https?:\/\//i.test(value.trim())) {
        // Ignore pure CSS/color-like hex tokens
        if (!/^#[0-9a-f]{3,8}$/i.test(value.trim())) {
          stats.wordCount += countWords(value);
        }
      }
      continue;
    }

    // Recurse into nested objects / arrays
    if (isPlainObject(value) || Array.isArray(value)) {
      traverseEntry(
        value,
        childPath,
        stats,
        preferredLocale,
        visited,
        externalData,
        isImageComponent
      );
    }
  }
}

function normalizePathForMatch(rawPath: string): string {
  const withoutQueryOrHash = rawPath.split(/[?#]/)[0] || "/";
  const collapsed = withoutQueryOrHash.trim().replace(/\/+/g, "/");
  if (!collapsed || collapsed === "/") return "/";
  const withLeading = collapsed.startsWith("/") ? collapsed : `/${collapsed}`;
  return withLeading.replace(/\/+$/, "") || "/";
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function routePatternMatches(pattern: string, targetPath: string): boolean {
  const normPattern = normalizePathForMatch(pattern);
  const normTarget = normalizePathForMatch(targetPath);

  if (normPattern === normTarget) return true;
  if (!normPattern.includes("[")) return false;

  const regexBody = normPattern
    .split("/")
    .map((segment) => {
      if (/^\[\[\.\.\.[^\]]+\]\]$/.test(segment)) {
        return "(?:.+)?";
      }
      if (/^\[\.\.\.[^\]]+\]$/.test(segment)) {
        return ".+";
      }
      if (/^\[[^\]]+\]$/.test(segment)) {
        return "[^/]+";
      }
      return escapeRegex(segment);
    })
    .join("/");

  const regex = new RegExp(`^${regexBody}$`);
  return regex.test(normTarget);
}

function isValidInternalLink(url: string, allPages: PageRecord[]): boolean {
  const normUrl = normalizePathForMatch(url);
  for (const page of allPages) {
    if (routePatternMatches(page.path, normUrl)) return true;
    if (page.localizedPaths) {
      for (const locPath of Object.values(page.localizedPaths)) {
        if (routePatternMatches(locPath, normUrl)) return true;
      }
    }
  }
  return false;
}

function computeGrade(score: number): SeoAuditResult["grade"] {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

/**
 * Runs a comprehensive, framework-agnostic SEO & accessibility audit on a page.
 */
export function auditPageSeo(args: AuditPageSeoArgs): SeoAuditResult {
  const { page, siteSettings, entry, resolvedSeo, externalData, allPages } =
    args;

  const issues: SeoAuditIssue[] = [];
  let issueSeq = 0;
  const pushIssue = (issue: Omit<SeoAuditIssue, "id">) => {
    issueSeq += 1;
    issues.push({ id: `${issue.code}-${issueSeq}`, ...issue });
  };

  const stats: TraversalStats = {
    headings: [],
    images: [],
    links: [],
    wordCount: 0,
  };

  if (entry) {
    traverseEntry(
      entry,
      "",
      stats,
      resolvedSeo.openGraph.locale,
      new WeakSet<object>(),
      externalData
    );
  }

  // 1. Title
  const titleLen = resolvedSeo.title.trim().length;
  if (titleLen === 0) {
    pushIssue({
      code: "title-missing",
      severity: "error",
      category: "metadata",
      message: "Page title is missing.",
      recommendation:
        "Provide a descriptive title between 30 and 60 characters.",
    });
  } else if (titleLen < 30) {
    pushIssue({
      code: "title-too-short",
      severity: "warning",
      category: "metadata",
      message: `Page title is short (${titleLen} characters).`,
      recommendation: "Aim for a title between 30 and 60 characters.",
    });
  } else if (titleLen > 60) {
    pushIssue({
      code: "title-too-long",
      severity: "warning",
      category: "metadata",
      message: `Page title may be truncated in search results (${titleLen} characters).`,
      recommendation: "Keep the title at or under 60 characters.",
    });
  } else {
    pushIssue({
      code: "title-optimal",
      severity: "pass",
      category: "metadata",
      message: `Page title length is optimal (${titleLen} characters).`,
    });
  }

  // 2. Description
  const descLen = resolvedSeo.description.trim().length;
  if (descLen === 0) {
    pushIssue({
      code: "description-missing",
      severity: "error",
      category: "metadata",
      message: "Meta description is missing.",
      recommendation:
        "Add a compelling meta description between 70 and 160 characters.",
    });
  } else if (descLen < 70) {
    pushIssue({
      code: "description-too-short",
      severity: "warning",
      category: "metadata",
      message: `Meta description is short (${descLen} characters).`,
      recommendation: "Expand the description to 70–160 characters.",
    });
  } else if (descLen > 160) {
    pushIssue({
      code: "description-too-long",
      severity: "warning",
      category: "metadata",
      message: `Meta description may be truncated (${descLen} characters).`,
      recommendation: "Trim the description to 160 characters or fewer.",
    });
  } else {
    pushIssue({
      code: "description-optimal",
      severity: "pass",
      category: "metadata",
      message: `Meta description length is optimal (${descLen} characters).`,
    });
  }

  // 3. OG Image
  if (!resolvedSeo.openGraph.image) {
    pushIssue({
      code: "og-image-missing",
      severity: "warning",
      category: "social",
      message: "Open Graph image is missing.",
      recommendation:
        "Set an OG image (1200×630 recommended) for social sharing.",
    });
  } else {
    pushIssue({
      code: "og-image-present",
      severity: "pass",
      category: "social",
      message: "Open Graph image is configured.",
    });
  }

  // 4. Canonical URL
  if (/^https?:\/\/\S+$/i.test(resolvedSeo.canonicalUrl)) {
    pushIssue({
      code: "canonical-valid",
      severity: "pass",
      category: "technical",
      message: "Canonical URL is a valid absolute URL.",
    });
  } else {
    pushIssue({
      code: "canonical-invalid",
      severity: "warning",
      category: "technical",
      message: "Canonical URL is missing or not an absolute URL.",
      recommendation:
        "Configure `siteUrl` in site settings or specify an absolute canonical URL.",
    });
  }

  // 5. Robots
  if (
    page &&
    page.status === "published" &&
    page.kind !== "system" &&
    !resolvedSeo.robots.index
  ) {
    pushIssue({
      code: "robots-noindex-published",
      severity: "error",
      category: "technical",
      message:
        "Published page is set to noindex and will not appear in search.",
      recommendation: "Enable indexing unless this page should stay hidden.",
    });
  } else {
    pushIssue({
      code: "robots-ok",
      severity: "pass",
      category: "technical",
      message: "Robots directive matches page visibility.",
    });
  }

  // 6. Headings
  const h1Count = stats.headings.filter((h) => h.level === 1).length;
  const isSystemPage = page?.kind === "system";

  if (!isSystemPage) {
    if (h1Count === 0) {
      pushIssue({
        code: "h1-missing",
        severity: "error",
        category: "content",
        message: "Page is missing an H1 heading.",
        recommendation: "Add a single H1 heading summarizing the page topic.",
      });
    } else if (h1Count > 1) {
      pushIssue({
        code: "h1-multiple",
        severity: "warning",
        category: "content",
        message: `Page contains ${h1Count} H1 headings.`,
        recommendation: "Use exactly one H1 heading per page.",
      });
    } else {
      pushIssue({
        code: "h1-single",
        severity: "pass",
        category: "content",
        message: "Page has exactly one H1 heading.",
      });
    }
  }

  for (let i = 1; i < stats.headings.length; i++) {
    const prev = stats.headings[i - 1];
    const curr = stats.headings[i];
    if (curr.level > prev.level + 1) {
      pushIssue({
        code: "heading-level-skipped",
        severity: "warning",
        category: "accessibility",
        message: `Heading level skipped from H${prev.level} to H${curr.level}.`,
        recommendation:
          "Maintain a sequential heading hierarchy without skipping levels.",
        path: curr.path,
      });
    }
  }

  // 7. Images & alt text
  const imagesMissingAlt = stats.images.filter((img) => !img.hasAlt);
  for (const img of imagesMissingAlt) {
    pushIssue({
      code: "image-missing-alt",
      severity: "warning",
      category: "accessibility",
      message: "Image is missing descriptive alt text.",
      recommendation: "Provide alt text describing the image content.",
      path: img.path,
    });
  }
  if (stats.images.length > 0 && imagesMissingAlt.length === 0) {
    pushIssue({
      code: "images-alt-ok",
      severity: "pass",
      category: "accessibility",
      message: "All detected images include alt text.",
    });
  }

  // 8. Word count (thin content on published static pages)
  if (page && page.status === "published" && page.kind === "static") {
    if (stats.wordCount < 150) {
      pushIssue({
        code: "thin-content",
        severity: "warning",
        category: "content",
        message: `Page content may be thin (${stats.wordCount} words).`,
        recommendation: "Aim for at least 150 words of meaningful copy.",
      });
    } else {
      pushIssue({
        code: "word-count-ok",
        severity: "pass",
        category: "content",
        message: `Page has sufficient content (${stats.wordCount} words).`,
      });
    }
  }

  // 9. Slug hygiene
  if (page && allPages && allPages.length > 0) {
    const normalizedPagePath = normalizePathForMatch(page.path);
    const duplicate = allPages.find(
      (other) =>
        other.id !== page.id &&
        normalizePathForMatch(other.path) === normalizedPagePath
    );
    if (duplicate) {
      pushIssue({
        code: "duplicate-slug",
        severity: "error",
        category: "technical",
        message: `Duplicate page path "${page.path}" conflicts with "${duplicate.title}".`,
        recommendation: "Ensure every page has a unique path.",
      });
    }
  }

  if (
    page &&
    page.kind === "static" &&
    page.slug &&
    page.slug !== "/" &&
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)
  ) {
    pushIssue({
      code: "slug-not-kebab-case",
      severity: "warning",
      category: "technical",
      message: `Slug "${page.slug}" is not kebab-case.`,
      recommendation: "Use lowercase letters, numbers, and hyphens only.",
    });
  }

  // 10. Internal links
  let brokenLinkCount = 0;
  if (allPages && allPages.length > 0) {
    for (const link of stats.links) {
      if (link.url.startsWith("/") && !link.url.startsWith("//")) {
        if (!isValidInternalLink(link.url, allPages)) {
          brokenLinkCount += 1;
          pushIssue({
            code: "broken-internal-link",
            severity: "warning",
            category: "technical",
            message: `Internal link "${link.url}" does not match any known page.`,
            recommendation:
              "Update the link target or create the destination page.",
            path: link.path,
          });
        }
      }
    }
    if (stats.links.length > 0 && brokenLinkCount === 0) {
      pushIssue({
        code: "internal-links-ok",
        severity: "pass",
        category: "technical",
        message: "All internal links resolve to known pages.",
      });
    }
  }

  // 11. Structured data (Organization name)
  const orgName =
    siteSettings.seo.organization?.name ||
    siteSettings.seo.siteName ||
    siteSettings.siteName;
  if (orgName && orgName.trim().length > 0) {
    pushIssue({
      code: "structured-data-org-present",
      severity: "pass",
      category: "structured-data",
      message: "Organization name is configured for structured data.",
    });
  } else {
    pushIssue({
      code: "structured-data-org-missing",
      severity: "warning",
      category: "structured-data",
      message: "Organization name is missing for structured data.",
      recommendation: "Set `siteSettings.seo.organization.name` or `siteName`.",
    });
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  const passes = issues.filter((i) => i.severity === "pass").length;

  const score = Math.max(0, 100 - errors * 15 - warnings * 5);

  return {
    score,
    grade: computeGrade(score),
    summary: {
      errors,
      warnings,
      passes,
      wordCount: stats.wordCount,
      h1Count,
      imageCount: stats.images.length,
      imagesMissingAlt: imagesMissingAlt.length,
      linkCount: stats.links.length,
      brokenLinkCount,
    },
    issues,
  };
}
