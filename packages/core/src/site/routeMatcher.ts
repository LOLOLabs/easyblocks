import type {
  DynamicCollectionDefinition,
  PageRecord,
  RedirectRecord,
  RouteResolutionResult,
  SystemPageType,
} from "./types";

const SYSTEM_FILE_SEGMENTS = new Set([
  "404",
  "not-found",
  "500",
  "error",
  "maintenance",
]);

function getAncestorFolderPaths(pathname: string): string[] {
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

export function getSystemPageFolderPath(page: PageRecord): string {
  const normalized = normalizeRoutePath(page.path);
  if (normalized === "/") {
    return "/";
  }
  const segments = normalized.slice(1).split("/").filter(Boolean);
  if (
    segments.length > 0 &&
    SYSTEM_FILE_SEGMENTS.has(segments[segments.length - 1].toLowerCase())
  ) {
    segments.pop();
  }
  return segments.length === 0 ? "/" : "/" + segments.join("/");
}

export function resolveNearestSystemPage(
  pages: PageRecord[],
  pathname: string,
  systemPageType: SystemPageType
): PageRecord | null {
  const matching = pages.filter(
    (page) => page.kind === "system" && page.systemPageType === systemPageType
  );
  if (matching.length === 0) {
    return null;
  }

  const ancestors = getAncestorFolderPaths(pathname);
  for (const folder of ancestors) {
    const found = matching.find(
      (page) => getSystemPageFolderPath(page) === folder
    );
    if (found) {
      return found;
    }
  }

  return matching[0] ?? null;
}

const DYNAMIC_SEGMENT_RE = /^\[([^\]]+)\]$/;
const CATCH_ALL_SEGMENT_RE = /^\[\.\.\.([^\]]+)\]$/;
const STATIC_KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PARAM_NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function normalizeRoutePath(path: string): string {
  let cleaned = (path ?? "").trim();

  const queryOrHashIndex = cleaned.search(/[?#]/);
  if (queryOrHashIndex !== -1) {
    cleaned = cleaned.slice(0, queryOrHashIndex);
  }

  if (!cleaned) {
    return "/";
  }

  if (!cleaned.startsWith("/")) {
    cleaned = "/" + cleaned;
  }

  cleaned = cleaned.replace(/\/+/g, "/");

  if (cleaned.length > 1 && cleaned.endsWith("/")) {
    cleaned = cleaned.slice(0, -1);
  }

  if (cleaned === "/") {
    return "/";
  }

  const segments = cleaned
    .slice(1)
    .split("/")
    .map((segment) => {
      if (
        CATCH_ALL_SEGMENT_RE.test(segment) ||
        DYNAMIC_SEGMENT_RE.test(segment)
      ) {
        return segment;
      }
      return segment.toLowerCase();
    });

  return "/" + segments.join("/");
}

export function validateSlug(slug: string): {
  valid: boolean;
  error?: string;
  normalized: string;
} {
  const raw = slug ?? "";

  if (raw.trim().length === 0) {
    return {
      valid: false,
      error: "Slug cannot be empty.",
      normalized: "",
    };
  }

  if (/\s/.test(raw)) {
    return {
      valid: false,
      error: "Slug cannot contain spaces or whitespace.",
      normalized: normalizeRoutePath(raw),
    };
  }

  if (/[?#]/.test(raw)) {
    return {
      valid: false,
      error: "Slug cannot contain query strings or hash fragments.",
      normalized: normalizeRoutePath(raw),
    };
  }

  if (raw.includes("//")) {
    return {
      valid: false,
      error: "Slug cannot contain consecutive slashes.",
      normalized: normalizeRoutePath(raw),
    };
  }

  const normalized = normalizeRoutePath(raw);

  if (normalized === "/") {
    return { valid: true, normalized: "/" };
  }

  const rawWithLeadingSlash = raw.startsWith("/") ? raw : "/" + raw;
  const rawWithoutTrailingSlash =
    rawWithLeadingSlash.length > 1 && rawWithLeadingSlash.endsWith("/")
      ? rawWithLeadingSlash.slice(0, -1)
      : rawWithLeadingSlash;
  const rawSegments = rawWithoutTrailingSlash.slice(1).split("/");

  for (let i = 0; i < rawSegments.length; i++) {
    const segment = rawSegments[i];

    const catchAllMatch = segment.match(CATCH_ALL_SEGMENT_RE);
    if (catchAllMatch) {
      const paramName = catchAllMatch[1];
      if (!PARAM_NAME_RE.test(paramName)) {
        return {
          valid: false,
          error: `Invalid catch-all parameter name "${paramName}".`,
          normalized,
        };
      }
      if (i !== rawSegments.length - 1) {
        return {
          valid: false,
          error: "Catch-all segment must be the last segment in the path.",
          normalized,
        };
      }
      continue;
    }

    const dynamicMatch = segment.match(DYNAMIC_SEGMENT_RE);
    if (dynamicMatch) {
      const paramName = dynamicMatch[1];
      if (paramName.startsWith(".") || !PARAM_NAME_RE.test(paramName)) {
        return {
          valid: false,
          error: `Invalid dynamic parameter name "${paramName}".`,
          normalized,
        };
      }
      continue;
    }

    if (/[A-Z]/.test(segment)) {
      return {
        valid: false,
        error: `Static segment "${segment}" must be lowercase.`,
        normalized,
      };
    }

    if (!STATIC_KEBAB_RE.test(segment)) {
      return {
        valid: false,
        error: `Static segment "${segment}" must use kebab-case (lowercase letters, numbers, and single hyphens).`,
        normalized,
      };
    }
  }

  return { valid: true, normalized };
}

export function matchRoutePattern(
  pattern: string,
  pathname: string
): {
  matched: boolean;
  params: Record<string, string | string[]>;
  score: number;
} {
  const normalizedPattern = normalizeRoutePath(pattern);
  const normalizedPathname = normalizeRoutePath(pathname);

  const patternSegments =
    normalizedPattern === "/" ? [] : normalizedPattern.slice(1).split("/");
  const pathnameSegments =
    normalizedPathname === "/" ? [] : normalizedPathname.slice(1).split("/");

  const params: Record<string, string | string[]> = {};
  let score = 0;

  for (let i = 0; i < patternSegments.length; i++) {
    const patternSegment = patternSegments[i];

    const catchAllMatch = patternSegment.match(CATCH_ALL_SEGMENT_RE);
    if (catchAllMatch) {
      if (i !== patternSegments.length - 1) {
        return { matched: false, params: {}, score: 0 };
      }

      const remaining = pathnameSegments.slice(i);
      if (remaining.length === 0) {
        return { matched: false, params: {}, score: 0 };
      }

      params[catchAllMatch[1]] = remaining.map(safeDecodeURIComponent);
      score += 1;
      return { matched: true, params, score };
    }

    if (i >= pathnameSegments.length) {
      return { matched: false, params: {}, score: 0 };
    }

    const dynamicMatch = patternSegment.match(DYNAMIC_SEGMENT_RE);
    if (dynamicMatch) {
      params[dynamicMatch[1]] = safeDecodeURIComponent(pathnameSegments[i]);
      score += 10;
      continue;
    }

    if (patternSegment !== pathnameSegments[i]) {
      return { matched: false, params: {}, score: 0 };
    }

    score += 100;
  }

  if (patternSegments.length !== pathnameSegments.length) {
    return { matched: false, params: {}, score: 0 };
  }

  return { matched: true, params, score };
}

export interface ResolveSiteRouteOptions {
  pathname: string;
  pages: PageRecord[];
  redirects?: RedirectRecord[];
  collections?: Record<string, DynamicCollectionDefinition>;
  locale?: string;
  includeDrafts?: boolean;
}

export async function resolveSiteRoute({
  pathname,
  pages,
  redirects = [],
  collections = {},
  locale,
  includeDrafts = false,
}: ResolveSiteRouteOptions): Promise<RouteResolutionResult> {
  const normalizedPath = normalizeRoutePath(pathname);

  // 1. Check enabled redirects (exact normalized fromPath match)
  for (const redirect of redirects) {
    if (
      redirect.enabled &&
      normalizeRoutePath(redirect.fromPath) === normalizedPath
    ) {
      return {
        type: "redirect",
        statusCode: redirect.statusCode,
        redirect,
      };
    }
  }

  const system404Page = resolveNearestSystemPage(pages, normalizedPath, "404");

  // 2. Filter candidate non-system pages respecting draft status
  const candidates = pages.filter(
    (page) =>
      page.kind !== "system" && (includeDrafts || page.status === "published")
  );

  // 3. Exact static match first
  for (const page of candidates) {
    if (page.kind !== "static") {
      continue;
    }

    const localizedPath = locale ? page.localizedPaths?.[locale] : undefined;
    const matchesDefault = normalizeRoutePath(page.path) === normalizedPath;
    const matchesLocalized =
      localizedPath !== undefined &&
      normalizeRoutePath(localizedPath) === normalizedPath;

    if (matchesDefault || matchesLocalized) {
      return {
        type: "page",
        statusCode: 200,
        page,
        params: {},
        matchedPath: normalizedPath,
      };
    }
  }

  // 4. Collect matching dynamic patterns, sorted by highest specificity score
  const dynamicMatches: Array<{
    page: PageRecord;
    params: Record<string, string | string[]>;
    score: number;
  }> = [];

  for (const page of candidates) {
    if (page.kind !== "dynamic" || !page.dynamicConfig) {
      continue;
    }

    const patterns: string[] = [];
    const localizedPath = locale ? page.localizedPaths?.[locale] : undefined;
    if (localizedPath) {
      patterns.push(localizedPath);
    }
    patterns.push(page.path);

    let bestMatch: {
      params: Record<string, string | string[]>;
      score: number;
    } | null = null;

    const seen = new Set<string>();
    for (const pattern of patterns) {
      const normalizedPattern = normalizeRoutePath(pattern);
      if (seen.has(normalizedPattern)) {
        continue;
      }
      seen.add(normalizedPattern);

      const match = matchRoutePattern(pattern, normalizedPath);
      if (match.matched && (!bestMatch || match.score > bestMatch.score)) {
        bestMatch = { params: match.params, score: match.score };
      }
    }

    if (bestMatch) {
      dynamicMatches.push({
        page,
        params: bestMatch.params,
        score: bestMatch.score,
      });
    }
  }

  dynamicMatches.sort((a, b) => b.score - a.score);

  for (const candidate of dynamicMatches) {
    const dynamicConfig = candidate.page.dynamicConfig!;
    const collection = collections[dynamicConfig.collectionId];
    if (!collection) {
      continue;
    }

    const rawParam = candidate.params[dynamicConfig.paramName];
    const slugValue = Array.isArray(rawParam) ? rawParam.join("/") : rawParam;
    if (!slugValue) {
      continue;
    }

    const item = await collection.getItemBySlug(slugValue, { locale });
    if (item && (includeDrafts || item.published !== false)) {
      return {
        type: "page",
        statusCode: 200,
        page: candidate.page,
        params: candidate.params,
        matchedPath: normalizedPath,
        dynamicItem: item,
      };
    }
  }

  // 5. Fall through to 404
  return {
    type: "not-found",
    statusCode: 404,
    page: system404Page,
    matchedPath: normalizedPath,
  };
}
