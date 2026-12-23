import React, { useEffect, useMemo, useState } from "react";
import {
  Backend,
  DynamicCollectionDefinition,
  LayoutRecord,
  PageKind,
  PageRecord,
  PageStatus,
  SiteSettings,
  SystemPageType,
  getSystemPageFolderPath,
  normalizeRoutePath,
  resolveLayoutForPath,
  validateSlug,
} from "@lololabs/easyblocks-core";
import styled from "styled-components";

export interface SitePagesPanelProps {
  backend: Backend;
  pages: PageRecord[];
  layouts: LayoutRecord[];
  siteSettings: SiteSettings | null;
  activePageId?: string | null;
  activeLayoutId?: string | null;
  collections?: Record<string, DynamicCollectionDefinition>;
  defaultPageRootComponent?: string;
  defaultLayoutRootComponent?: string;
  seoScoreByPageId?: Record<string, number>;
  onSelectPage: (page: PageRecord) => void;
  onSelectLayout: (layout: LayoutRecord) => void;
  onOpenPageSeo?: (page: PageRecord) => void;
  onOpenSiteSeo?: () => void;
  onPagesChanged: () => void | Promise<void>;
  onCreatePageDocument?: (args: {
    title: string;
    kind: PageKind;
    rootComponentId: string;
    systemPageType?: SystemPageType;
  }) => Promise<string>;
  onCreateLayoutDocument?: (args: {
    name: string;
    rootComponentId: string;
    scopePath?: string;
  }) => Promise<string>;
}

const DEFAULT_LAYOUT_VALUE = "__inherit_folder__";
const NO_LAYOUT_VALUE = "__standalone__";
const ROOT_FOLDER_VALUE = "/";

