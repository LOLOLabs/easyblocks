import React, { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import {
  auditPageSeo,
  buildJsonLdGraph,
  normalizeRoutePath,
  resolvePageSeo,
  serializeJsonLd,
  validateSlug,
  type DynamicCollectionItem,
  type ExternalData,
  type NoCodeComponentEntry,
  type PageRecord,
  type PageSeoConfig,
  type PageSitemapConfig,
  type PageStructuredDataConfig,
  type SeoAuditIssue,
  type SiteSettings,
} from "@lololabs/easyblocks-core";

export interface PageSeoPanelProps {
  page: PageRecord;
  siteSettings: SiteSettings;
  allPages?: PageRecord[];
  entry?: NoCodeComponentEntry | null;
  externalData?: ExternalData;
  dynamicItem?: DynamicCollectionItem | null;
  locale?: string;
  basePath?: string;
  onUpdateSeo: (
    nextSeo: PageSeoConfig,
    options?: { slug?: string; path?: string }
  ) => void | Promise<void>;
  onFocusPath?: (path: string) => void;
  onClose?: () => void;
}

type PanelTab = "preview" | "checklist";
type SerpDevice = "desktop" | "mobile";
type DynamicTargetField = "title" | "description";

type FocusTarget = "title" | "description" | "ogImage" | "visibility" | "slug";

interface FriendlyIssueCopy {
  title: string;
  hint: string;
  actionLabel?: string;
  focusTarget?: FocusTarget;
  showOnPage?: boolean;
}

const OG_TYPES = ["website", "article", "product", "profile"] as const;
const TWITTER_CARDS = ["summary_large_image", "summary"] as const;
const CHANGE_FREQS: Array<NonNullable<PageSitemapConfig["changefreq"]>> = [
  "always",
  "hourly",
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "never",
];
const SCHEMA_PRESETS: Array<{
  value: NonNullable<PageStructuredDataConfig["preset"]>;
  label: string;
}> = [
  { value: "WebPage", label: "General Web Page" },
  { value: "AboutPage", label: "About Page" },
  { value: "ContactPage", label: "Contact Page" },
  { value: "Article", label: "Article" },
  { value: "BlogPosting", label: "Blog Post" },
  { value: "Product", label: "Product" },
  { value: "FAQPage", label: "FAQ Page" },
  { value: "none", label: "None" },
];

const SKIP_EXTRACT_KEYS = new Set([
  "_id",
  "_component",
  "id",
  "widgetId",
  "tokenId",
  "key",
  "url",
  "href",
  "src",
  "image",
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
  "fontFamily",
  "fontWeight",
]);

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isLocalTextRef(value: Record<string, any>): boolean {
  return (
    value.widgetId === "@easyblocks/local-text" ||
    (typeof value.id === "string" &&
      value.id.startsWith("local.") &&
      isPlainObject(value.value))
  );
}

function isLocaleMap(value: Record<string, any>): boolean {
  const keys = Object.keys(value);
  if (keys.length === 0) return false;
  return keys.every(
    (k) => /^[a-z]{2}(?:-[A-Z]{2})?$/.test(k) && typeof value[k] === "string"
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

function pickLocalizedString(
  map: Record<string, any>,
  preferredLocale: string
): string | null {
  if (
    preferredLocale &&
    typeof map[preferredLocale] === "string" &&
    map[preferredLocale].trim().length > 0
  ) {
    return map[preferredLocale].trim();
  }
  const baseLang = preferredLocale.split("-")[0];
  if (baseLang) {
    for (const [k, v] of Object.entries(map)) {
      if (
        (k === baseLang || k.startsWith(`${baseLang}-`)) &&
        typeof v === "string" &&
        v.trim().length > 0
      ) {
        return v.trim();
      }
    }
  }
  for (const val of Object.values(map)) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function resolveExternalString(
  ref: { id: string; widgetId: string; key?: string },
  externalData?: ExternalData
): string | null {
  if (!externalData) return null;
  const entry = externalData[ref.id];
  if (!entry || "error" in entry) return null;
  let val: unknown = entry.value;
  if (ref.key && entry.type === "object" && isPlainObject(entry.value)) {
    const field = entry.value[ref.key];
    val = isPlainObject(field) && "value" in field ? field.value : field;
  }
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim();
  }
  return null;
}

function cleanExtractedText(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isUsefulProse(text: string): boolean {
  if (!text) return false;
  if (/^https?:\/\//i.test(text) || /^\/\//.test(text)) return false;
  if (/^#[0-9a-f]{3,8}$/i.test(text)) return false;
  if (/^\d+(?:\.\d+)?(px|rem|em|%|vh|vw)$/.test(text)) return false;
  if (/^[a-z0-9_-]+\.[a-z0-9_-]+$/i.test(text) && !text.includes(" ")) {
    return false;
  }
  return /[a-zA-Z0-9]/.test(text);
}

function truncateText(text: string, maxLength: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength).replace(/\s+\S*$/, "");
  return `${(sliced || cleaned.slice(0, maxLength)).trim()}...`;
}

function truncateAtWord(text: string, maxLength: number): string {
  const cleaned = cleanExtractedText(text);
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength).replace(/\s+\S*$/, "");
  return (sliced || cleaned.slice(0, maxLength)).trim();
}

interface ExtractedPageContent {
  headline: string | null;
  summary: string | null;
  imageUrl: string | null;
}

function extractSmartDefaults(args: {
  entry?: NoCodeComponentEntry | null;
  externalData?: ExternalData;
  dynamicItem?: DynamicCollectionItem | null;
  page: PageRecord;
  siteSettings: SiteSettings;
  locale: string;
}): ExtractedPageContent {
  const { entry, externalData, dynamicItem, page, siteSettings, locale } = args;

  const h1Candidates: string[] = [];
  const otherHeadings: string[] = [];
  const bodyCandidates: string[] = [];
  let firstImageUrl: string | null = null;

  const visited = new WeakSet<object>();

  const extractString = (val: unknown): string | null => {
    if (typeof val === "string") {
      const cleaned = cleanExtractedText(val);
      return isUsefulProse(cleaned) ? cleaned : null;
    }
    if (isPlainObject(val)) {
      if (isLocalTextRef(val) && isPlainObject(val.value)) {
        const picked = pickLocalizedString(val.value, locale);
        if (picked) {
          const cleaned = cleanExtractedText(picked);
          return isUsefulProse(cleaned) ? cleaned : null;
        }
        return null;
      }
      if (isLocaleMap(val)) {
        const picked = pickLocalizedString(val, locale);
        if (picked) {
          const cleaned = cleanExtractedText(picked);
          return isUsefulProse(cleaned) ? cleaned : null;
        }
        return null;
      }
      if (isExternalRef(val)) {
        const resolved = resolveExternalString(val, externalData);
        if (resolved) {
          const cleaned = cleanExtractedText(resolved);
          return isUsefulProse(cleaned) ? cleaned : null;
        }
        return null;
      }
    }
    return null;
  };

  const walk = (node: unknown, parentRole: string | null = null): void => {
    if (node === null || node === undefined) return;
    if (Array.isArray(node)) {
      if (visited.has(node)) return;
      visited.add(node);
      for (const item of node) {
        walk(item, parentRole);
      }
      return;
    }
    if (!isPlainObject(node)) return;
    if (visited.has(node)) return;
    visited.add(node);

    const role =
      typeof node.accessibilityRole === "string"
        ? node.accessibilityRole.trim().toLowerCase()
        : parentRole;

    if (
      !firstImageUrl &&
      typeof node._component === "string" &&
      node._component.toLowerCase().includes("image") &&
      typeof node.src === "string" &&
      /^https?:\/\//i.test(node.src.trim())
    ) {
      firstImageUrl = node.src.trim();
    }

    for (const [key, value] of Object.entries(node)) {
      if (value === null || value === undefined) continue;
      if (SKIP_EXTRACT_KEYS.has(key)) continue;

      if (
        typeof value === "string" ||
        (isPlainObject(value) &&
          (isLocalTextRef(value) || isLocaleMap(value) || isExternalRef(value)))
      ) {
        const text = extractString(value);
        if (!text) continue;

        if (role === "h1") {
          h1Candidates.push(text);
        } else if (role && /^h[2-6]$/.test(role)) {
          otherHeadings.push(text);
        } else if (key === "title" || key === "headline" || key === "heading") {
          otherHeadings.push(text);
        } else if (
          key === "description" ||
          key === "subtitle" ||
          key === "excerpt" ||
          key === "summary" ||
          key === "body" ||
          key === "text" ||
          key === "content" ||
          key === "paragraph"
        ) {
          bodyCandidates.push(text);
        } else {
          bodyCandidates.push(text);
        }
        continue;
      }

      if (isPlainObject(value) || Array.isArray(value)) {
        walk(value, role);
      }
    }
  };

  if (entry) {
    walk(entry, null);
  }

  const headlineRaw =
    h1Candidates[0] ||
    otherHeadings[0] ||
    dynamicItem?.seo?.title ||
    dynamicItem?.label ||
    (page.title && page.title.trim()) ||
    siteSettings.siteName ||
    null;

  // Prefer a body candidate that is longer and distinct from the headline
  const normalizedHeadline = headlineRaw?.toLowerCase() ?? "";
  const distinctBodies = bodyCandidates.filter(
    (b) => b.toLowerCase() !== normalizedHeadline
  );
  const longBody = distinctBodies.find((b) => b.length >= 40);
  const summaryRaw =
    longBody ||
    distinctBodies[0] ||
    dynamicItem?.seo?.description ||
    bodyCandidates.find((b) => b.length >= 25) ||
    null;

  const imageUrl =
    firstImageUrl ||
    (dynamicItem?.seo?.image && /^https?:\/\//i.test(dynamicItem.seo.image)
      ? dynamicItem.seo.image
      : null);

  return {
    headline: headlineRaw ? truncateAtWord(headlineRaw, 60) : null,
    summary: summaryRaw ? truncateAtWord(summaryRaw, 155) : null,
    imageUrl,
  };
}

function getScoreMeta(score: number): {
  tone: "good" | "warn" | "bad";
  headline: string;
  subtext: string;
  accent: string;
  track: string;
  bg: string;
  border: string;
  text: string;
} {
  if (score >= 85) {
    return {
      tone: "good",
      headline: "Looking great for Google!",
      subtext: "Your page is ready to shine in search results.",
      accent: "#059669",
      track: "#d1fae5",
      bg: "#ecfdf5",
      border: "#a7f3d0",
      text: "#065f46",
    };
  }
  if (score >= 65) {
    return {
      tone: "warn",
      headline: "Almost there — a couple quick tips",
      subtext: "Small tweaks below can help more people find this page.",
      accent: "#d97706",
      track: "#fde68a",
      bg: "#fffbeb",
      border: "#fcd34d",
      text: "#92400e",
    };
  }
  return {
    tone: "bad",
    headline: "Let's polish this page for Google",
    subtext: "Try Auto-Fill or tackle a couple quick fixes below.",
    accent: "#e11d48",
    track: "#fecdd3",
    bg: "#fff1f2",
    border: "#fda4af",
    text: "#9f1239",
  };
}

function getTitleFeedback(len: number): {
  tone: "muted" | "good" | "warn";
  message: string;
  percent: number;
} {
  if (len === 0) {
    return {
      tone: "muted",
      message: "Aim for 30–60 characters",
      percent: 0,
    };
  }
  if (len < 30) {
    return {
      tone: "warn",
      message: "Add a few more words",
      percent: Math.min(100, (len / 60) * 100),
    };
  }
  if (len <= 60) {
    return {
      tone: "good",
      message: "Ideal length!",
      percent: Math.min(100, (len / 60) * 100),
    };
  }
  return {
    tone: "warn",
    message: "A bit long — Google may shorten the end",
    percent: 100,
  };
}

function getSummaryFeedback(len: number): {
  tone: "muted" | "good" | "warn";
  message: string;
  percent: number;
} {
  if (len === 0) {
    return {
      tone: "muted",
      message: "Aim for 120–160 characters",
      percent: 0,
    };
  }
  if (len < 120) {
    return {
      tone: "warn",
      message: "Add a few more words",
      percent: Math.min(100, (len / 160) * 100),
    };
  }
  if (len <= 160) {
    return {
      tone: "good",
      message: "Ideal length!",
      percent: Math.min(100, (len / 160) * 100),
    };
  }
  return {
    tone: "warn",
    message: "A bit long — Google may shorten the end",
    percent: 100,
  };
}

function getFriendlyIssueCopy(issue: SeoAuditIssue): FriendlyIssueCopy {
  const code = issue.code.toUpperCase().replace(/-/g, "_");
  switch (code) {
    case "MISSING_TITLE":
    case "TITLE_MISSING":
      return {
        title: "Add a page title for Google",
        hint: "Tell visitors what this page is about in a short, clear headline.",
        actionLabel: "Edit title",
        focusTarget: "title",
      };
    case "TITLE_TOO_SHORT":
    case "TITLE_TOO_LONG":
      return {
        title: "Fine-tune your Google title length",
        hint: "Keep it around 30–60 characters so Google shows the whole headline.",
        actionLabel: "Edit title",
        focusTarget: "title",
      };
    case "MISSING_DESCRIPTION":
    case "DESCRIPTION_MISSING":
      return {
        title: "Add a short page summary",
        hint: "Write 1–2 friendly sentences explaining why people should click.",
        actionLabel: "Edit summary",
        focusTarget: "description",
      };
    case "DESCRIPTION_TOO_SHORT":
    case "DESCRIPTION_TOO_LONG":
      return {
        title: "Fine-tune your page summary",
        hint: "Aim for 120–160 characters so the summary looks crisp on Google.",
        actionLabel: "Edit summary",
        focusTarget: "description",
      };
    case "MISSING_OG_IMAGE":
    case "OG_IMAGE_MISSING":
      return {
        title: "Add a social share image",
        hint: "Links with a nice preview image get far more clicks when shared.",
        actionLabel: "Add image",
        focusTarget: "ogImage",
      };
    case "MISSING_H1":
    case "H1_MISSING":
      return {
        title: "Add one main headline to your page",
        hint: "Every page needs one big main headline (H1) so readers and Google know what it's about.",
      };
    case "MULTIPLE_H1":
    case "H1_MULTIPLE":
      return {
        title: "Use only one main headline on this page",
        hint: "Keep one main headline (H1) and make the rest section headings (H2 or H3).",
      };
    case "SKIPPED_HEADING_LEVEL":
    case "HEADING_LEVEL_SKIPPED":
      return {
        title: "Keep heading sizes in order",
        hint: "Try not to jump straight from a big title to a tiny heading (like H1 to H3).",
        showOnPage: Boolean(issue.path),
      };
    case "IMAGE_MISSING_ALT":
      return {
        title: "Add a quick description for this image",
        hint: "A short description helps screen readers and helps your photos show up on Google.",
        showOnPage: Boolean(issue.path),
      };
    case "THIN_CONTENT":
      return {
        title: "Add a bit more helpful text",
        hint: "Pages with a few clear paragraphs give visitors (and Google) more to work with.",
      };
    case "BROKEN_INTERNAL_LINK":
      return {
        title: "Fix a link that points to a missing page",
        hint: "Point this button or link to an active page so visitors don't hit an error.",
        showOnPage: Boolean(issue.path),
      };
    case "PUBLISHED_NOINDEX":
    case "ROBOTS_NOINDEX_PUBLISHED":
      return {
        title: "This page is currently hidden from Google",
        hint: "Turn on search visibility when you're ready for people to find this page.",
        actionLabel: "Turn on visibility",
        focusTarget: "visibility",
      };
    case "DUPLICATE_SLUG":
    case "NON_KEBAB_SLUG":
    case "SLUG_NOT_KEBAB_CASE":
      return {
        title: "Tidy up this page's web address",
        hint: "Use simple lowercase words separated by dashes, and make sure it's unique.",
        actionLabel: "Edit address",
        focusTarget: "slug",
      };
    case "CANONICAL_INVALID":
      return {
        title: "Add your website address in Site Settings",
        hint: "Once your site address (like https://yourdomain.com) is set, Google knows your main link.",
      };
    case "STRUCTURED_DATA_ORG_MISSING":
      return {
        title: "Add your business name in Site Settings",
        hint: "Sharing your brand name helps Google display your site neatly.",
      };
    default:
      return {
        title: issue.message,
        hint: issue.recommendation || "",
        showOnPage: Boolean(issue.path),
      };
  }
}

function formatUrlBreadcrumb(url: string): { host: string; trail: string } {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split("/").filter(Boolean);
    return {
      host: parsed.origin.replace(/^https?:\/\//i, ""),
      trail: segments.length > 0 ? segments.join(" › ") : "",
    };
  } catch {
    return {
      host: url.replace(/^https?:\/\//i, "") || "yourwebsite.com",
      trail: "",
    };
  }
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url.replace(/^https?:\/\//i, "").split("/")[0] || "yourwebsite.com";
  }
}

/* -------------------------------------------------------------------------- */
/*                               Inline Icons                                 */
/* -------------------------------------------------------------------------- */

function CloseIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 1.5l1.45 4.05L13.5 7l-4.05 1.45L8 12.5l-1.45-4.05L2.5 7l4.05-1.45L8 1.5z" />
      <path d="M12.5 11.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.2" />
      <path d="M1.8 8h12.4M8 1.8c1.7 1.7 2.6 3.9 2.6 6.2S9.7 12.5 8 14.2M8 1.8C6.3 3.5 5.4 5.7 5.4 8s.9 4.5 2.6 6.2" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 160ms ease",
      }}
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.4" />
      <path d="M5.2 8.2l1.9 1.9 3.7-3.9" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.4" />
      <path d="M8 5v3.4M8 11.2h.01" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.4" />
      <path d="M8 7.3v3.5M8 4.9h.01" />
    </svg>
  );
}

function ImagePlaceholderIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 15l-4.5-4.5L6 20" />
    </svg>
  );
}