function createId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}_${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isHomePage(
  page: PageRecord,
  siteSettings: SiteSettings | null
): boolean {
  if (page.kind !== "static") {
    return false;
  }
  return (
    normalizeRoutePath(page.path) === "/" ||
    (Boolean(siteSettings?.homePageId) && siteSettings?.homePageId === page.id)
  );
}

function getLayoutSelectValue(layoutId?: string | null): string {
  if (layoutId === null) {
    return NO_LAYOUT_VALUE;
  }
  if (typeof layoutId === "string" && layoutId.length > 0) {
    return layoutId;
  }
  return DEFAULT_LAYOUT_VALUE;
}

function parseLayoutSelectValue(value: string): string | null | undefined {
  if (value === DEFAULT_LAYOUT_VALUE) {
    return undefined;
  }
  if (value === NO_LAYOUT_VALUE) {
    return null;
  }
  return value;
}

function getEffectiveDefaultLayoutId(
  layouts: LayoutRecord[],
  siteSettings: SiteSettings | null
): string | null {
  if (
    siteSettings?.defaultLayoutId &&
    layouts.some((l) => l.id === siteSettings.defaultLayoutId)
  ) {
    return siteSettings.defaultLayoutId;
  }
  return layouts.find((l) => l.isDefault)?.id ?? null;
}

function getLayoutScopePath(
  layout: LayoutRecord,
  defaultLayoutId: string | null
): string | null {
  if (typeof layout.scopePath === "string" && layout.scopePath.trim()) {
    return normalizeRoutePath(layout.scopePath);
  }
  if (layout.id === defaultLayoutId || layout.isDefault) {
    return "/";
  }
  return null;
}

function formatAppPath(prefix: string, fileName?: string): string {
  const norm = normalizeRoutePath(prefix);
  const base = norm === "/" ? "app" : `app${norm}`;
  return fileName ? `${base}/${fileName}` : base;
}

function getSystemFileName(type?: SystemPageType): string {
  switch (type) {
    case "404":
      return "not-found";
    case "500":
    case "error":
      return "error";
    case "maintenance":
      return "maintenance";
    default:
      return "error";
  }
}

function getFriendlySystemLabel(
  type?: SystemPageType,
  fallbackTitle?: string
): string {
  switch (type) {
    case "404":
      return "404 Page";
    case "500":
      return "Error Page";
    case "maintenance":
      return "Maintenance";
    case "error":
      return fallbackTitle || "Error Page";
    default:
      return fallbackTitle || "Error Page";
  }
}

function getFriendlyDomain(siteSettings: SiteSettings | null): string {
  const raw = siteSettings?.siteUrl?.trim();
  if (!raw) {
    return "yoursite.com";
  }
  return raw.replace(/^https?:\/\//i, "").replace(/\/+$/, "") || "yoursite.com";
}

function getSeoScoreTone(score: number): "green" | "amber" | "red" {
  if (score >= 80) {
    return "green";
  }
  if (score >= 50) {
    return "amber";
  }
  return "red";
}

function getFolderPrefixForPath(path: string): string {
  const normalized = normalizeRoutePath(path);
  if (normalized === "/") {
    return "/";
  }
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length <= 1) {
    return "/";
  }
  return `/${segments.slice(0, -1).join("/")}`;
}

function combineFolderAndSlug(folderPrefix: string, slugInput: string): string {
  const trimmed = slugInput.trim();
  if (!trimmed) {
    return folderPrefix;
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  if (!folderPrefix || folderPrefix === "/") {
    return `/${trimmed}`;
  }
  return `${folderPrefix.replace(/\/+$/, "")}/${trimmed}`;
}

function getRelativeSegment(fullPath: string, folderPrefix: string): string {
  const normalized = normalizeRoutePath(fullPath);
  if (normalized === "/") {
    return "/";
  }
  if (folderPrefix !== "/" && normalized.startsWith(`${folderPrefix}/`)) {
    return normalized.slice(folderPrefix.length + 1);
  }
  return normalized.replace(/^\//, "");
}

function getSlugValidationInput(
  rawInput: string,
  kind: PageKind
): { valid: boolean; error?: string; normalized: string; slug: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Please enter a web address for this page.",
      normalized: "",
      slug: "",
    };
  }
  if (trimmed === "/") {
    if (kind === "dynamic") {
      return {
        valid: false,
        error: "Item templates need a dynamic segment like /posts/[slug].",
        normalized: "/",
        slug: "/",
      };
    }
    return { valid: true, normalized: "/", slug: "/" };
  }

  const validation = validateSlug(trimmed);
  if (!validation.valid) {
    return {
      valid: false,
      normalized: validation.normalized,
      slug: trimmed.replace(/^\/+|\/+$/g, ""),
      error:
        kind === "dynamic"
          ? "Use lowercase letters, numbers, hyphens, and a segment like posts/[slug]."
          : "Use lowercase letters, numbers, and hyphens only — like about-us.",
    };
  }

  const segments = validation.normalized.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? "";
  return {
    valid: true,
    normalized: validation.normalized,
    slug: lastSegment || validation.normalized,
  };
}

function makeUniqueCopyPath(
  basePath: string,
  existingPaths: Set<string>
): { slug: string; path: string } {
  const normalized = normalizeRoutePath(basePath);
  const rawBase = normalized === "/" ? "/home" : normalized;
  let attempt = 1;
  let candidate = `${rawBase}-copy`;
  while (existingPaths.has(candidate)) {
    attempt += 1;
    candidate = `${rawBase}-copy-${attempt}`;
  }
  const segments = candidate.split("/").filter(Boolean);
  return {
    slug: segments[segments.length - 1] ?? "copy",
    path: candidate,
  };
}

function isDynamicSegment(segment: string): boolean {
  return segment.startsWith("[") && segment.endsWith("]");
}

/* -------------------------------------------------------------------------- */
/*                       Next.js App Router Tree Builder                      */
/* -------------------------------------------------------------------------- */

interface AppFolderNode {
  key: string; // "folder:/", "folder:/posts", "folder:/posts/[slug]"
  name: string; // "app", "posts", "[slug]"
  prefix: string; // "/", "/posts", "/posts/[slug]"
  isDynamic: boolean;
  layout: LayoutRecord | null;
  page: PageRecord | null;
  extraPages: PageRecord[];
  systemPages: PageRecord[]; // not-found, error, maintenance
  subfolders: AppFolderNode[];
  itemCount: number;
}

interface FolderOption {
  prefix: string;
  label: string;
}

function collectFolderOptions(root: AppFolderNode): FolderOption[] {
  const out: FolderOption[] = [];
  const walk = (node: AppFolderNode) => {
    out.push({
      prefix: node.prefix,
      label: node.prefix === "/" ? "app (/)" : formatAppPath(node.prefix),
    });
    for (const sub of node.subfolders) {
      walk(sub);
    }
  };
  walk(root);
  return out;
}

function buildAppRouterTree(args: {
  pages: PageRecord[];
  layouts: LayoutRecord[];
  defaultLayoutId: string | null;
  extraFolders?: string[];
}): { root: AppFolderNode; unscopedLayouts: LayoutRecord[] } {
  const { pages, layouts, defaultLayoutId, extraFolders = [] } = args;

  const root: AppFolderNode = {
    key: "folder:/",
    name: "app",
    prefix: "/",
    isDynamic: false,
    layout: null,
    page: null,
    extraPages: [],
    systemPages: [],
    subfolders: [],
    itemCount: 0,
  };

  const folderMap = new Map<string, AppFolderNode>();
  folderMap.set("/", root);

  const ensureFolder = (prefix: string): AppFolderNode => {
    const normalized = normalizeRoutePath(prefix);
    const existing = folderMap.get(normalized);
    if (existing) {
      return existing;
    }
    const segments = normalized.split("/").filter(Boolean);
    let current = root;
    let built = "";
    for (const seg of segments) {
      built += `/${seg}`;
      let next = folderMap.get(built);
      if (!next) {
        next = {
          key: `folder:${built}`,
          name: seg,
          prefix: built,
          isDynamic: isDynamicSegment(seg),
          layout: null,
          page: null,
          extraPages: [],
          systemPages: [],
          subfolders: [],
          itemCount: 0,
        };
        folderMap.set(built, next);
        current.subfolders.push(next);
      }
      current = next;
    }
    return current;
  };

  for (const fp of extraFolders) {
    ensureFolder(fp);
  }

  // Place scoped layouts into their folder; collect unscoped reusable layouts separately
  const unscopedLayouts: LayoutRecord[] = [];
  for (const layout of layouts) {
    const scope = getLayoutScopePath(layout, defaultLayoutId);
    if (scope !== null) {
      const folder = ensureFolder(scope);
      if (!folder.layout) {
        folder.layout = layout;
      } else {
        unscopedLayouts.push(layout);
      }
    } else {
      unscopedLayouts.push(layout);
    }
  }

  // Place static, dynamic, and system pages into their exact Next.js route folder
  for (const page of pages) {
    if (page.kind === "system") {
      const folderPrefix = getSystemPageFolderPath(page);
      const folder = ensureFolder(folderPrefix);
      folder.systemPages.push(page);
      continue;
    }

    const folder = ensureFolder(normalizeRoutePath(page.path));
    if (!folder.page) {
      folder.page = page;
    } else {
      folder.extraPages.push(page);
    }
  }

  const systemOrder = (type?: SystemPageType): number => {
    if (type === "404") return 0;
    if (type === "500" || type === "error") return 1;
    if (type === "maintenance") return 2;
    return 3;
  };

  const finalize = (node: AppFolderNode): number => {
    node.systemPages.sort(
      (a, b) => systemOrder(a.systemPageType) - systemOrder(b.systemPageType)
    );
    node.subfolders.sort((a, b) => {
      if (a.isDynamic !== b.isDynamic) {
        return a.isDynamic ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });

    let count =
      (node.layout ? 1 : 0) +
      (node.page ? 1 : 0) +
      node.extraPages.length +
      node.systemPages.length;
    for (const sub of node.subfolders) {
      count += finalize(sub);
    }
    node.itemCount = count;
    return count;
  };

  finalize(root);
  return { root, unscopedLayouts };
}

function findAncestorFolderKeysForTarget(
  node: AppFolderNode,
  targetPageId?: string | null,
  targetLayoutId?: string | null,
  ancestors: string[] = []
): string[] | null {
  const pathKeys = [...ancestors, node.key];
  if (
    (targetPageId &&
      (node.page?.id === targetPageId ||
        node.extraPages.some((p) => p.id === targetPageId) ||
        node.systemPages.some((p) => p.id === targetPageId))) ||
    (targetLayoutId && node.layout?.id === targetLayoutId)
  ) {
    return pathKeys;
  }
  for (const sub of node.subfolders) {
    const found = findAncestorFolderKeysForTarget(
      sub,
      targetPageId,
      targetLayoutId,
      pathKeys
    );
    if (found) {
      return found;
    }
  }
  return null;
}

function filterAppTree(
  node: AppFolderNode,
  query: string,
  collections?: Record<string, DynamicCollectionDefinition>
): { filtered: AppFolderNode | null; matchedFolderKeys: Set<string> } {
  const matchedFolderKeys = new Set<string>();

  const pageMatches = (page: PageRecord): boolean => {
    const colLabel = page.dynamicConfig?.collectionId
      ? collections?.[page.dynamicConfig.collectionId]?.label ??
        page.dynamicConfig.collectionId
      : "";
    const sysName =
      page.kind === "system" ? getSystemFileName(page.systemPageType) : "";
    return (
      page.title.toLowerCase().includes(query) ||
      page.path.toLowerCase().includes(query) ||
      colLabel.toLowerCase().includes(query) ||
      sysName.toLowerCase().includes(query) ||
      (page.kind !== "system" && "page".includes(query))
    );
  };

  const layoutMatches = (layout: LayoutRecord): boolean =>
    layout.name.toLowerCase().includes(query) ||
    (layout.description ?? "").toLowerCase().includes(query) ||
    "layout".includes(query);

  const visit = (cur: AppFolderNode): AppFolderNode | null => {
    const folderMatches =
      cur.prefix !== "/" &&
      (cur.name.toLowerCase().includes(query) ||
        cur.prefix.toLowerCase().includes(query));

    const matchedSubfolders: AppFolderNode[] = [];
    for (const sub of cur.subfolders) {
      const nextSub = visit(sub);
      if (nextSub) {
        matchedSubfolders.push(nextSub);
      }
    }

    const keepLayout =
      cur.layout && (folderMatches || layoutMatches(cur.layout))
        ? cur.layout
        : null;
    const keepPage =
      cur.page && (folderMatches || pageMatches(cur.page)) ? cur.page : null;
    const keepExtra = cur.extraPages.filter(
      (p) => folderMatches || pageMatches(p)
    );
    const keepSystem = cur.systemPages.filter(
      (p) => folderMatches || pageMatches(p)
    );

    const hasOwnMatch =
      folderMatches ||
      Boolean(keepLayout) ||
      Boolean(keepPage) ||
      keepExtra.length > 0 ||
      keepSystem.length > 0;

    if (!hasOwnMatch && matchedSubfolders.length === 0) {
      return null;
    }

    matchedFolderKeys.add(cur.key);
    return {
      ...cur,
      layout: keepLayout,
      page: keepPage,
      extraPages: keepExtra,
      systemPages: keepSystem,
      subfolders: folderMatches ? cur.subfolders : matchedSubfolders,
    };
  };

  return { filtered: visit(node), matchedFolderKeys };
}

/* -------------------------------------------------------------------------- */
/*                                 Icons (SVG)                                */
/* -------------------------------------------------------------------------- */

const IconPlus = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M8 3.25V12.75M3.25 8H12.75"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const IconSearch = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M10.5 10.5L13.5 13.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const IconClose = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M4 4L12 12M12 4L4 12"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

const IconGear = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M8 1.9V3.2M8 12.8V14.1M14.1 8H12.8M3.2 8H1.9M12.3 3.7L11.4 4.6M4.6 11.4L3.7 12.3M12.3 12.3L11.4 11.4M4.6 4.6L3.7 3.7"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const IconChevron = ({ $open }: { $open: boolean }) => (
  <svg
    width="11"
    height="11"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{
      transform: $open ? "rotate(90deg)" : "rotate(0deg)",
      transition: "transform 120ms ease",
      flexShrink: 0,
    }}
  >
    <path
      d="M6 3.75L10.25 8L6 12.25"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconFolder = ({
  open,
  dynamic,
}: {
  open?: boolean;
  dynamic?: boolean;
}) => {
  const fill = dynamic
    ? open
      ? "#ddd6fe"
      : "#ede9fe"
    : open
    ? "#fde68a"
    : "#fef3c7";
  const backFill = dynamic ? "#ede9fe" : "#fef3c7";
  const stroke = dynamic ? "#7c3aed" : "#d97706";
  return open ? (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.75 4.25C1.75 3.42 2.42 2.75 3.25 2.75H6.15C6.55 2.75 6.93 2.91 7.21 3.19L8.25 4.25H12.75C13.58 4.25 14.25 4.92 14.25 5.75V6.75H3.35L1.75 12.25V4.25Z"
        fill={backFill}
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M2.9 6.75H14.5L13.1 12.45C12.97 12.96 12.51 13.25 11.98 13.25H2.85C2.16 13.25 1.65 12.6 1.82 11.93L2.9 6.75Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.75 4.25C1.75 3.42 2.42 2.75 3.25 2.75H6.15C6.55 2.75 6.93 2.91 7.21 3.19L8.25 4.25H12.75C13.58 4.25 14.25 4.92 14.25 5.75V11.75C14.25 12.58 13.58 13.25 12.75 13.25H3.25C2.42 13.25 1.75 12.58 1.75 11.75V4.25Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const IconFolderPlus = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M1.75 4.25C1.75 3.42 2.42 2.75 3.25 2.75H6.15C6.55 2.75 6.93 2.91 7.21 3.19L8.25 4.25H12.75C13.58 4.25 14.25 4.92 14.25 5.75V11.75C14.25 12.58 13.58 13.25 12.75 13.25H3.25C2.42 13.25 1.75 12.58 1.75 11.75V4.25Z"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M8 7V10.5M6.25 8.75H9.75"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const IconHome = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M2.5 7.2L8 2.5L13.5 7.2V13.25H9.75V9.5H6.25V13.25H2.5V7.2Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const IconPage = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M4 2.25H9.5L12.5 5.25V13.75H4V2.25Z"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path d="M9.25 2.25V5.5H12.5" stroke="currentColor" strokeWidth="1.3" />
    <path
      d="M6.25 8.5H10.25M6.25 11H8.75"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
  </svg>
);

const IconTemplate = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="2.25"
      y="2.25"
      width="11.5"
      height="11.5"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.35"
    />
    <path
      d="M2.25 6H13.75M6.25 6V13.75"
      stroke="currentColor"
      strokeWidth="1.25"
    />
  </svg>
);

const IconLayout = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2.5"
      width="12"
      height="11"
      rx="1.8"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <path d="M2 5.75H14M2 10.5H14" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const IconNotFound = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.35" />
    <path
      d="M6.4 6.2C6.4 5.3 7.1 4.75 8 4.75C8.9 4.75 9.6 5.3 9.6 6.1C9.6 7.05 8 7.3 8 8.45"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <circle cx="8" cy="11" r="0.8" fill="currentColor" />
  </svg>
);

const IconError = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M8 2.4L14 13H2L8 2.4Z"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M8 6.4V9.3M8 11.4H8.01"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const IconMore = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="3.5" cy="8" r="1.2" fill="currentColor" />
    <circle cx="8" cy="8" r="1.2" fill="currentColor" />
    <circle cx="12.5" cy="8" r="1.2" fill="currentColor" />
  </svg>
);

const IconSeo = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="7.2" cy="7.2" r="4.2" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M10.4 10.4L13.5 13.5"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
    />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*                               Styled Elements                              */
/* -------------------------------------------------------------------------- */

const PanelRoot = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: #ffffff;
  color: #0f172a;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1.4;
  box-sizing: border-box;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 12px 9px;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
`;

const PanelTitle = styled.h2`
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: #0f172a;
  white-space: nowrap;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
`;

const LegendBar = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #eef2f6;
  font-size: 10.5px;
  color: #64748b;
  flex-shrink: 0;
`;

const LegendItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
`;

const LegendCode = styled.code<{
  $tone: "layout" | "page" | "not-found" | "error";
}>`
  padding: 0 4px;
  border-radius: 3px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  font-weight: 700;
  background: ${(p) =>
    p.$tone === "layout"
      ? "#f3e8ff"
      : p.$tone === "not-found"
      ? "#fef3c7"
      : p.$tone === "error"
      ? "#fee2e2"
      : "#dbeafe"};
  color: ${(p) =>
    p.$tone === "layout"
      ? "#7e22ce"
      : p.$tone === "not-found"
      ? "#b45309"
      : p.$tone === "error"
      ? "#b91c1c"
      : "#1d4ed8"};
`;

const IconBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  padding: 0;
  border-radius: 7px;
  border: 1px solid ${(p) => (p.$active ? "#bfdbfe" : "transparent")};
  background: ${(p) => (p.$active ? "#eff6ff" : "transparent")};
  color: ${(p) => (p.$active ? "#2563eb" : "#475569")};
  cursor: pointer;

  &:hover {
    background: ${(p) => (p.$active ? "#dbeafe" : "#f1f5f9")};
    color: ${(p) => (p.$active ? "#1d4ed8" : "#0f172a")};
  }
`;

const PrimaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid #2563eb;
  background: #2563eb;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;

  &:hover:not(:disabled) {
    background: #1d4ed8;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const SecondaryBtn = styled.button`
  height: 26px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #f1f5f9;
  }

  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
`;

const DangerBtn = styled.button`
  height: 26px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  margin-left: auto;

  &:hover:not(:disabled) {
    background: #fee2e2;
  }

  &:disabled {
    opacity: 0.45;
    border-color: #e2e8f0;
    background: #f1f5f9;
    color: #94a3b8;
    cursor: not-allowed;
  }
`;

const SearchWrap = styled.div`
  padding: 8px 10px 6px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
`;

const SearchBox = styled.div`
  position: relative;
  display: flex;
  align-items: center;

  svg:first-child {
    position: absolute;
    left: 9px;
    color: #94a3b8;
    pointer-events: none;
  }
`;

const SearchInput = styled.input`
  width: 100%;
  height: 29px;
  padding: 0 26px 0 29px;
  border-radius: 7px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #0f172a;
  font-size: 12px;
  outline: none;

  &::placeholder {
    color: #94a3b8;
  }

  &:focus {
    background: #ffffff;
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
  }
`;

const ClearSearchBtn = styled.button`
  position: absolute;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;

  &:hover {
    background: #e2e8f0;
    color: #334155;
  }
`;

const ScrollArea = styled.div`
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 8px 8px 24px;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const TreeChildren = styled.div<{ $root?: boolean }>`
  margin-left: ${(p) => (p.$root ? "0" : "11px")};
  padding-left: ${(p) => (p.$root ? "0" : "7px")};
  border-left: ${(p) => (p.$root ? "none" : "1px solid #e2e8f0")};
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const RowActions = styled.div<{ $alwaysVisible?: boolean }>`
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  opacity: ${(p) => (p.$alwaysVisible ? 1 : 0.72)};
  transition: opacity 120ms ease;
`;

const TreeRow = styled.div<{ $active?: boolean; $tone?: "layout" | "default" }>`
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  padding: 2px 5px;
  border-radius: 7px;
  background: ${(p) =>
    p.$active ? (p.$tone === "layout" ? "#f5f3ff" : "#eff6ff") : "transparent"};
  border: 1px solid
    ${(p) =>
      p.$active
        ? p.$tone === "layout"
          ? "#ddd6fe"
          : "#bfdbfe"
        : "transparent"};
  cursor: pointer;
  transition: background 120ms ease;

  &:hover {
    background: ${(p) =>
      p.$active ? (p.$tone === "layout" ? "#ede9fe" : "#e0edff") : "#f1f5f9"};
  }

  &:hover ${RowActions} {
    opacity: 1;
  }
`;

const FolderBtn = styled.button`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 2px;
  border: none;
  background: transparent;
  color: #0f172a;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