function ScoreRing({
  score,
  accent,
  track,
}: {
  score: number;
  accent: string;
  track: string;
}) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <RingWrap
      data-testid="seo-score-badge"
      aria-label={`Search readiness ${score} out of 100`}
    >
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth="4.5"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 24 24)"
          style={{ transition: "stroke-dashoffset 260ms ease" }}
        />
      </svg>
      <RingValue $color={accent}>{score}</RingValue>
    </RingWrap>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Styled Elements                               */
/* -------------------------------------------------------------------------- */

const PanelRoot = styled.aside`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--eb-surface, #ffffff);
  color: var(--eb-text, #0f172a);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
  font-size: 13px;
  line-height: 1.45;
  border-left: 1px solid var(--eb-border, #e2e8f0);
  box-sizing: border-box;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--eb-border, #e2e8f0);
  background: #ffffff;
  flex-shrink: 0;
`;

const HeaderMeta = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
`;

const PanelTitle = styled.h2`
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
`;

const PageSubtitle = styled.span`
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  flex-shrink: 0;

  &:hover {
    background: #f1f5f9;
    color: #0f172a;
  }

  &:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }
`;

const BannerSection = styled.div`
  padding: 12px 16px;
  border-bottom: 1px solid #f1f5f9;
  background: #ffffff;
  flex-shrink: 0;