`;

const FolderNameText = styled.span<{ $dynamic?: boolean }>`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 600;
  color: ${(p) => (p.$dynamic ? "#6d28d9" : "#0f172a")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const FolderRouteHint = styled.span`
  font-size: 10px;
  font-weight: 500;
  color: #94a3b8;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const FileBtn = styled.button`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
`;

const FileIcon = styled.span<{
  $kind: "layout" | "home" | "page" | "dynamic" | "not-found" | "error";
  $active?: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 21px;
  border-radius: 5px;
  flex-shrink: 0;
  background: ${(p) => {
    if (p.$kind === "layout") return p.$active ? "#e9d5ff" : "#f3e8ff";
    if (p.$kind === "dynamic") return p.$active ? "#ddd6fe" : "#ede9fe";
    if (p.$kind === "not-found") return p.$active ? "#fde68a" : "#fef3c7";
    if (p.$kind === "error") return p.$active ? "#fecaca" : "#fee2e2";
    return p.$active ? "#dbeafe" : "#f1f5f9";
  }};
  color: ${(p) => {
    if (p.$kind === "layout") return "#7e22ce";
    if (p.$kind === "dynamic") return "#6d28d9";
    if (p.$kind === "not-found") return "#b45309";
    if (p.$kind === "error") return "#b91c1c";
    if (p.$active) return "#1d4ed8";
    return "#334155";
  }};
`;

const FileTextWrap = styled.div`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const FileTopLine = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
`;

const FileNameBadge = styled.code<{
  $kind: "layout" | "page" | "not-found" | "error" | "maintenance";
}>`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  color: ${(p) =>
    p.$kind === "layout"
      ? "#7e22ce"
      : p.$kind === "not-found"
      ? "#b45309"
      : p.$kind === "error"
      ? "#b91c1c"
      : p.$kind === "maintenance"
      ? "#0369a1"
      : "#1d4ed8"};
  flex-shrink: 0;
`;

const FileLabel = styled.span<{ $active?: boolean }>`
  font-size: 11.5px;
  font-weight: ${(p) => (p.$active ? 600 : 500)};
  color: ${(p) => (p.$active ? "#0f172a" : "#475569")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const FileSubLine = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  color: #64748b;
  min-width: 0;
`;

const StatusInline = styled.span<{ $status: PageStatus }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  font-weight: 600;
  color: ${(p) =>
    p.$status === "published"
      ? "#15803d"
      : p.$status === "draft"
      ? "#b45309"
      : "#64748b"};
  flex-shrink: 0;

  &::before {
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: ${(p) =>
      p.$status === "published"
        ? "#22c55e"
        : p.$status === "draft"
        ? "#f59e0b"
        : "#94a3b8"};
  }
`;

const SmallChip = styled.span<{ $tone?: "violet" | "green" | "slate" }>`
  padding: 0 5px;
  border-radius: 4px;
  font-size: 9.5px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
  background: ${(p) =>
    p.$tone === "violet"
      ? "#ede9fe"
      : p.$tone === "green"
      ? "#dcfce7"
      : "#f1f5f9"};
  color: ${(p) =>
    p.$tone === "violet"
      ? "#6d28d9"
      : p.$tone === "green"
      ? "#15803d"
      : "#475569"};
`;

const SeoDot = styled.span<{ $tone: "green" | "amber" | "red" }>`
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;
  background: ${(p) =>
    p.$tone === "green"
      ? "#22c55e"
      : p.$tone === "amber"
      ? "#f59e0b"
      : "#ef4444"};
`;

const SmallActionBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 22px;
  height: 22px;
  padding: 0 3px;
  border: none;
  border-radius: 5px;
  background: ${(p) => (p.$active ? "#dbeafe" : "transparent")};
  color: ${(p) => (p.$active ? "#1d4ed8" : "#64748b")};
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: ${(p) => (p.$active ? "#bfdbfe" : "#e2e8f0")};
    color: #0f172a;
  }
`;

const QuickMenu = styled.div`
  margin: 2px 0 6px 14px;
  padding: 6px;
  border-radius: 9px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const QuickMenuTitle = styled.div`
  padding: 2px 6px 5px;
  font-size: 10px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const QuickMenuItem = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 7px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #0f172a;
  font-size: 11.5px;
  cursor: pointer;
  text-align: left;

  &:hover:not(:disabled) {
    background: #f1f5f9;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const QuickMenuLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
`;

const QuickMenuDesc = styled.span`
  font-size: 10px;
  color: #64748b;
`;

const InlineCard = styled.form`
  margin: 4px 2px 6px;
  padding: 11px;
  border-radius: 9px;
  border: 1px solid #bfdbfe;
  background: #f8fbff;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
`;

const CardTitle = styled.div`
  font-size: 12px;
  font-weight: 700;
  color: #0f172a;
`;

const TypePills = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  border-radius: 7px;
  background: #e2e8f0;
`;

const TypePill = styled.button<{ $active: boolean }>`
  height: 25px;
  border: none;
  border-radius: 5px;
  background: ${(p) => (p.$active ? "#ffffff" : "transparent")};
  color: ${(p) => (p.$active ? "#0f172a" : "#475569")};
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: ${(p) =>
    p.$active ? "0 1px 2px rgba(15, 23, 42, 0.08)" : "none"};
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
`;

const FieldLabel = styled.label`
  font-size: 11px;
  font-weight: 600;
  color: #475569;
`;

const TextInput = styled.input`
  width: 100%;
  height: 29px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 12px;
  outline: none;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
  }
`;

const SelectInput = styled.select`
  width: 100%;
  height: 29px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 12px;
  outline: none;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
  }
`;

const UrlPreview = styled.div`
  padding: 4px 8px;
  border-radius: 6px;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  color: #1d4ed8;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const InheritBanner = styled.div`
  padding: 6px 8px;
  border-radius: 6px;
  background: #f5f3ff;
  border: 1px solid #e9d5ff;
  color: #6d28d9;
  font-size: 11px;
  line-height: 1.35;
`;

const ErrorText = styled.div`
  padding: 6px 8px;
  border-radius: 6px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 11px;
  line-height: 1.35;
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  padding-top: 2px;
`;

const DrawerCard = styled.div`
  margin: 2px 0 6px 8px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CheckboxRow = styled.label`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  color: #1e40af;
  font-size: 11px;
  line-height: 1.35;
  cursor: pointer;

  input {
    margin-top: 2px;
  }
`;

const DrawerButtonsRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  padding-top: 4px;
  border-top: 1px solid #e2e8f0;
`;

const EmptyNote = styled.div`
  padding: 8px 10px;
  font-size: 11.5px;
  color: #94a3b8;
  font-style: italic;
`;

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function SitePagesPanel({
  backend,
  pages,
  layouts,
  siteSettings,
  activePageId,
  activeLayoutId,
  collections,
  defaultPageRootComponent = "StandardPage",
  defaultLayoutRootComponent = "SiteLayout",
  seoScoreByPageId,
  onSelectPage,
  onSelectLayout,
  onOpenPageSeo,
  onOpenSiteSeo,
  onPagesChanged,
  onCreatePageDocument,
  onCreateLayoutDocument,
}: SitePagesPanelProps) {
  const collectionList = useMemo(
    () => (collections ? Object.values(collections) : []),
    [collections]
  );
  const hasCollections = collectionList.length > 0;
  const domain = useMemo(() => getFriendlyDomain(siteSettings), [siteSettings]);
  const defaultLayoutId = useMemo(
    () => getEffectiveDefaultLayoutId(layouts, siteSettings),
    [layouts, siteSettings]
  );

  const [createdFolders, setCreatedFolders] = useState<string[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    () => new Set(["folder:/"])
  );
  const [isUnscopedOpen, setUnscopedOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);

  // Per-folder "+" quick-add menu
  const [quickMenuFolder, setQuickMenuFolder] = useState<string | null>(null);

  // Inline "+ Add Page" form state
  const [isNewPageOpen, setNewPageOpen] = useState(false);
  const [newPageFolder, setNewPageFolder] = useState<string>(ROOT_FOLDER_VALUE);
  const [newPageKind, setNewPageKind] = useState<PageKind>("static");
  const [newPageTitle, setNewPageTitle] = useState("");
  const [newPageSlug, setNewPageSlug] = useState("");
  const [newPageSlugTouched, setNewPageSlugTouched] = useState(false);
  const [newPageCollectionId, setNewPageCollectionId] = useState<string>(
    collectionList[0]?.id ?? ""
  );
  const [newPageLayout, setNewPageLayout] =
    useState<string>(DEFAULT_LAYOUT_VALUE);
  const [newPageError, setNewPageError] = useState<string | null>(null);

  // Inline "+ New Folder" form state
  const [isNewFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderParent, setNewFolderParent] =
    useState<string>(ROOT_FOLDER_VALUE);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState<string | null>(null);

  // Expanded Page Settings drawer
  const [openDrawerPageId, setOpenDrawerPageId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editFolder, setEditFolder] = useState<string>(ROOT_FOLDER_VALUE);
  const [createRedirectOnChange, setCreateRedirectOnChange] = useState(true);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  // Expanded Layout Settings drawer
  const [openDrawerLayoutId, setOpenDrawerLayoutId] = useState<string | null>(
    null
  );
  const [editLayoutName, setEditLayoutName] = useState("");
  const [editLayoutDesc, setEditLayoutDesc] = useState("");
  const [layoutDrawerError, setLayoutDrawerError] = useState<string | null>(
    null
  );

  const { root: appRoot, unscopedLayouts } = useMemo(
    () =>
      buildAppRouterTree({
        pages,
        layouts,
        defaultLayoutId,
        extraFolders: createdFolders,
      }),
    [pages, layouts, defaultLayoutId, createdFolders]
  );

  const folderOptions = useMemo(() => collectFolderOptions(appRoot), [appRoot]);

  // Auto-expand top-level route folders once populated so the Next.js structure is immediately legible
  const hasAutoExpandedRef = React.useRef(false);
  useEffect(() => {
    if (hasAutoExpandedRef.current) {
      return;
    }
    if (appRoot.subfolders.length > 0) {
      hasAutoExpandedRef.current = true;
      setExpandedFolders((prev) => {
        const next = new Set(prev);
        next.add("folder:/");
        for (const sub of appRoot.subfolders) {
          next.add(sub.key);
        }
        return next;
      });
    }
  }, [appRoot]);

  // Auto-expand ancestor folders of the active page or layout
  useEffect(() => {
    if (!activePageId && !activeLayoutId) {
      return;
    }
    if (
      activeLayoutId &&
      unscopedLayouts.some((l) => l.id === activeLayoutId)
    ) {
      setUnscopedOpen(true);
      return;
    }
    const ancestors = findAncestorFolderKeysForTarget(
      appRoot,
      activePageId,
      activeLayoutId
    );
    if (ancestors && ancestors.length > 0) {
      setExpandedFolders((prev) => {
        const next = new Set(prev);
        let changed = false;
        for (const key of ancestors) {
          if (!next.has(key)) {
            next.add(key);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [activePageId, activeLayoutId, appRoot, unscopedLayouts]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const { filteredRoot, searchExpandedFolders } = useMemo(() => {
    if (!normalizedQuery) {
      return {
        filteredRoot: appRoot,
        searchExpandedFolders: new Set<string>(),
      };
    }
    const res = filterAppTree(appRoot, normalizedQuery, collections);
    return {
      filteredRoot: res.filtered,
      searchExpandedFolders: res.matchedFolderKeys,
    };
  }, [appRoot, normalizedQuery, collections]);

  const filteredUnscopedLayouts = useMemo(() => {
    if (!normalizedQuery) {
      return unscopedLayouts;
    }
    return unscopedLayouts.filter(
      (l) =>
        l.name.toLowerCase().includes(normalizedQuery) ||
        (l.description ?? "").toLowerCase().includes(normalizedQuery) ||
        "layout".includes(normalizedQuery)
    );
  }, [unscopedLayouts, normalizedQuery]);

  const toggleFolder = (key: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const expandFolderPrefix = (prefix: string) => {
    const norm = normalizeRoutePath(prefix);
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      next.add("folder:/");
      if (norm !== "/") {
        const segs = norm.split("/").filter(Boolean);
        let built = "";
        for (const seg of segs) {
          built += `/${seg}`;
          next.add(`folder:${built}`);
        }
      }
      return next;
    });
  };

  const openAddPageInFolder = (folderPrefix: string) => {
    setQuickMenuFolder(null);
    setNewFolderOpen(false);
    setNewPageOpen(true);
    setNewPageFolder(folderPrefix);
    setNewPageKind("static");
    setNewPageTitle("");
    setNewPageSlug("");
    setNewPageSlugTouched(false);
    setNewPageCollectionId(collectionList[0]?.id ?? "");
    setNewPageLayout(DEFAULT_LAYOUT_VALUE);
    setNewPageError(null);
    expandFolderPrefix(folderPrefix);
  };

  const openNewFolderIn = (parentPrefix: string) => {
    setQuickMenuFolder(null);
    setNewPageOpen(false);
    setNewFolderOpen(true);
    setNewFolderParent(parentPrefix);
    setNewFolderName("");
    setNewFolderError(null);
    expandFolderPrefix(parentPrefix);
  };

  const handleQuickAddLayout = async (folderPrefix: string) => {
    setQuickMenuFolder(null);
    setPanelError(null);
    if (!backend.layouts) {
      setPanelError("Layout storage is not configured.");
      return;
    }

    const norm = normalizeRoutePath(folderPrefix);
    const name =
      norm === "/"
        ? "Root Layout"
        : `${norm.slice(1).replace(/\//g, " / ")} Layout`;

    setIsBusy(true);
    try {
      const rootComponentId = defaultLayoutRootComponent;
      const docId = onCreateLayoutDocument
        ? await onCreateLayoutDocument({
            name,
            rootComponentId,
            scopePath: norm,
          })
        : (
            await backend.documents.create({
              entry: {
                _id: createId("layout_root"),
                _component: rootComponentId,
                sections: [
                  {
                    _id: createId("slot"),
                    _component: "@easyblocks/page-slot",
                    tag: "main",
                  },
                ],
              },
            })
          ).id;

      const created = await backend.layouts.create({
        name,
        description: `Wraps ${norm === "/" ? "all pages" : `${norm}/*`}`,
        documentId: docId,
        rootComponentId,
        scopePath: norm,
        isDefault: norm === "/" && layouts.length === 0,
        slots: ["main"],
      });

      expandFolderPrefix(norm);
      await onPagesChanged();
      onSelectLayout(created);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not create layout."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleQuickAddSystemPage = async (
    folderPrefix: string,
    systemPageType: SystemPageType
  ) => {
    setQuickMenuFolder(null);
    setPanelError(null);
    if (!backend.pages) {
      setPanelError("Page storage is not configured.");
      return;
    }

    const norm = normalizeRoutePath(folderPrefix);
    const fileName = getSystemFileName(systemPageType);
    const path = norm === "/" ? `/${fileName}` : `${norm}/${fileName}`;
    const title =
      systemPageType === "404"
        ? norm === "/"
          ? "Page Not Found"
          : `404 · ${norm}`
        : norm === "/"
        ? "Error Page"
        : `Error · ${norm}`;

    setIsBusy(true);
    try {
      const rootComponentId = defaultPageRootComponent;
      const docId = onCreatePageDocument
        ? await onCreatePageDocument({
            title,
            kind: "system",
            rootComponentId,
            systemPageType,
          })
        : (
            await backend.documents.create({
              entry: {
                _id: createId("root"),
                _component: rootComponentId,
                data: [],
              },
            })
          ).id;

      const created = await backend.pages.create({
        title,
        slug: fileName,
        path,
        kind: "system",
        systemPageType,
        documentId: docId,
        rootComponentId,
        status: "published",
        seo: {
          title,
          robots: { index: false, follow: true },
        },
      });

      expandFolderPrefix(norm);
      await onPagesChanged();
      onSelectPage(created);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : `Could not create ${fileName}.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreatePageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewPageError(null);

    const trimmedTitle = newPageTitle.trim();
    if (!trimmedTitle) {
      setNewPageError("Please enter a page name.");
      return;
    }

    const combinedRaw =
      newPageSlug.trim() === "" && newPageFolder !== "/"
        ? newPageFolder
        : combineFolderAndSlug(newPageFolder, newPageSlug);
    const slugCheck = getSlugValidationInput(combinedRaw, newPageKind);
    if (!slugCheck.valid) {
      setNewPageError(slugCheck.error ?? "Please enter a valid web address.");
      return;
    }

    if (
      newPageKind === "dynamic" &&
      (!newPageCollectionId || !collections?.[newPageCollectionId])
    ) {
      setNewPageError("Please choose which items this template displays.");
      return;
    }

    if (
      pages.some(
        (p) =>
          p.kind !== "system" &&
          normalizeRoutePath(p.path) === slugCheck.normalized
      )
    ) {
      setNewPageError(
        `A page file already exists at "${formatAppPath(
          slugCheck.normalized,
          "page"
        )}".`
      );
      return;
    }

    if (!backend.pages) {
      setNewPageError("Page storage is not configured.");
      return;
    }

    setIsBusy(true);
    try {
      const rootComponentId = defaultPageRootComponent;
      const docId = onCreatePageDocument
        ? await onCreatePageDocument({
            title: trimmedTitle,
            kind: newPageKind,
            rootComponentId,
          })
        : (
            await backend.documents.create({
              entry: {
                _id: createId("root"),
                _component: rootComponentId,
                data: [],
              },
            })
          ).id;

      const selectedCol =
        newPageKind === "dynamic"
          ? collections?.[newPageCollectionId]
          : undefined;

      const created = await backend.pages.create({
        title: trimmedTitle,
        slug: slugCheck.slug,
        path: slugCheck.normalized,
        kind: newPageKind,
        documentId: docId,
        rootComponentId,
        layoutId: parseLayoutSelectValue(newPageLayout),
        status: "draft",
        seo: { title: trimmedTitle },
        ...(selectedCol
          ? {
              dynamicConfig: {
                collectionId: selectedCol.id,
                paramName: selectedCol.paramName,
                rootParamProp: selectedCol.rootParamProp,
              },
            }
          : {}),
      });

      expandFolderPrefix(slugCheck.normalized);
      setNewPageOpen(false);
      setNewPageTitle("");
      setNewPageSlug("");
      setNewPageSlugTouched(false);
      await onPagesChanged();
      onSelectPage(created);
    } catch (err) {
      setNewPageError(
        err instanceof Error ? err.message : "Could not create page."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewFolderError(null);

    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setNewFolderError("Please enter a folder name.");
      return;
    }

    const seg =
      trimmed.startsWith("[") && trimmed.endsWith("]")
        ? trimmed
        : slugifyTitle(trimmed);
    const fullCandidate = combineFolderAndSlug(newFolderParent, seg);
    const check = validateSlug(fullCandidate);
    if (!seg || !check.valid) {
      setNewFolderError(
        "Use lowercase letters, numbers, hyphens, or [slug] for dynamic routes."
      );
      return;
    }

    const folderPath = normalizeRoutePath(check.normalized);
    setCreatedFolders((prev) =>
      prev.includes(folderPath) ? prev : [...prev, folderPath]
    );
    expandFolderPrefix(folderPath);

    const existing = pages.find(
      (p) => p.kind !== "system" && normalizeRoutePath(p.path) === folderPath
    );
    if (!existing && backend.pages) {
      setIsBusy(true);
      try {
        const isDyn = isDynamicSegment(seg);
        const rootComponentId = defaultPageRootComponent;
        const docId = onCreatePageDocument
          ? await onCreatePageDocument({
              title: trimmed,
              kind: isDyn ? "dynamic" : "static",
              rootComponentId,
            })
          : (
              await backend.documents.create({
                entry: {
                  _id: createId("root"),
                  _component: rootComponentId,
                  data: [],
                },
              })
            ).id;

        const created = await backend.pages.create({
          title: trimmed,
          slug: seg,
          path: folderPath,
          kind: isDyn ? "dynamic" : "static",
          documentId: docId,
          rootComponentId,
          status: "draft",
          seo: { title: trimmed },
        });
        setNewFolderOpen(false);
        setNewFolderName("");
        await onPagesChanged();
        onSelectPage(created);
      } catch (err) {
        setNewFolderError(
          err instanceof Error ? err.message : "Could not create folder."
        );
      } finally {
        setIsBusy(false);
      }
      return;
    }

    setNewFolderOpen(false);
    setNewFolderName("");
  };

  const openPageDrawer = (page: PageRecord) => {
    setOpenDrawerLayoutId(null);
    if (openDrawerPageId === page.id) {
      setOpenDrawerPageId(null);
      setDrawerError(null);
      return;
    }
    const norm = normalizeRoutePath(page.path);
    const parentPrefix = getFolderPrefixForPath(norm);
    const relSlug = getRelativeSegment(norm, parentPrefix);
    setOpenDrawerPageId(page.id);
    setEditTitle(page.title);
    setEditSlug(norm === "/" ? "/" : relSlug);
    setEditFolder(parentPrefix);
    setCreateRedirectOnChange(true);
    setDrawerError(null);
  };

  const openLayoutDrawer = (layout: LayoutRecord) => {
    setOpenDrawerPageId(null);
    if (openDrawerLayoutId === layout.id) {
      setOpenDrawerLayoutId(null);
      setLayoutDrawerError(null);
      return;
    }
    setOpenDrawerLayoutId(layout.id);
    setEditLayoutName(layout.name);
    setEditLayoutDesc(layout.description ?? "");
    setLayoutDrawerError(null);
  };

  const handleSaveDrawer = async (page: PageRecord) => {
    setDrawerError(null);
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setDrawerError("Page name cannot be empty.");
      return;
    }
    if (!backend.pages) {
      setDrawerError("Page storage is not configured.");
      return;
    }

    let nextPath = normalizeRoutePath(page.path);
    let nextSlug = page.slug;
    const oldPath = normalizeRoutePath(page.path);

    if (page.kind !== "system") {
      const combined =
        editSlug.trim() === "/"
          ? "/"
          : combineFolderAndSlug(editFolder, editSlug);
      const slugCheck = getSlugValidationInput(combined, page.kind);
      if (!slugCheck.valid) {
        setDrawerError(slugCheck.error ?? "Invalid web address.");
        return;
      }
      if (
        slugCheck.normalized !== oldPath &&
        pages.some(
          (p) =>
            p.id !== page.id &&
            p.kind !== "system" &&
            normalizeRoutePath(p.path) === slugCheck.normalized
        )
      ) {
        setDrawerError(
          `Another page already exists at "${slugCheck.normalized}".`
        );
        return;
      }
      nextPath = slugCheck.normalized;
      nextSlug = slugCheck.slug;
    }

    setIsBusy(true);
    try {
      await backend.pages.update({
        ...page,
        title: trimmedTitle,
        slug: nextSlug,
        path: nextPath,
      });

      if (
        page.kind === "static" &&
        page.status === "published" &&
        nextPath !== oldPath &&
        createRedirectOnChange &&
        backend.redirects
      ) {
        await backend.redirects.create({
          fromPath: oldPath,
          toPath: nextPath,
          statusCode: 301,
          enabled: true,
        });
      }

      if (nextPath !== oldPath) {
        expandFolderPrefix(nextPath);
      }

      setOpenDrawerPageId(null);
      await onPagesChanged();
    } catch (err) {
      setDrawerError(
        err instanceof Error ? err.message : "Could not save changes."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveLayoutDrawer = async (layout: LayoutRecord) => {
    setLayoutDrawerError(null);
    const trimmedName = editLayoutName.trim();
    if (!trimmedName) {
      setLayoutDrawerError("Layout name cannot be empty.");
      return;
    }
    if (!backend.layouts) {
      setLayoutDrawerError("Layout storage is not configured.");
      return;
    }
    setIsBusy(true);
    try {
      await backend.layouts.update({
        ...layout,
        name: trimmedName,
        description: editLayoutDesc.trim() || undefined,
      });
      setOpenDrawerLayoutId(null);
      await onPagesChanged();
    } catch (err) {
      setLayoutDrawerError(
        err instanceof Error ? err.message : "Could not save layout."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteLayout = async (layout: LayoutRecord) => {
    if (!backend.layouts) {
      return;
    }
    setIsBusy(true);
    setPanelError(null);
    try {
      await backend.layouts.delete({ id: layout.id });
      setOpenDrawerLayoutId(null);
      await onPagesChanged();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not delete layout."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleLayoutAssignmentChange = async (
    page: PageRecord,
    value: string
  ) => {
    if (!backend.pages) {
      return;
    }
    setIsBusy(true);
    setPanelError(null);
    try {
      await backend.pages.update({
        ...page,
        layoutId: parseLayoutSelectValue(value),
      });
      await onPagesChanged();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not update layout."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleStatus = async (page: PageRecord) => {
    if (!backend.pages) {
      return;
    }
    const nextStatus: PageStatus =
      page.status === "published" ? "draft" : "published";
    setIsBusy(true);
    setPanelError(null);
    try {
      await backend.pages.update({
        ...page,
        status: nextStatus,
        publishedAt:
          nextStatus === "published"
            ? page.publishedAt ?? new Date().toISOString()
            : page.publishedAt,
      });
      await onPagesChanged();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not update status."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDuplicatePage = async (page: PageRecord) => {
    if (!backend.pages) {
      return;
    }
    setIsBusy(true);
    setPanelError(null);
    try {
      const existingPaths = new Set(
        pages.map((p) => normalizeRoutePath(p.path))
      );
      const copyTarget = makeUniqueCopyPath(page.path, existingPaths);
      const sourceDoc = await backend.documents.get({ id: page.documentId });
      const copiedDoc = await backend.documents.create({
        entry: {
          ...sourceDoc.entry,
          _id: createId("root"),
        },
      });
      const created = await backend.pages.create({
        title: `${page.title} Copy`,
        slug: copyTarget.slug,
        path: copyTarget.path,
        kind: page.kind === "system" ? "static" : page.kind,
        documentId: copiedDoc.id,
        rootComponentId: page.rootComponentId,
        layoutId: page.layoutId,
        status: "draft",
        parentPageId: page.parentPageId,
        seo: { ...page.seo, title: `${page.title} Copy` },
        ...(page.dynamicConfig ? { dynamicConfig: page.dynamicConfig } : {}),
      });
      await onPagesChanged();
      onSelectPage(created);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not duplicate page."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeletePage = async (page: PageRecord) => {
    if (!backend.pages) {
      return;
    }
    setIsBusy(true);
    setPanelError(null);
    try {
      await backend.pages.delete({ id: page.id });
      setOpenDrawerPageId(null);
      await onPagesChanged();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not delete page."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSetDefaultLayout = async (layout: LayoutRecord) => {
    if (!backend.layouts) {
      return;
    }
    setIsBusy(true);
    setPanelError(null);
    try {
      for (const existing of layouts) {
        const shouldBeDefault = existing.id === layout.id;
        if (Boolean(existing.isDefault) !== shouldBeDefault) {
          await backend.layouts.update({
            ...existing,
            isDefault: shouldBeDefault,
          });
        }
      }
      if (backend.siteSettings && siteSettings) {
        await backend.siteSettings.save({
          ...siteSettings,
          defaultLayoutId: layout.id,
        });
      }
      await onPagesChanged();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Could not set default layout."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const renderLayoutRow = (
    layout: LayoutRecord,
    scopePrefix: string | null
  ) => {
    const isActive = activeLayoutId === layout.id;
    const isDefault = layout.id === defaultLayoutId;
    const isDrawerOpen = openDrawerLayoutId === layout.id;
    const scopeLabel =
      scopePrefix === null
        ? "Reusable"
        : scopePrefix === "/"
        ? "Wraps all pages"
        : `Wraps ${scopePrefix}/*`;

    return (
      <div key={layout.id} data-testid={`layout-row-${layout.id}`}>
        <TreeRow $active={isActive} $tone="layout">
          <FileBtn
            type="button"
            onClick={() => onSelectLayout(layout)}
            aria-current={isActive ? "page" : undefined}
          >
            <FileIcon $kind="layout" $active={isActive}>
              <IconLayout />
            </FileIcon>
            <FileTextWrap>
              <FileTopLine>
                <FileNameBadge $kind="layout">layout</FileNameBadge>
                <FileLabel $active={isActive}>{layout.name}</FileLabel>
                {isDefault ? <SmallChip $tone="green">Root</SmallChip> : null}
              </FileTopLine>
              <FileSubLine>
                <span>Header &amp; Footer · {scopeLabel}</span>
              </FileSubLine>
            </FileTextWrap>
          </FileBtn>

          <RowActions $alwaysVisible={isActive || isDrawerOpen}>
            <SmallActionBtn
              type="button"
              $active={isDrawerOpen}
              aria-label={`Layout settings for ${layout.name}`}
              aria-expanded={isDrawerOpen}
              onClick={(e) => {
                e.stopPropagation();
                openLayoutDrawer(layout);
              }}
            >
              <IconMore />
            </SmallActionBtn>
          </RowActions>
        </TreeRow>

        {isDrawerOpen ? (
          <DrawerCard data-testid={`layout-drawer-${layout.id}`}>
            <InheritBanner>
              {scopePrefix === "/"
                ? "Root layout (app/layout): wraps every page unless a subfolder has its own layout."
                : scopePrefix
                ? `Nested layout (${formatAppPath(
                    scopePrefix,
                    "layout"
                  )}): wraps pages inside ${scopePrefix}/*`
                : "Extra reusable layout: assign it manually from any page's settings."}
            </InheritBanner>
            <FieldGroup>
              <FieldLabel htmlFor={`layout-name-${layout.id}`}>Name</FieldLabel>
              <TextInput
                id={`layout-name-${layout.id}`}
                value={editLayoutName}
                onChange={(e) => setEditLayoutName(e.target.value)}
              />
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor={`layout-desc-${layout.id}`}>
                Notes
              </FieldLabel>
              <TextInput
                id={`layout-desc-${layout.id}`}
                value={editLayoutDesc}
                onChange={(e) => setEditLayoutDesc(e.target.value)}
              />
            </FieldGroup>
            {layoutDrawerError ? (
              <ErrorText role="alert">{layoutDrawerError}</ErrorText>
            ) : null}
            <DrawerButtonsRow>
              <PrimaryBtn
                type="button"
                disabled={isBusy}
                onClick={() => void handleSaveLayoutDrawer(layout)}
              >
                Save
              </PrimaryBtn>
              {!isDefault && scopePrefix === "/" ? (
                <SecondaryBtn
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSetDefaultLayout(layout)}
                >
                  Make Default
                </SecondaryBtn>
              ) : null}
              <DangerBtn
                type="button"
                disabled={isBusy || isDefault}
                title={
                  isDefault
                    ? "The root default layout can't be deleted"
                    : `Delete ${layout.name}`
                }
                onClick={() => void handleDeleteLayout(layout)}
              >
                Delete
              </DangerBtn>
            </DrawerButtonsRow>
          </DrawerCard>
        ) : null}
      </div>
    );
  };

  const renderPageRow = (page: PageRecord) => {
    const isActive = activePageId === page.id && !activeLayoutId;
    const isHome = isHomePage(page, siteSettings);
    const isSystem = page.kind === "system";
    const isDynamic = page.kind === "dynamic";
    const isDrawerOpen = openDrawerPageId === page.id;

    const fileKind: "page" | "not-found" | "error" | "maintenance" = isSystem
      ? page.systemPageType === "404"
        ? "not-found"
        : page.systemPageType === "maintenance"
        ? "maintenance"
        : "error"
      : "page";
    const fileName = isSystem ? getSystemFileName(page.systemPageType) : "page";
    const displayLabel = isSystem
      ? getFriendlySystemLabel(page.systemPageType, page.title)
      : page.title;

    const colLabel =
      isDynamic && page.dynamicConfig?.collectionId
        ? collections?.[page.dynamicConfig.collectionId]?.label ??
          page.dynamicConfig.collectionId
        : null;

    const seoScore = seoScoreByPageId?.[page.id];
    const isRootSystem =
      isSystem &&
      getSystemPageFolderPath(page) === "/" &&
      page.systemPageType === "404";
    const deleteDisabled = isHome || isRootSystem;
    const deleteTooltip = isHome
      ? "Your Home page can't be deleted"
      : isRootSystem
      ? "The root not-found (404) page can't be deleted"
      : `Delete ${displayLabel}`;

    const inheritedLayout = resolveLayoutForPath({
      page: { ...page, layoutId: undefined },
      layouts,
      siteSettings,
    });
    const inheritedScope = inheritedLayout
      ? getLayoutScopePath(inheritedLayout, defaultLayoutId)
      : null;
    const activeEffectiveLayout = resolveLayoutForPath({
      page,
      layouts,
      siteSettings,
    });

    const pendingCombinedPath =
      page.kind !== "system"
        ? combineFolderAndSlug(
            editSlug.trim() === "/" ? "/" : editFolder,
            editSlug
          )
        : page.path;
    const pendingCheck =
      page.kind !== "system" && isDrawerOpen
        ? getSlugValidationInput(pendingCombinedPath, page.kind)
        : null;
    const showRedirectNotice =
      isDrawerOpen &&
      page.kind === "static" &&
      page.status === "published" &&
      pendingCheck?.valid &&
      pendingCheck.normalized !== normalizeRoutePath(page.path);

    return (
      <div key={page.id} data-testid={`page-row-${page.id}`}>
        <TreeRow $active={isActive}>
          <FileBtn
            type="button"
            onClick={() => onSelectPage(page)}
            aria-current={isActive ? "page" : undefined}
          >
            <FileIcon
              $active={isActive}
              $kind={
                isSystem
                  ? page.systemPageType === "404"
                    ? "not-found"
                    : "error"
                  : isHome
                  ? "home"
                  : isDynamic
                  ? "dynamic"
                  : "page"
              }
            >
              {isSystem ? (
                page.systemPageType === "404" ? (
                  <IconNotFound />
                ) : (
                  <IconError />
                )
              ) : isHome ? (
                <IconHome />
              ) : isDynamic ? (
                <IconTemplate />
              ) : (
                <IconPage />
              )}
            </FileIcon>
            <FileTextWrap>
              <FileTopLine>
                <FileNameBadge $kind={fileKind}>{fileName}</FileNameBadge>
                <FileLabel $active={isActive}>{displayLabel}</FileLabel>
                {colLabel ? (
                  <SmallChip $tone="violet">{colLabel}</SmallChip>
                ) : null}
              </FileTopLine>
              {!isSystem ? (
                <FileSubLine>
                  <StatusInline $status={page.status}>
                    {page.status === "published"
                      ? "Live"
                      : page.status === "draft"
                      ? "Draft"
                      : "Archived"}
                  </StatusInline>
                  {activeEffectiveLayout ? (
                    <span>
                      ·{" "}
                      {activeEffectiveLayout.name
                        .replace(/\s*Layout$/i, "")
                        .trim() || "Layout"}
                    </span>
                  ) : null}
                </FileSubLine>
              ) : null}
            </FileTextWrap>
          </FileBtn>

          <RowActions $alwaysVisible={isActive || isDrawerOpen}>
            {onOpenPageSeo && !isSystem ? (
              <SmallActionBtn
                type="button"
                aria-label={`SEO settings for ${displayLabel}`}
                title={
                  typeof seoScore === "number"
                    ? `Google readiness: ${seoScore}/100`
                    : `SEO settings for ${displayLabel}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPageSeo(page);
                }}
              >
                {typeof seoScore === "number" ? (
                  <SeoDot
                    data-testid={`seo-score-dot-${page.id}`}
                    title={`Google readiness: ${seoScore}/100`}
                    $tone={getSeoScoreTone(seoScore)}
                  />
                ) : null}
                <IconSeo />
              </SmallActionBtn>
            ) : null}
            <SmallActionBtn
              type="button"
              $active={isDrawerOpen}
              aria-label={`Page settings for ${displayLabel}`}
              aria-expanded={isDrawerOpen}
              title={`Settings for ${displayLabel}`}
              onClick={(e) => {
                e.stopPropagation();
                openPageDrawer(page);
              }}
            >
              <IconMore />
            </SmallActionBtn>
          </RowActions>
        </TreeRow>

        {isDrawerOpen ? (
          <DrawerCard data-testid={`page-drawer-${page.id}`}>
            <InheritBanner>
              {page.layoutId === null
                ? "Standalone page (no layout wrapper)."
                : typeof page.layoutId === "string"
                ? `Using assigned layout: ${
                    activeEffectiveLayout?.name ?? page.layoutId
                  }`
                : inheritedLayout
                ? `Inherits ${formatAppPath(
                    inheritedScope ?? "/",
                    "layout"
                  )} (${inheritedLayout.name})`
                : "No layout wraps this folder yet."}
            </InheritBanner>

            <FieldGroup>
              <FieldLabel htmlFor={`edit-title-${page.id}`}>
                Page Name
              </FieldLabel>
              <TextInput
                id={`edit-title-${page.id}`}
                aria-label={`Page name for ${displayLabel}`}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </FieldGroup>

            {!isSystem ? (
              <>
                <FieldGroup>
                  <FieldLabel htmlFor={`edit-folder-${page.id}`}>
                    Route Folder
                  </FieldLabel>
                  <SelectInput
                    id={`edit-folder-${page.id}`}
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                  >
                    {folderOptions.map((opt) => (
                      <option key={opt.prefix} value={opt.prefix}>
                        {opt.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor={`edit-slug-${page.id}`}>
                    Web Address (URL)
                  </FieldLabel>
                  <TextInput
                    id={`edit-slug-${page.id}`}
                    aria-label={`Web address for ${displayLabel}`}
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value)}
                  />
                </FieldGroup>
              </>
            ) : null}

            {showRedirectNotice && pendingCheck ? (
              <CheckboxRow>
                <input
                  type="checkbox"
                  checked={createRedirectOnChange}
                  onChange={(e) => setCreateRedirectOnChange(e.target.checked)}
                />
                <span>
                  Forward visitors from {normalizeRoutePath(page.path)} to{" "}
                  {pendingCheck.normalized} automatically
                </span>
              </CheckboxRow>
            ) : null}

            <FieldGroup>
              <FieldLabel htmlFor={`edit-layout-${page.id}`}>
                Layout (Header &amp; Footer)
              </FieldLabel>
              <SelectInput
                id={`edit-layout-${page.id}`}
                value={getLayoutSelectValue(page.layoutId)}
                disabled={isBusy}
                onChange={(e) =>
                  void handleLayoutAssignmentChange(page, e.target.value)
                }
              >
                <option value={DEFAULT_LAYOUT_VALUE}>
                  {inheritedLayout
                    ? `Inherit from folder (${inheritedLayout.name})`
                    : "Inherit from folder"}
                </option>
                {layouts.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.name}
                  </option>
                ))}
                <option value={NO_LAYOUT_VALUE}>None (Blank Canvas)</option>
              </SelectInput>
            </FieldGroup>

            {drawerError ? (
              <ErrorText role="alert">{drawerError}</ErrorText>
            ) : null}

            <DrawerButtonsRow>
              <PrimaryBtn
                type="button"
                disabled={isBusy}
                onClick={() => void handleSaveDrawer(page)}
              >
                Save
              </PrimaryBtn>
              {!isSystem ? (
                <SecondaryBtn
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggleStatus(page)}
                >
                  {page.status === "published" ? "Unpublish" : "Publish"}
                </SecondaryBtn>
              ) : null}
              <SecondaryBtn
                type="button"
                disabled={isBusy}
                onClick={() => void handleDuplicatePage(page)}
              >
                Duplicate
              </SecondaryBtn>
              <DangerBtn
                type="button"
                disabled={isBusy || deleteDisabled}
                title={deleteTooltip}
                onClick={() => void handleDeletePage(page)}
              >
                Delete
              </DangerBtn>
            </DrawerButtonsRow>
          </DrawerCard>
        ) : null}
      </div>
    );
  };

  const renderFolder = (
    node: AppFolderNode,
    isRoot = false
  ): React.ReactNode => {
    const isOpen =
      expandedFolders.has(node.key) || searchExpandedFolders.has(node.key);
    const hasPage = Boolean(node.page);
    const hasLayout = Boolean(node.layout);
    const has404 = node.systemPages.some((p) => p.systemPageType === "404");
    const hasError = node.systemPages.some(
      (p) => p.systemPageType === "500" || p.systemPageType === "error"
    );
    const menuOpen = quickMenuFolder === node.prefix;

    return (
      <div
        key={node.key}
        data-testid={`folder-node-${node.prefix}`}
        role="region"
        aria-label={isRoot ? "app" : node.prefix}
      >
        <TreeRow>
          <FolderBtn
            type="button"
            aria-expanded={isOpen}
            onClick={() => toggleFolder(node.key)}
          >
            <IconChevron $open={isOpen} />
            <IconFolder open={isOpen} dynamic={node.isDynamic} />
            <FolderNameText $dynamic={node.isDynamic}>
              {node.name}
            </FolderNameText>
            {isRoot ? <FolderRouteHint>/</FolderRouteHint> : null}
          </FolderBtn>

          <RowActions>
            <SmallActionBtn
              type="button"
              $active={menuOpen}
              aria-label={`Add file in ${isRoot ? "app" : node.prefix}`}
              title={`Add page, layout, error, or folder in ${formatAppPath(
                node.prefix
              )}`}
              onClick={(e) => {
                e.stopPropagation();
                setQuickMenuFolder(menuOpen ? null : node.prefix);
              }}
            >
              <IconPlus />
            </SmallActionBtn>
          </RowActions>
        </TreeRow>

        {menuOpen ? (
          <QuickMenu data-testid={`quick-menu-${node.prefix}`}>
            <QuickMenuTitle>
              <span>Add to {formatAppPath(node.prefix)}/</span>
              <SmallActionBtn
                type="button"
                aria-label="Close quick menu"
                onClick={() => setQuickMenuFolder(null)}
              >
                <IconClose />
              </SmallActionBtn>
            </QuickMenuTitle>
            <QuickMenuItem
              type="button"
              disabled={hasPage}
              onClick={() => openAddPageInFolder(node.prefix)}
            >
              <QuickMenuLeft>
                <FileNameBadge $kind="page">page</FileNameBadge>
                <QuickMenuDesc>
                  {hasPage
                    ? "This folder already has a page"
                    : "Page content for this URL"}
                </QuickMenuDesc>
              </QuickMenuLeft>
              {hasPage ? <SmallChip>Exists</SmallChip> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={hasLayout || isBusy}
              onClick={() => void handleQuickAddLayout(node.prefix)}
            >
              <QuickMenuLeft>
                <FileNameBadge $kind="layout">layout</FileNameBadge>
                <QuickMenuDesc>
                  {hasLayout
                    ? "This folder already has a layout"
                    : "Header & Footer wrapping this folder"}
                </QuickMenuDesc>
              </QuickMenuLeft>
              {hasLayout ? <SmallChip>Exists</SmallChip> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={has404 || isBusy}
              onClick={() => void handleQuickAddSystemPage(node.prefix, "404")}
            >
              <QuickMenuLeft>
                <FileNameBadge $kind="not-found">not-found</FileNameBadge>
                <QuickMenuDesc>
                  {has404
                    ? "404 page already exists here"
                    : "Custom 404 for missing pages here"}
                </QuickMenuDesc>
              </QuickMenuLeft>
              {has404 ? <SmallChip>Exists</SmallChip> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={hasError || isBusy}
              onClick={() => void handleQuickAddSystemPage(node.prefix, "500")}
            >
              <QuickMenuLeft>
                <FileNameBadge $kind="error">error</FileNameBadge>
                <QuickMenuDesc>
                  {hasError
                    ? "Error page already exists here"
                    : "Custom error screen for this folder"}
                </QuickMenuDesc>
              </QuickMenuLeft>
              {hasError ? <SmallChip>Exists</SmallChip> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              onClick={() => openNewFolderIn(node.prefix)}
            >
              <QuickMenuLeft>
                <span style={{ fontWeight: 600, fontSize: 11.5 }}>
                  + New Folder
                </span>
                <QuickMenuDesc>Sub-route like services or [slug]</QuickMenuDesc>
              </QuickMenuLeft>
            </QuickMenuItem>
          </QuickMenu>
        ) : null}

        {isOpen ? (
          <TreeChildren $root={false}>
            {node.layout ? renderLayoutRow(node.layout, node.prefix) : null}
            {node.page ? renderPageRow(node.page) : null}
            {node.extraPages.map((p) => renderPageRow(p))}
            {node.systemPages.map((p) => renderPageRow(p))}
            {node.subfolders.map((sub) => renderFolder(sub, false))}
            {!node.layout &&
            !node.page &&
            node.extraPages.length === 0 &&
            node.systemPages.length === 0 &&
            node.subfolders.length === 0 ? (
              <EmptyNote>Empty folder — click + to add files</EmptyNote>
            ) : null}
          </TreeChildren>
        ) : null}
      </div>
    );
  };

  const newPageCombinedPreview = useMemo(() => {
    const raw =
      newPageSlug.trim() === "" && newPageFolder !== "/"
        ? newPageFolder
        : combineFolderAndSlug(
            newPageFolder,
            newPageSlug || (newPageKind === "dynamic" ? "[slug]" : "new-page")
          );
    const cleaned = raw.startsWith("/") ? raw : `/${raw}`;
    return `${domain}${cleaned}`;
  }, [domain, newPageFolder, newPageSlug, newPageKind]);

  const showSearch = pages.length > 5;

  return (
    <PanelRoot>
      <PanelHeader>
        <PanelTitle>App Router</PanelTitle>
        <HeaderActions>
          <IconBtn
            type="button"
            $active={isNewFolderOpen}
            aria-label="New Folder"
            title="Create new route folder"
            onClick={() => openNewFolderIn(ROOT_FOLDER_VALUE)}
          >
            <IconFolderPlus />
          </IconBtn>
          {onOpenSiteSeo ? (
            <IconBtn
              type="button"
              aria-label="Site Settings"
              title="Site Settings & Google Setup"
              onClick={onOpenSiteSeo}
            >
              <IconGear />
            </IconBtn>
          ) : null}
          <PrimaryBtn
            type="button"
            aria-label="Add Page"
            onClick={() => openAddPageInFolder(ROOT_FOLDER_VALUE)}
          >
            <IconPlus />
            <span>Add Page</span>
          </PrimaryBtn>
        </HeaderActions>
      </PanelHeader>

      <LegendBar>
        <LegendItem>
          <LegendCode $tone="layout">layout</LegendCode>
          <span>Header/Footer</span>
        </LegendItem>
        <LegendItem>
          <LegendCode $tone="page">page</LegendCode>
          <span>Content</span>
        </LegendItem>
        <LegendItem>
          <LegendCode $tone="not-found">not-found</LegendCode>
          <LegendCode $tone="error">error</LegendCode>
        </LegendItem>
      </LegendBar>

      {showSearch ? (
        <SearchWrap>
          <SearchBox>
            <IconSearch />
            <SearchInput
              type="search"
              aria-label="Search pages"
              placeholder="Search routes, layouts, or errors…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <ClearSearchBtn
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
              >
                <IconClose />
              </ClearSearchBtn>
            ) : null}
          </SearchBox>
        </SearchWrap>
      ) : null}

      <ScrollArea>
        {panelError ? <ErrorText role="alert">{panelError}</ErrorText> : null}

        {isNewFolderOpen ? (
          <InlineCard
            aria-label="New Folder Form"
            onSubmit={(e) => void handleCreateFolderSubmit(e)}
          >
            <CardHeader>
              <CardTitle>
                New Folder in {formatAppPath(newFolderParent)}
              </CardTitle>
              <IconBtn
                type="button"
                aria-label="Close new folder form"
                onClick={() => setNewFolderOpen(false)}
              >
                <IconClose />
              </IconBtn>
            </CardHeader>
            <FieldGroup>
              <FieldLabel htmlFor="new-folder-name">Folder Name</FieldLabel>
              <TextInput
                id="new-folder-name"
                placeholder="e.g. services or [slug]"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
              />
            </FieldGroup>
            <UrlPreview>
              {formatAppPath(
                combineFolderAndSlug(
                  newFolderParent,
                  newFolderName.trim().startsWith("[")
                    ? newFolderName.trim()
                    : slugifyTitle(newFolderName) || "services"
                ),
                "page"
              )}
            </UrlPreview>
            {newFolderError ? (
              <ErrorText role="alert">{newFolderError}</ErrorText>
            ) : null}
            <CardActions>
              <SecondaryBtn
                type="button"
                onClick={() => setNewFolderOpen(false)}
              >
                Cancel
              </SecondaryBtn>
              <PrimaryBtn type="submit" disabled={isBusy}>
                Create Folder
              </PrimaryBtn>
            </CardActions>
          </InlineCard>
        ) : null}

        {isNewPageOpen ? (
          <InlineCard
            aria-label="Add Page Form"
            onSubmit={(e) => void handleCreatePageSubmit(e)}
          >
            <CardHeader>
              <CardTitle>New page in {formatAppPath(newPageFolder)}</CardTitle>
              <IconBtn
                type="button"
                aria-label="Close add page form"
                onClick={() => setNewPageOpen(false)}
              >
                <IconClose />
              </IconBtn>
            </CardHeader>

            {hasCollections ? (
              <TypePills>
                <TypePill
                  type="button"
                  $active={newPageKind === "static"}
                  onClick={() => {
                    setNewPageKind("static");
                    if (!newPageSlugTouched) {
                      setNewPageSlug(slugifyTitle(newPageTitle));
                    }
                  }}
                >
                  Regular Page
                </TypePill>
                <TypePill
                  type="button"
                  $active={newPageKind === "dynamic"}
                  onClick={() => {
                    setNewPageKind("dynamic");
                    if (!newPageSlugTouched) {
                      setNewPageSlug("[slug]");
                    }
                  }}
                >
                  Item Template
                </TypePill>
              </TypePills>
            ) : null}

            <FieldGroup>
              <FieldLabel htmlFor="new-page-title">Page Name</FieldLabel>
              <TextInput
                id="new-page-title"
                placeholder={
                  newPageKind === "dynamic"
                    ? "e.g. Post Detail"
                    : "e.g. Contact Us"
                }
                value={newPageTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewPageTitle(val);
                  if (!newPageSlugTouched && newPageKind === "static") {
                    setNewPageSlug(slugifyTitle(val));
                  }
                }}
                autoFocus
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="new-page-folder">Folder</FieldLabel>
              <SelectInput
                id="new-page-folder"
                value={newPageFolder}
                onChange={(e) => setNewPageFolder(e.target.value)}
              >
                {folderOptions.map((opt) => (
                  <option key={opt.prefix} value={opt.prefix}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            {newPageKind === "dynamic" && hasCollections ? (
              <FieldGroup>
                <FieldLabel htmlFor="new-page-collection">Items</FieldLabel>
                <SelectInput
                  id="new-page-collection"
                  value={newPageCollectionId}
                  onChange={(e) => setNewPageCollectionId(e.target.value)}
                >
                  {collectionList.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.label}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
            ) : null}

            <FieldGroup>
              <FieldLabel htmlFor="new-page-slug">Web Address (URL)</FieldLabel>
              <TextInput
                id="new-page-slug"
                placeholder={
                  newPageKind === "dynamic" ? "[slug]" : "contact-us"
                }
                value={newPageSlug}
                onChange={(e) => {
                  setNewPageSlugTouched(true);
                  setNewPageSlug(e.target.value);
                }}
              />
            </FieldGroup>

            <UrlPreview data-testid="new-page-url-preview">
              {newPageCombinedPreview}
            </UrlPreview>

            <FieldGroup>
              <FieldLabel htmlFor="new-page-layout">
                Layout (Header &amp; Footer)
              </FieldLabel>
              <SelectInput
                id="new-page-layout"
                value={newPageLayout}
                onChange={(e) => setNewPageLayout(e.target.value)}
              >
                <option value={DEFAULT_LAYOUT_VALUE}>
                  Inherit from folder
                </option>
                {layouts.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.name}
                  </option>
                ))}
                <option value={NO_LAYOUT_VALUE}>None (Blank Canvas)</option>
              </SelectInput>
            </FieldGroup>

            {newPageError ? (
              <ErrorText role="alert">{newPageError}</ErrorText>
            ) : null}

            <CardActions>
              <SecondaryBtn type="button" onClick={() => setNewPageOpen(false)}>
                Cancel
              </SecondaryBtn>
              <PrimaryBtn type="submit" disabled={isBusy}>
                Create Page
              </PrimaryBtn>
            </CardActions>
          </InlineCard>
        ) : null}

        {filteredRoot ? (
          renderFolder(filteredRoot, true)
        ) : (
          <EmptyNote>No routes match your search.</EmptyNote>
        )}

        {filteredUnscopedLayouts.length > 0 ? (
          <div
            data-testid="folder-node-_layouts"
            role="region"
            aria-label="_layouts"
          >
            <TreeRow>
              <FolderBtn
                type="button"
                aria-expanded={isUnscopedOpen || Boolean(normalizedQuery)}
                onClick={() => setUnscopedOpen((v) => !v)}
              >
                <IconChevron
                  $open={isUnscopedOpen || Boolean(normalizedQuery)}
                />
                <IconFolder open={isUnscopedOpen || Boolean(normalizedQuery)} />
                <FolderNameText>_layouts</FolderNameText>
                <FolderRouteHint>reusable</FolderRouteHint>
              </FolderBtn>
            </TreeRow>
            {isUnscopedOpen || Boolean(normalizedQuery) ? (
              <TreeChildren>
                {filteredUnscopedLayouts.map((layout) =>
                  renderLayoutRow(layout, null)
                )}
              </TreeChildren>
            ) : null}
          </div>
        ) : null}
      </ScrollArea>
    </PanelRoot>
  );
}