`;

const ReadinessCard = styled.div<{ $bg: string; $border: string }>`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: ${({ $bg }) => $bg};
  border: 1px solid ${({ $border }) => $border};
`;

const ReadinessTop = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const RingWrap = styled.div`
  position: relative;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const RingValue = styled.span<{ $color: string }>`
  position: absolute;
  font-size: 14px;
  font-weight: 800;
  color: ${({ $color }) => $color};
  font-variant-numeric: tabular-nums;
`;

const ReadinessText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const ReadinessHeadline = styled.div<{ $color: string }>`
  font-size: 13px;
  font-weight: 700;
  color: ${({ $color }) => $color};
  line-height: 1.3;
`;

const ReadinessSubtext = styled.div`
  font-size: 12px;
  color: #475569;
  line-height: 1.35;
`;

const AutoFillRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
`;

const AutoFillButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: background 140ms ease, border-color 140ms ease;

  &:hover {
    background: #f8fafc;
    border-color: #94a3b8;
  }

  &:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }
`;

const FeedbackNote = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: #059669;
`;

const TabBar = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px;
  padding: 6px 16px 8px;
  background: #ffffff;
  border-bottom: 1px solid var(--eb-border, #e2e8f0);
  flex-shrink: 0;
`;

const TabButton = styled.button<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid ${({ $active }) => ($active ? "#dbeafe" : "transparent")};
  background: ${({ $active }) => ($active ? "#eff6ff" : "#f8fafc")};
  color: ${({ $active }) => ($active ? "#1d4ed8" : "#475569")};
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 140ms ease;

  &:hover {
    color: ${({ $active }) => ($active ? "#1d4ed8" : "#0f172a")};
    background: ${({ $active }) => ($active ? "#eff6ff" : "#f1f5f9")};
  }

  &:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }
`;

const CountPill = styled.span<{ $tone: "error" | "warn" }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: ${({ $tone }) => ($tone === "error" ? "#ffe4e6" : "#fef3c7")};
  color: ${({ $tone }) => ($tone === "error" ? "#be123c" : "#b45309")};
`;

const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Card = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
`;

const WhiteCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const CardTitle = styled.h3`
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: #334155;
`;

const SegmentedControl = styled.div`
  display: inline-flex;
  padding: 2px;
  border-radius: 7px;
  background: #e2e8f0;
  gap: 2px;
`;

const SegmentButton = styled.button<{ $active: boolean }>`
  border: none;
  border-radius: 5px;
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  background: ${({ $active }) => ($active ? "#ffffff" : "transparent")};
  color: ${({ $active }) => ($active ? "#0f172a" : "#475569")};
  box-shadow: ${({ $active }) =>
    $active ? "0 1px 2px rgba(15, 23, 42, 0.08)" : "none"};

  &:hover {
    color: #0f172a;
  }
`;

const SerpCard = styled.div<{ $device: SerpDevice }>`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 13px 14px;
  max-width: ${({ $device }) => ($device === "mobile" ? "330px" : "100%")};
  display: flex;
  flex-direction: column;
  gap: 5px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
`;

const SerpSiteRow = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
`;

const SerpFavicon = styled.div`
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const SerpSiteInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const SerpSiteName = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: #202124;
  line-height: 1.25;
`;

const SerpBreadcrumb = styled.span`
  font-size: 11px;
  color: #4d5156;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const SerpTitle = styled.div`
  font-size: 16px;
  line-height: 1.3;
  color: #1a0dab;
  font-weight: 400;
  margin-top: 2px;
  word-break: break-word;
`;

const SerpDescription = styled.div`
  font-size: 12px;
  line-height: 1.48;
  color: #4d5156;
  word-break: break-word;
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
`;

const LabelRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
`;

const FieldLabel = styled.label`
  font-size: 12px;
  font-weight: 700;
  color: #1e293b;
`;

const CharCounter = styled.span<{ $tone: "muted" | "good" | "warn" }>`
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: ${({ $tone }) =>
    $tone === "good" ? "#059669" : $tone === "warn" ? "#d97706" : "#64748b"};
`;

const FieldHelper = styled.span`
  font-size: 11px;
  color: #64748b;
`;

const TextInput = styled.input`
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  color: #0f172a;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 140ms ease, box-shadow 140ms ease;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 76px;
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  color: #0f172a;
  font-size: 13px;
  font-family: inherit;
  line-height: 1.45;
  resize: vertical;
  outline: none;
  transition: border-color 140ms ease, box-shadow 140ms ease;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
  }
`;

const SelectInput = styled.select`
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  color: #0f172a;
  font-size: 12px;
  font-family: inherit;
  outline: none;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
  }
`;

const LengthBarTrack = styled.div`
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin-top: 2px;
`;

const LengthBarFill = styled.div<{
  $percent: number;
  $tone: "muted" | "good" | "warn";
}>`
  height: 100%;
  width: ${({ $percent }) => `${$percent}%`};
  border-radius: 999px;
  background: ${({ $tone }) =>
    $tone === "good" ? "#10b981" : $tone === "warn" ? "#f59e0b" : "#94a3b8"};
  transition: width 180ms ease, background 180ms ease;
`;

const LengthMessage = styled.span<{ $tone: "muted" | "good" | "warn" }>`
  font-size: 11px;
  font-weight: 500;
  color: ${({ $tone }) =>
    $tone === "good" ? "#059669" : $tone === "warn" ? "#b45309" : "#64748b"};
`;

const FieldError = styled.span`
  font-size: 11px;
  font-weight: 500;
  color: #be123c;
`;

const ChipRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const VariableChip = styled.button`
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #dbeafe;
    border-color: #93c5fd;
  }
`;

const SocialCard = styled.div`
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
`;

const SocialImageBox = styled.div`
  width: 100%;
  aspect-ratio: 1200 / 630;
  background: #f1f5f9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  color: #64748b;
  font-size: 11px;
  border-bottom: 1px solid #e2e8f0;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const SocialCardBody = styled.div`
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
`;

const SocialDomain = styled.span`
  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
  font-weight: 600;
`;

const SocialTitle = styled.div`
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
`;

const SocialDescription = styled.div`
  font-size: 12px;
  color: #475569;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const SubtleToggle = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  padding: 6px 0 0;
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;

  &:hover {
    color: #1d4ed8;
  }
`;

const SwitchRow = styled.label`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  user-select: none;
`;

const SwitchText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const SwitchTitle = styled.span`
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
`;

const SwitchDesc = styled.span`
  font-size: 11px;
  color: #64748b;
`;

const SwitchTrack = styled.span<{ $checked: boolean }>`
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  background: ${({ $checked }) => ($checked ? "#10b981" : "#cbd5e1")};
  transition: background 160ms ease;
  flex-shrink: 0;
`;

const SwitchThumb = styled.span<{ $checked: boolean }>`
  position: absolute;
  top: 2px;
  left: ${({ $checked }) => ($checked ? "18px" : "2px")};
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
  transition: left 160ms ease;
`;

const HiddenSwitchInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;

  &:focus-visible + span {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }
`;

const CalmInfoBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 12px;
  border-radius: 10px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1e40af;
  font-size: 12px;
  line-height: 1.45;
`;

const WarningNote = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 8px;
  border: 1px solid #fcd34d;
  background: #fffbeb;
  color: #92400e;
  font-size: 11px;
  line-height: 1.4;
`;

const Accordion = styled.div`
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  overflow: hidden;
`;

const AccordionTrigger = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border: none;
  background: #f8fafc;
  color: #334155;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  text-align: left;

  &:hover {
    background: #f1f5f9;
  }
`;

const AccordionBody = styled.div`
  padding: 14px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 13px;
`;

const CheckboxRow = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #334155;
  cursor: pointer;
  user-select: none;

  input {
    margin: 0;
    accent-color: #2563eb;
  }
`;

const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
`;

const CodeBlock = styled.pre`
  margin: 0;
  padding: 11px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 11px;
  line-height: 1.5;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow-x: auto;
  max-height: 280px;
  white-space: pre;
`;

const SmallActionButton = styled.button`
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 6px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #f1f5f9;
    color: #0f172a;
  }
`;

const ChecklistGroupTitle = styled.h3`
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: #334155;
`;

const IssueList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
`;

const FixCard = styled.div<{ $isError: boolean }>`
  display: flex;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid ${({ $isError }) => ($isError ? "#fecdd3" : "#fde68a")};
  background: ${({ $isError }) => ($isError ? "#fff1f2" : "#fffbeb")};
`;

const FixIconWrap = styled.div<{ $isError: boolean }>`
  flex-shrink: 0;
  margin-top: 2px;
  color: ${({ $isError }) => ($isError ? "#e11d48" : "#d97706")};
`;

const FixContent = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const FixTitle = styled.div`
  font-size: 12px;
  font-weight: 700;
  color: #0f172a;
`;

const FixHint = styled.div`
  font-size: 11.5px;
  color: #475569;
  line-height: 1.4;
`;

const FixActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
`;

const FixActionButton = styled.button`
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #1d4ed8;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #eff6ff;
    border-color: #93c5fd;
  }
`;

const AllClearCard = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid #a7f3d0;
  background: #ecfdf5;
  color: #065f46;
  font-size: 12.5px;
  font-weight: 600;
`;

const PassRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 12px;
  color: #334155;

  &:last-child {
    border-bottom: none;
  }
`;

const PassIcon = styled.span`
  color: #059669;
  flex-shrink: 0;
  margin-top: 1px;
`;

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export const PageSeoPanel: React.FC<PageSeoPanelProps> = ({
  page,
  siteSettings,
  allPages,
  entry,
  externalData,
  dynamicItem,
  locale = "en",
  basePath = "",
  onUpdateSeo,
  onFocusPath,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>("preview");
  const [serpDevice, setSerpDevice] = useState<SerpDevice>("desktop");
  const [seoDraft, setSeoDraft] = useState<PageSeoConfig>(() => page.seo ?? {});
  const [keywordsDraft, setKeywordsDraft] = useState<string>(() =>
    (page.seo?.keywords ?? []).join(", ")
  );
  const [slugDraft, setSlugDraft] = useState<string>(page.slug);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [dynamicTarget, setDynamicTarget] =
    useState<DynamicTargetField>("title");
  const [socialExpanded, setSocialExpanded] = useState(false);
  const [advancedExpanded, setAdvancedExpanded] = useState(false);
  const [passingExpanded, setPassingExpanded] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [autoFillMessage, setAutoFillMessage] = useState<string | null>(null);
  const [pendingFocus, setPendingFocus] = useState<FocusTarget | null>(null);

  const seoDraftRef = useRef<PageSeoConfig>(seoDraft);
  seoDraftRef.current = seoDraft;

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const summaryInputRef = useRef<HTMLTextAreaElement | null>(null);
  const ogImageInputRef = useRef<HTMLInputElement | null>(null);
  const visibilityInputRef = useRef<HTMLInputElement | null>(null);
  const slugInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const next = page.seo ?? {};
    setSeoDraft(next);
    seoDraftRef.current = next;
    setKeywordsDraft((next.keywords ?? []).join(", "));
  }, [page.id, page.seo]);

  useEffect(() => {
    setSlugDraft(page.slug);
    setSlugError(null);
    setAutoFillMessage(null);
  }, [page.id, page.slug]);

  useEffect(() => {
    if (!pendingFocus || activeTab !== "preview") return;
    const raf = setTimeout(() => {
      const targetMap: Record<FocusTarget, HTMLElement | null> = {
        title: titleInputRef.current,
        description: summaryInputRef.current,
        ogImage: ogImageInputRef.current,
        visibility: visibilityInputRef.current,
        slug: slugInputRef.current,
      };
      const el = targetMap[pendingFocus];
      if (el) {
        el.focus();
        el.scrollIntoView?.({ behavior: "smooth", block: "center" });
      }
      setPendingFocus(null);
    }, 20);
    return () => clearTimeout(raf);
  }, [pendingFocus, activeTab, advancedExpanded]);

  const applySeoUpdate = (
    updater: (current: PageSeoConfig) => PageSeoConfig
  ) => {
    const next = updater(seoDraftRef.current);
    seoDraftRef.current = next;
    setSeoDraft(next);
    void onUpdateSeo(next);
  };

  const effectivePage = useMemo<PageRecord>(
    () => ({
      ...page,
      seo: seoDraft,
    }),
    [page, seoDraft]
  );

  const resolvedSeo = useMemo(
    () =>
      resolvePageSeo({
        siteSettings,
        page: effectivePage,
        locale,
        pathname: effectivePage.path,
        dynamicItem,
        basePath,
      }),
    [siteSettings, effectivePage, locale, dynamicItem, basePath]
  );

  const audit = useMemo(
    () =>
      auditPageSeo({
        page: effectivePage,
        siteSettings,
        entry,
        resolvedSeo,
        externalData,
        allPages,
      }),
    [effectivePage, siteSettings, entry, resolvedSeo, externalData, allPages]
  );

  const jsonLdGraph = useMemo(
    () =>
      buildJsonLdGraph({
        siteSettings,
        page: effectivePage,
        seo: resolvedSeo,
        dynamicItem,
      }),
    [siteSettings, effectivePage, resolvedSeo, dynamicItem]
  );

  const formattedJsonLd = useMemo(
    () => JSON.stringify(jsonLdGraph, null, 2),
    [jsonLdGraph]
  );

  const quickFixes = useMemo(
    () =>
      audit.issues.filter(
        (issue) => issue.severity === "error" || issue.severity === "warning"
      ),
    [audit.issues]
  );

  const passingChecks = useMemo(
    () => audit.issues.filter((issue) => issue.severity === "pass"),
    [audit.issues]
  );

  const rootParamProp = page.dynamicConfig?.rootParamProp || "item";
  const dynamicChips = useMemo(
    () => [
      { label: "+ Post Title", token: `{{${rootParamProp}.title}}` },
      { label: "+ Post Summary", token: `{{${rootParamProp}.excerpt}}` },
      { label: "+ Author", token: `{{${rootParamProp}.author}}` },
      { label: "+ Site Name", token: "{{site.name}}" },
    ],
    [rootParamProp]
  );

  const handleInsertDynamicToken = (token: string) => {
    applySeoUpdate((current) => {
      const prevValue = current[dynamicTarget] ?? "";
      const separator =
        prevValue.length > 0 && !/\s$/.test(prevValue) ? " " : "";
      return {
        ...current,
        [dynamicTarget]: `${prevValue}${separator}${token}`,
      };
    });
  };

  const handleAutoFill = () => {
    if (page.kind === "dynamic") {
      applySeoUpdate((current) => ({
        ...current,
        title: current.title?.trim()
          ? current.title
          : `{{${rootParamProp}.title}}`,
        description: current.description?.trim()
          ? current.description
          : `{{${rootParamProp}.excerpt}}`,
      }));
      setAutoFillMessage("Filled with smart templates!");
      setTimeout(() => setAutoFillMessage(null), 4000);
      return;
    }

    const extracted = extractSmartDefaults({
      entry,
      externalData,
      dynamicItem,
      page,
      siteSettings,
      locale,
    });

    applySeoUpdate((current) => {
      const next: PageSeoConfig = { ...current };
      const hasEmptyTitle = !current.title?.trim();
      const hasEmptyDesc = !current.description?.trim();
      const updateBoth = !hasEmptyTitle && !hasEmptyDesc;

      if (extracted.headline && (hasEmptyTitle || updateBoth)) {
        next.title = extracted.headline;
      }
      if (extracted.summary && (hasEmptyDesc || updateBoth)) {
        next.description = extracted.summary;
      }
      if (extracted.imageUrl && !current.openGraph?.image) {
        next.openGraph = {
          ...current.openGraph,
          image: extracted.imageUrl,
        };
      }
      return next;
    });

    setAutoFillMessage("Filled from your page content!");
    setTimeout(() => setAutoFillMessage(null), 4000);
  };

  const handleJumpToField = (target: FocusTarget) => {
    if (target === "slug") {
      setAdvancedExpanded(true);
    }
    setActiveTab("preview");
    setPendingFocus(target);
  };

  const handleSlugBlur = () => {
    if (page.kind === "system" || slugDraft === page.slug) {
      setSlugError(null);
      return;
    }
    const validation = validateSlug(slugDraft);
    if (!validation.valid) {
      setSlugError(
        validation.error ||
          "Please use lowercase letters, numbers, and dashes only."
      );
      return;
    }
    setSlugError(null);
    const normalizedPath = normalizeRoutePath(validation.normalized);
    const nextSlug =
      normalizedPath === "/" ? "/" : normalizedPath.replace(/^\/+/, "");
    setSlugDraft(nextSlug);
    void onUpdateSeo(seoDraftRef.current, {
      slug: nextSlug,
      path: normalizedPath,
    });
  };

  const handleCopyJsonLd = () => {
    const serialized = serializeJsonLd(jsonLdGraph);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(serialized);
    }
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 1500);
  };

  const scoreMeta = getScoreMeta(audit.score);
  const titleValue = seoDraft.title ?? "";
  const descriptionValue = seoDraft.description ?? "";
  const titleFeedback = getTitleFeedback(titleValue.length);
  const summaryFeedback = getSummaryFeedback(descriptionValue.length);
  const serpLimitTitle = serpDevice === "mobile" ? 55 : 60;
  const serpLimitDesc = serpDevice === "mobile" ? 120 : 160;
  const breadcrumb = formatUrlBreadcrumb(resolvedSeo.canonicalUrl);
  const isSystemOrErrorPage =
    page.kind === "system" ||
    page.systemPageType === "404" ||
    page.systemPageType === "500";
  const isIndexed = seoDraft.robots?.index !== false;
  const showNoIndexWarning =
    page.status === "published" && !isSystemOrErrorPage && !isIndexed;
  const socialDomain = extractDomain(
    resolvedSeo.canonicalUrl || siteSettings.siteUrl
  );
  const hasErrors = quickFixes.some((i) => i.severity === "error");

  return (
    <PanelRoot aria-label="Search and Social Preview">
      <Header>
        <HeaderMeta>
          <PanelTitle>Search &amp; Social Preview</PanelTitle>
          <PageSubtitle>{page.title || page.path}</PageSubtitle>
        </HeaderMeta>
        {onClose && (
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Close SEO panel"
          >
            <CloseIcon />
          </IconButton>
        )}
      </Header>

      <BannerSection>
        <ReadinessCard $bg={scoreMeta.bg} $border={scoreMeta.border}>
          <ReadinessTop>
            <ScoreRing
              score={audit.score}
              accent={scoreMeta.accent}
              track={scoreMeta.track}
            />
            <ReadinessText>
              <ReadinessHeadline $color={scoreMeta.text}>
                {scoreMeta.headline}
              </ReadinessHeadline>
              <ReadinessSubtext>{scoreMeta.subtext}</ReadinessSubtext>
            </ReadinessText>
          </ReadinessTop>
          <AutoFillRow>
            <AutoFillButton type="button" onClick={handleAutoFill}>
              <SparkleIcon />
              <span>Auto-Fill Smart Defaults</span>
            </AutoFillButton>
            {autoFillMessage && (
              <FeedbackNote role="status">
                <CheckCircleIcon />
                <span>{autoFillMessage}</span>
              </FeedbackNote>
            )}
          </AutoFillRow>
        </ReadinessCard>
      </BannerSection>

      <TabBar role="tablist" aria-label="Search and social sections">
        <TabButton
          type="button"
          role="tab"
          aria-selected={activeTab === "preview"}
          $active={activeTab === "preview"}
          onClick={() => setActiveTab("preview")}
        >
          Google &amp; Social
        </TabButton>
        <TabButton
          type="button"
          role="tab"
          aria-selected={activeTab === "checklist"}
          $active={activeTab === "checklist"}
          onClick={() => setActiveTab("checklist")}
        >
          <span>Checklist</span>
          {quickFixes.length > 0 && (
            <CountPill $tone={hasErrors ? "error" : "warn"}>
              {quickFixes.length}
            </CountPill>
          )}
        </TabButton>
      </TabBar>

      <Body>
        {activeTab === "preview" && (
          <>
            {/* Live Google Search Preview */}
            <Card>
              <SectionHeader>
                <CardTitle>How your page looks on Google</CardTitle>
                <SegmentedControl
                  role="group"
                  aria-label="Google preview device"
                >
                  <SegmentButton
                    type="button"
                    $active={serpDevice === "desktop"}
                    onClick={() => setSerpDevice("desktop")}
                  >
                    Desktop
                  </SegmentButton>
                  <SegmentButton
                    type="button"
                    $active={serpDevice === "mobile"}
                    onClick={() => setSerpDevice("mobile")}
                  >
                    Phone
                  </SegmentButton>
                </SegmentedControl>
              </SectionHeader>

              <SerpCard $device={serpDevice} data-testid="serp-preview">
                <SerpSiteRow>
                  <SerpFavicon>
                    {resolvedSeo.faviconUrl ? (
                      <img src={resolvedSeo.faviconUrl} alt="" />
                    ) : (
                      <GlobeIcon />
                    )}
                  </SerpFavicon>
                  <SerpSiteInfo>
                    <SerpSiteName>
                      {resolvedSeo.openGraph.siteName ||
                        siteSettings.siteName ||
                        "Your Site"}
                    </SerpSiteName>
                    <SerpBreadcrumb>
                      {breadcrumb.host}
                      {breadcrumb.trail ? ` › ${breadcrumb.trail}` : ""}
                    </SerpBreadcrumb>
                  </SerpSiteInfo>
                </SerpSiteRow>
                <SerpTitle>
                  {truncateText(
                    resolvedSeo.title || page.title || "Untitled Page",
                    serpLimitTitle
                  )}
                </SerpTitle>
                <SerpDescription>
                  {resolvedSeo.description
                    ? truncateText(resolvedSeo.description, serpLimitDesc)
                    : "Add a short summary below so people know what they'll find on this page."}
                </SerpDescription>
              </SerpCard>
            </Card>

            {/* Dynamic Variable Chips */}
            {page.kind === "dynamic" && (
              <Card>
                <SectionHeader>
                  <CardTitle>Insert Dynamic Details</CardTitle>
                  <SegmentedControl
                    role="group"
                    aria-label="Insert dynamic detail into"
                  >
                    <SegmentButton
                      type="button"
                      $active={dynamicTarget === "title"}
                      onClick={() => setDynamicTarget("title")}
                    >
                      Title
                    </SegmentButton>
                    <SegmentButton
                      type="button"
                      $active={dynamicTarget === "description"}
                      onClick={() => setDynamicTarget("description")}
                    >
                      Summary
                    </SegmentButton>
                  </SegmentedControl>
                </SectionHeader>
                <ChipRow>
                  {dynamicChips.map((chip) => (
                    <VariableChip
                      key={chip.token}
                      type="button"
                      onClick={() => handleInsertDynamicToken(chip.token)}
                    >
                      {chip.label}
                    </VariableChip>
                  ))}
                </ChipRow>
              </Card>
            )}

            {/* Page Title & Short Summary */}
            <WhiteCard>
              <FieldGroup>
                <LabelRow>
                  <FieldLabel htmlFor="eb-seo-meta-title">
                    Page Title
                  </FieldLabel>
                  <CharCounter $tone={titleFeedback.tone}>
                    {titleValue.length}/60
                  </CharCounter>
                </LabelRow>
                <FieldHelper>
                  The blue headline people click on Google
                </FieldHelper>
                <TextInput
                  ref={titleInputRef}
                  id="eb-seo-meta-title"
                  type="text"
                  value={titleValue}
                  placeholder={page.title || "e.g., Cozy Bakery in Austin"}
                  onFocus={() => setDynamicTarget("title")}
                  onChange={(e) =>
                    applySeoUpdate((current) => ({
                      ...current,
                      title: e.target.value,
                    }))
                  }
                />
                <LengthBarTrack aria-hidden="true">
                  <LengthBarFill
                    $percent={titleFeedback.percent}
                    $tone={titleFeedback.tone}
                  />
                </LengthBarTrack>
                <LengthMessage $tone={titleFeedback.tone}>
                  {titleFeedback.message}
                </LengthMessage>
              </FieldGroup>

              <FieldGroup>
                <LabelRow>
                  <FieldLabel htmlFor="eb-seo-meta-description">
                    Short Summary
                  </FieldLabel>
                  <CharCounter $tone={summaryFeedback.tone}>
                    {descriptionValue.length}/160
                  </CharCounter>
                </LabelRow>
                <FieldHelper>
                  1–2 sentences shown below your link on Google
                </FieldHelper>
                <TextArea
                  ref={summaryInputRef}
                  id="eb-seo-meta-description"
                  value={descriptionValue}
                  placeholder="Write 1–2 welcoming sentences about this page..."
                  onFocus={() => setDynamicTarget("description")}
                  onChange={(e) =>
                    applySeoUpdate((current) => ({
                      ...current,
                      description: e.target.value,
                    }))
                  }
                />
                <LengthBarTrack aria-hidden="true">
                  <LengthBarFill
                    $percent={summaryFeedback.percent}
                    $tone={summaryFeedback.tone}
                  />
                </LengthBarTrack>
                <LengthMessage $tone={summaryFeedback.tone}>
                  {summaryFeedback.message}
                </LengthMessage>
              </FieldGroup>
            </WhiteCard>

            {/* Social Share Preview Card */}
            <Card>
              <CardTitle>When shared on WhatsApp, LinkedIn, or X</CardTitle>
              <SocialCard data-testid="og-preview">
                <SocialImageBox>
                  {resolvedSeo.openGraph.image ? (
                    <img
                      src={resolvedSeo.openGraph.image}
                      alt={resolvedSeo.openGraph.imageAlt || ""}
                    />
                  ) : (
                    <>
                      <ImagePlaceholderIcon />
                      <span>Add an image link below for a richer preview</span>
                    </>
                  )}
                </SocialImageBox>
                <SocialCardBody>
                  <SocialDomain>{socialDomain}</SocialDomain>
                  <SocialTitle>
                    {resolvedSeo.openGraph.title ||
                      resolvedSeo.title ||
                      page.title ||
                      "Untitled Page"}
                  </SocialTitle>
                  <SocialDescription>
                    {resolvedSeo.openGraph.description ||
                      resolvedSeo.description ||
                      "Your page summary will appear here when shared."}
                  </SocialDescription>
                </SocialCardBody>
              </SocialCard>

              <FieldGroup>
                <FieldLabel htmlFor="eb-seo-og-image">
                  Share Image Link
                </FieldLabel>
                <TextInput
                  ref={ogImageInputRef}
                  id="eb-seo-og-image"
                  type="url"
                  value={seoDraft.openGraph?.image ?? ""}
                  placeholder="https://example.com/share-image.jpg"
                  onChange={(e) =>
                    applySeoUpdate((current) => ({
                      ...current,
                      openGraph: {
                        ...current.openGraph,
                        image: e.target.value || undefined,
                      },
                    }))
                  }
                />
              </FieldGroup>

              <SubtleToggle
                type="button"
                aria-expanded={socialExpanded}
                onClick={() => setSocialExpanded((prev) => !prev)}
              >
                <span>Customize social title &amp; text</span>
                <ChevronIcon open={socialExpanded} />
              </SubtleToggle>

              {socialExpanded && (
                <>
                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-og-title">
                      Social Share Title
                    </FieldLabel>
                    <TextInput
                      id="eb-seo-og-title"
                      type="text"
                      value={seoDraft.openGraph?.title ?? ""}
                      placeholder={resolvedSeo.title || "Uses your Page Title"}
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          openGraph: {
                            ...current.openGraph,
                            title: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-og-description">
                      Social Share Summary
                    </FieldLabel>
                    <TextArea
                      id="eb-seo-og-description"
                      value={seoDraft.openGraph?.description ?? ""}
                      placeholder={
                        resolvedSeo.description || "Uses your Short Summary"
                      }
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          openGraph: {
                            ...current.openGraph,
                            description: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-og-image-alt">
                      Image Description (Alt Text)
                    </FieldLabel>
                    <TextInput
                      id="eb-seo-og-image-alt"
                      type="text"
                      value={seoDraft.openGraph?.imageAlt ?? ""}
                      placeholder="Briefly describe what's in the image"
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          openGraph: {
                            ...current.openGraph,
                            imageAlt: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                  </FieldGroup>

                  <TwoColumnGrid>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-seo-og-type">
                        Content Type
                      </FieldLabel>
                      <SelectInput
                        id="eb-seo-og-type"
                        value={seoDraft.openGraph?.type ?? "website"}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            openGraph: {
                              ...current.openGraph,
                              type: e.target.value as (typeof OG_TYPES)[number],
                            },
                          }))
                        }
                      >
                        {OG_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </SelectInput>
                    </FieldGroup>

                    <FieldGroup>
                      <FieldLabel htmlFor="eb-seo-twitter-card">
                        X / Twitter Card
                      </FieldLabel>
                      <SelectInput
                        id="eb-seo-twitter-card"
                        value={seoDraft.twitter?.card ?? "summary_large_image"}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            twitter: {
                              ...current.twitter,
                              card: e.target
                                .value as (typeof TWITTER_CARDS)[number],
                            },
                          }))
                        }
                      >
                        <option value="summary_large_image">Large Image</option>
                        <option value="summary">Small Thumbnail</option>
                      </SelectInput>
                    </FieldGroup>
                  </TwoColumnGrid>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-twitter-creator">
                      Author X / Twitter Handle
                    </FieldLabel>
                    <TextInput
                      id="eb-seo-twitter-creator"
                      type="text"
                      value={seoDraft.twitter?.creator ?? ""}
                      placeholder="@yourhandle"
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          twitter: {
                            ...current.twitter,
                            creator: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                  </FieldGroup>
                </>
              )}
            </Card>

            {/* Search Visibility Card */}
            <WhiteCard>
              <CardTitle>Search Visibility</CardTitle>
              {isSystemOrErrorPage ? (
                <CalmInfoBox>
                  <InfoIcon />
                  <span>
                    Error pages are automatically hidden from Google so visitors
                    find your real pages.
                  </span>
                </CalmInfoBox>
              ) : (
                <>
                  <SwitchRow htmlFor="eb-seo-visibility-switch">
                    <SwitchText>
                      <SwitchTitle>Show this page in Google search</SwitchTitle>
                      <SwitchDesc>
                        {isIndexed
                          ? "Search engines can list and share this page."
                          : "Hidden from Google and other search engines."}
                      </SwitchDesc>
                    </SwitchText>
                    <HiddenSwitchInput
                      ref={visibilityInputRef}
                      id="eb-seo-visibility-switch"
                      type="checkbox"
                      role="switch"
                      checked={isIndexed}
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          robots: {
                            ...current.robots,
                            index: e.target.checked,
                          },
                        }))
                      }
                    />
                    <SwitchTrack $checked={isIndexed} aria-hidden="true">
                      <SwitchThumb $checked={isIndexed} />
                    </SwitchTrack>
                  </SwitchRow>

                  {showNoIndexWarning && (
                    <WarningNote role="alert">
                      <AlertIcon />
                      <span>
                        This page is published, but currently hidden from
                        Google. Turn the switch back on when you want people to
                        find it.
                      </span>
                    </WarningNote>
                  )}
                </>
              )}
            </WhiteCard>

            {/* Collapsed Advanced Settings Accordion */}
            <Accordion>
              <AccordionTrigger
                type="button"
                aria-expanded={advancedExpanded}
                onClick={() => setAdvancedExpanded((prev) => !prev)}
              >
                <span>Advanced Settings (Optional)</span>
                <ChevronIcon open={advancedExpanded} />
              </AccordionTrigger>

              {advancedExpanded && (
                <AccordionBody>
                  {page.kind !== "system" && (
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-seo-slug">
                        Web Address (Slug)
                      </FieldLabel>
                      <TextInput
                        ref={slugInputRef}
                        id="eb-seo-slug"
                        type="text"
                        value={slugDraft}
                        placeholder="about-us"
                        onChange={(e) => {
                          setSlugDraft(e.target.value);
                          if (slugError) setSlugError(null);
                        }}
                        onBlur={handleSlugBlur}
                      />
                      <FieldHelper>
                        Short lowercase words separated by dashes (for example:
                        about-us).
                      </FieldHelper>
                      {slugError && <FieldError>{slugError}</FieldError>}
                    </FieldGroup>
                  )}

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-canonical">
                      Canonical URL
                    </FieldLabel>
                    <TextInput
                      id="eb-seo-canonical"
                      type="url"
                      value={seoDraft.canonicalUrl ?? ""}
                      placeholder={resolvedSeo.canonicalUrl}
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          canonicalUrl: e.target.value || undefined,
                        }))
                      }
                    />
                    <FieldHelper>
                      Leave blank unless a duplicate copy of this page lives at
                      another URL.
                    </FieldHelper>
                  </FieldGroup>

                  <CheckboxRow>
                    <input
                      type="checkbox"
                      checked={Boolean(seoDraft.disableTitleTemplate)}
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          disableTitleTemplate: e.target.checked,
                        }))
                      }
                    />
                    <span>Disable site-name suffix on this page</span>
                  </CheckboxRow>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-keywords">Keywords</FieldLabel>
                    <TextInput
                      id="eb-seo-keywords"
                      type="text"
                      value={keywordsDraft}
                      placeholder="bakery, sourdough, austin"
                      onChange={(e) => {
                        const raw = e.target.value;
                        setKeywordsDraft(raw);
                        const keywords = raw
                          .split(",")
                          .map((k) => k.trim())
                          .filter(Boolean);
                        applySeoUpdate((current) => ({
                          ...current,
                          keywords,
                        }));
                      }}
                    />
                    <FieldHelper>Separate keywords with commas.</FieldHelper>
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel>Extra Crawler Options</FieldLabel>
                    <CheckboxRow>
                      <input
                        type="checkbox"
                        checked={seoDraft.robots?.follow !== false}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            robots: {
                              ...current.robots,
                              follow: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Allow crawlers to follow links on this page</span>
                    </CheckboxRow>
                    <CheckboxRow>
                      <input
                        type="checkbox"
                        checked={Boolean(seoDraft.robots?.noarchive)}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            robots: {
                              ...current.robots,
                              noarchive: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Hide cached copy (noarchive)</span>
                    </CheckboxRow>
                    <CheckboxRow>
                      <input
                        type="checkbox"
                        checked={Boolean(seoDraft.robots?.nosnippet)}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            robots: {
                              ...current.robots,
                              nosnippet: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Hide text preview snippet (nosnippet)</span>
                    </CheckboxRow>
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel>Sitemap Controls</FieldLabel>
                    <CheckboxRow>
                      <input
                        type="checkbox"
                        checked={seoDraft.sitemap?.include !== false}
                        onChange={(e) =>
                          applySeoUpdate((current) => ({
                            ...current,
                            sitemap: {
                              ...current.sitemap,
                              include: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Include in sitemap</span>
                    </CheckboxRow>
                    <TwoColumnGrid>
                      <FieldGroup>
                        <FieldLabel htmlFor="eb-seo-sitemap-priority">
                          Priority
                        </FieldLabel>
                        <TextInput
                          id="eb-seo-sitemap-priority"
                          type="number"
                          min="0"
                          max="1"
                          step="0.1"
                          placeholder="0.5"
                          value={
                            seoDraft.sitemap?.priority !== undefined
                              ? String(seoDraft.sitemap.priority)
                              : ""
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === "") {
                              applySeoUpdate((current) => ({
                                ...current,
                                sitemap: {
                                  ...current.sitemap,
                                  priority: undefined,
                                },
                              }));
                              return;
                            }
                            const num = Number(raw);
                            if (!Number.isNaN(num)) {
                              const clamped = Math.min(1, Math.max(0, num));
                              applySeoUpdate((current) => ({
                                ...current,
                                sitemap: {
                                  ...current.sitemap,
                                  priority: clamped,
                                },
                              }));
                            }
                          }}
                        />
                      </FieldGroup>

                      <FieldGroup>
                        <FieldLabel htmlFor="eb-seo-sitemap-changefreq">
                          Update Frequency
                        </FieldLabel>
                        <SelectInput
                          id="eb-seo-sitemap-changefreq"
                          value={seoDraft.sitemap?.changefreq ?? ""}
                          onChange={(e) =>
                            applySeoUpdate((current) => ({
                              ...current,
                              sitemap: {
                                ...current.sitemap,
                                changefreq: e.target.value
                                  ? (e.target.value as NonNullable<
                                      PageSitemapConfig["changefreq"]
                                    >)
                                  : undefined,
                              },
                            }))
                          }
                        >
                          <option value="">Automatic</option>
                          {CHANGE_FREQS.map((freq) => (
                            <option key={freq} value={freq}>
                              {freq}
                            </option>
                          ))}
                        </SelectInput>
                      </FieldGroup>
                    </TwoColumnGrid>
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-seo-schema-preset">
                      Rich Result Type
                    </FieldLabel>
                    <SelectInput
                      id="eb-seo-schema-preset"
                      value={seoDraft.structuredData?.preset ?? "WebPage"}
                      onChange={(e) =>
                        applySeoUpdate((current) => ({
                          ...current,
                          structuredData: {
                            ...current.structuredData,
                            preset: e.target.value as NonNullable<
                              PageStructuredDataConfig["preset"]
                            >,
                          },
                        }))
                      }
                    >
                      {SCHEMA_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldGroup>

                  <FieldGroup>
                    <LabelRow>
                      <FieldLabel>JSON-LD Preview</FieldLabel>
                      <SmallActionButton
                        type="button"
                        onClick={handleCopyJsonLd}
                      >
                        {copiedSchema ? "Copied!" : "Copy"}
                      </SmallActionButton>
                    </LabelRow>
                    <CodeBlock data-testid="jsonld-preview">
                      {formattedJsonLd}
                    </CodeBlock>
                  </FieldGroup>
                </AccordionBody>
              )}
            </Accordion>
          </>
        )}

        {activeTab === "checklist" && (
          <>
            <FieldGroup>
              <ChecklistGroupTitle>
                Quick Fixes ({quickFixes.length})
              </ChecklistGroupTitle>
              {quickFixes.length === 0 ? (
                <AllClearCard>
                  <CheckCircleIcon />
                  <span>Everything looks great — no quick fixes left!</span>
                </AllClearCard>
              ) : (
                <IssueList>
                  {quickFixes.map((issue) => {
                    const copy = getFriendlyIssueCopy(issue);
                    const isError = issue.severity === "error";
                    return (
                      <FixCard key={issue.id} $isError={isError}>
                        <FixIconWrap $isError={isError}>
                          <AlertIcon />
                        </FixIconWrap>
                        <FixContent>
                          <FixTitle>{copy.title}</FixTitle>
                          {copy.hint && <FixHint>{copy.hint}</FixHint>}
                          {(copy.focusTarget ||
                            (copy.showOnPage && issue.path && onFocusPath)) && (
                            <FixActions>
                              {copy.focusTarget && copy.actionLabel && (
                                <FixActionButton
                                  type="button"
                                  onClick={() =>
                                    handleJumpToField(copy.focusTarget!)
                                  }
                                >
                                  {copy.actionLabel}
                                </FixActionButton>
                              )}
                              {copy.showOnPage && issue.path && onFocusPath && (
                                <FixActionButton
                                  type="button"
                                  onClick={() => onFocusPath(issue.path!)}
                                >
                                  Show on page
                                </FixActionButton>
                              )}
                            </FixActions>
                          )}
                        </FixContent>
                      </FixCard>
                    );
                  })}
                </IssueList>
              )}
            </FieldGroup>

            {passingChecks.length > 0 && (
              <Accordion>
                <AccordionTrigger
                  type="button"
                  aria-expanded={passingExpanded}
                  onClick={() => setPassingExpanded((prev) => !prev)}
                >
                  <span>Passing Checks ✓ ({passingChecks.length})</span>
                  <ChevronIcon open={passingExpanded} />
                </AccordionTrigger>
                {passingExpanded && (
                  <AccordionBody>
                    {passingChecks.map((issue) => (
                      <PassRow key={issue.id}>
                        <PassIcon>
                          <CheckCircleIcon />
                        </PassIcon>
                        <span>{issue.message}</span>
                      </PassRow>
                    ))}
                  </AccordionBody>
                )}
              </Accordion>
            )}
          </>
        )}
      </Body>
    </PanelRoot>
  );
};
