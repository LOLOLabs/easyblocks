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

function getSystemCode(type?: SystemPageType): string {
  switch (type) {
    case "404":
      return "404";
    case "500":
      return "500";
    case "maintenance":
      return "503";
    default:
      return "";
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
  if (score >= 80) return "green";
  if (score >= 50) return "amber";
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
      error: "Enter a URL slug.",
      normalized: "",
      slug: "",
    };
  }
  if (trimmed === "/") {
    if (kind === "dynamic") {
      return {
        valid: false,
        error: "Dynamic routes require a segment like /posts/[slug].",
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
          ? "Use lowercase letters, numbers, hyphens, and [param]."
          : "Use lowercase letters, numbers, and hyphens only.",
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
  key: string;
  name: string;
  prefix: string;
  isDynamic: boolean;
  layout: LayoutRecord | null;
  page: PageRecord | null;
  extraPages: PageRecord[];
  systemPages: PageRecord[];
  subfolders: AppFolderNode[];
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

  const sortNode = (node: AppFolderNode) => {
    node.systemPages.sort(
      (a, b) => systemOrder(a.systemPageType) - systemOrder(b.systemPageType)
    );
    node.subfolders.sort((a, b) => {
      if (a.isDynamic !== b.isDynamic) {
        return a.isDynamic ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
    for (const sub of node.subfolders) {
      sortNode(sub);
    }
  };

  sortNode(root);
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
/*                          Monochrome Outline Icons                          */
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
      strokeWidth="1.5"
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
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M10.5 10.5L13.5 13.5"
      stroke="currentColor"
      strokeWidth="1.4"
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
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const IconGear = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.35" />
    <path
      d="M8 1.9V3.2M8 12.8V14.1M14.1 8H12.8M3.2 8H1.9M12.3 3.7L11.4 4.6M4.6 11.4L3.7 12.3M12.3 12.3L11.4 11.4M4.6 4.6L3.7 3.7"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

const IconChevron = ({ $open }: { $open: boolean }) => (
  <svg
    width="10"
    height="10"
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
      d="M6 3.5L10.5 8L6 12.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconFolder = ({ open }: { open?: boolean }) =>
  open ? (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.75 4.25C1.75 3.42 2.42 2.75 3.25 2.75H6.15C6.55 2.75 6.93 2.91 7.21 3.19L8.25 4.25H12.75C13.58 4.25 14.25 4.92 14.25 5.75V6.75H3.15L1.75 12V4.25Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M2.9 6.75H14.5L13.1 12.45C12.97 12.96 12.51 13.25 11.98 13.25H2.85C2.16 13.25 1.65 12.6 1.82 11.93L2.9 6.75Z"
        stroke="currentColor"
        strokeWidth="1.25"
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
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );

const IconFolderPlus = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M1.75 4.25C1.75 3.42 2.42 2.75 3.25 2.75H6.15C6.55 2.75 6.93 2.91 7.21 3.19L8.25 4.25H12.75C13.58 4.25 14.25 4.92 14.25 5.75V11.75C14.25 12.58 13.58 13.25 12.75 13.25H3.25C2.42 13.25 1.75 12.58 1.75 11.75V4.25Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M8 7V10.5M6.25 8.75H9.75"
      stroke="currentColor"
      strokeWidth="1.3"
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
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const IconFile = () => (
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
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <path d="M9.25 2.25V5.5H12.5" stroke="currentColor" strokeWidth="1.2" />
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
      rx="1.75"
      stroke="currentColor"
      strokeWidth="1.25"
    />
    <path
      d="M2.25 6H13.75M6.25 6V13.75"
      stroke="currentColor"
      strokeWidth="1.2"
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
      rx="1.5"
      stroke="currentColor"
      strokeWidth="1.25"
    />
    <path d="M2 5.75H14M2 10.5H14" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

const IconAlert = () => (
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
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <path
      d="M8 6.4V9.3M8 11.4H8.01"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

const IconMore = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
    <circle cx="8" cy="8" r="1.1" fill="currentColor" />
    <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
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
    <circle cx="7.2" cy="7.2" r="4.2" stroke="currentColor" strokeWidth="1.3" />
    <path
      d="M10.4 10.4L13.5 13.5"
      stroke="currentColor"
      strokeWidth="1.3"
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
  overflow: hidden;
  background: #ffffff;
  color: #18181b;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  font-size: 12.5px;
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
  height: 38px;
  padding: 0 10px 0 12px;
  border-bottom: 1px solid #e4e4e7;
  flex-shrink: 0;
`;

const PanelTitle = styled.h2`
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: #18181b;
  white-space: nowrap;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
`;

const IconBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 5px;
  border: none;
  background: ${(p) => (p.$active ? "#f4f4f5" : "transparent")};
  color: ${(p) => (p.$active ? "#18181b" : "#71717a")};
  cursor: pointer;

  &:hover {
    background: #f4f4f5;
    color: #18181b;
  }
`;

const PrimaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid #18181b;
  background: #18181b;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;

  &:hover:not(:disabled) {
    background: #27272a;
    border-color: #27272a;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const SecondaryBtn = styled.button`
  height: 26px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid #e4e4e7;
  background: #ffffff;
  color: #3f3f46;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #f4f4f5;
    color: #18181b;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const DangerBtn = styled.button`
  height: 26px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid #e4e4e7;
  background: #ffffff;
  color: #b91c1c;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  margin-left: auto;

  &:hover:not(:disabled) {
    background: #fef2f2;
    border-color: #fecaca;
  }

  &:disabled {
    opacity: 0.4;
    color: #a1a1aa;
    cursor: not-allowed;
  }
`;

const SearchWrap = styled.div`
  padding: 8px 10px 6px;
  border-bottom: 1px solid #f4f4f5;
  flex-shrink: 0;
`;

const SearchBox = styled.div`
  position: relative;
  display: flex;
  align-items: center;

  svg:first-child {
    position: absolute;
    left: 8px;
    color: #a1a1aa;
    pointer-events: none;
  }
`;

const SearchInput = styled.input`
  width: 100%;
  height: 28px;
  padding: 0 24px 0 28px;
  border-radius: 6px;
  border: 1px solid #e4e4e7;
  background: #fafafa;
  color: #18181b;
  font-size: 12px;
  outline: none;

  &::placeholder {
    color: #a1a1aa;
  }

  &:focus {
    background: #ffffff;
    border-color: #a1a1aa;
  }
`;

const ClearSearchBtn = styled.button`
  position: absolute;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #a1a1aa;
  cursor: pointer;

  &:hover {
    background: #e4e4e7;
    color: #18181b;
  }
`;

const ScrollArea = styled.div`
  flex: 1 1 0%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 6px 6px 24px;
  scrollbar-width: thin;
  scrollbar-color: #d4d4d8 transparent;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #d4d4d8;
    border-radius: 999px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #a1a1aa;
  }
`;

const ScrollContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const TreeChildren = styled.div`
  margin-left: 11px;
  padding-left: 8px;
  border-left: 1px solid #e4e4e7;
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const RowActions = styled.div<{ $alwaysVisible?: boolean }>`
  display: flex;
  align-items: center;
  gap: 1px;
  flex-shrink: 0;
  opacity: ${(p) => (p.$alwaysVisible ? 1 : 0)};
  transition: opacity 100ms ease;
`;

const TreeRow = styled.div<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  flex-shrink: 0;
  padding: 0 4px 0 5px;
  border-radius: 5px;
  background: ${(p) => (p.$active ? "#f4f4f5" : "transparent")};
  cursor: pointer;
  transition: background 100ms ease;

  &:hover {
    background: #f4f4f5;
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
  gap: 6px;
  height: 100%;
  padding: 0 2px;
  border: none;
  background: transparent;
  color: #18181b;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
`;

const ChevronWrap = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  color: #a1a1aa;
  flex-shrink: 0;
`;

const FolderIconWrap = styled.span`
  display: inline-flex;
  align-items: center;
  color: #71717a;
  flex-shrink: 0;
`;

const FolderNameText = styled.span`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 500;
  color: #18181b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const FolderHint = styled.span`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  color: #a1a1aa;
  flex-shrink: 0;
`;

const FileBtn = styled.button`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  padding: 0 2px 0 18px;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
`;

const FileIconWrap = styled.span<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  color: ${(p) => (p.$active ? "#18181b" : "#71717a")};
  flex-shrink: 0;
`;

const FileNameText = styled.code<{ $active?: boolean }>`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: ${(p) => (p.$active ? 600 : 500)};
  color: #18181b;
  flex-shrink: 0;
`;

const FileMetaText = styled.span`
  font-size: 11.5px;
  color: #71717a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
`;

const StatusDot = styled.span<{ $status: PageStatus }>`
  width: 5px;
  height: 5px;
  border-radius: 999px;
  flex-shrink: 0;
  margin-left: auto;
  background: ${(p) =>
    p.$status === "published"
      ? "#16a34a"
      : p.$status === "draft"
      ? "#d4d4d8"
      : "#a1a1aa"};
`;

const SeoDot = styled.span<{ $tone: "green" | "amber" | "red" }>`
  width: 5px;
  height: 5px;
  border-radius: 999px;
  flex-shrink: 0;
  background: ${(p) =>
    p.$tone === "green"
      ? "#16a34a"
      : p.$tone === "amber"
      ? "#d97706"
      : "#dc2626"};
`;

const SmallActionBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 20px;
  height: 20px;
  padding: 0 3px;
  border: none;
  border-radius: 4px;
  background: ${(p) => (p.$active ? "#e4e4e7" : "transparent")};
  color: ${(p) => (p.$active ? "#18181b" : "#71717a")};
  cursor: pointer;

  &:hover {
    background: #e4e4e7;
    color: #18181b;
  }
`;

const QuickMenu = styled.div`
  margin: 2px 0 6px 14px;
  padding: 4px;
  flex-shrink: 0;
  border-radius: 7px;
  border: 1px solid #e4e4e7;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const QuickMenuHeader = styled.div`
  padding: 3px 7px 4px;
  font-size: 10.5px;
  font-weight: 500;
  color: #71717a;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f4f4f5;
  margin-bottom: 2px;
`;

const QuickMenuItem = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 7px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: #18181b;
  font-size: 12px;
  cursor: pointer;
  text-align: left;

  &:hover:not(:disabled) {
    background: #f4f4f5;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const QuickMenuLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
`;

const QuickMenuName = styled.code`
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: #18181b;
`;

const QuickMenuDesc = styled.span`
  font-size: 10.5px;
  color: #71717a;
`;

const ExistsTag = styled.span`
  padding: 1px 5px;
  border-radius: 4px;
  background: #f4f4f5;
  color: #71717a;
  font-size: 10px;
  font-weight: 500;
`;

const InlineCard = styled.form`
  margin: 4px 2px 8px;
  padding: 10px;
  flex-shrink: 0;
  border-radius: 7px;
  border: 1px solid #e4e4e7;
  background: #fafafa;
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
  font-size: 11.5px;
  font-weight: 600;
  color: #18181b;
`;

const TypePills = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  padding: 2px;
  border-radius: 6px;
  background: #e4e4e7;
`;

const TypePill = styled.button<{ $active: boolean }>`
  height: 24px;
  border: none;
  border-radius: 4px;
  background: ${(p) => (p.$active ? "#ffffff" : "transparent")};
  color: ${(p) => (p.$active ? "#18181b" : "#52525b")};
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: ${(p) => (p.$active ? "0 1px 2px rgba(0, 0, 0, 0.05)" : "none")};
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
`;

const FieldLabel = styled.label`
  font-size: 11px;
  font-weight: 500;
  color: #52525b;
`;

const TextInput = styled.input`
  width: 100%;
  height: 28px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid #d4d4d8;
  background: #ffffff;
  color: #18181b;
  font-size: 12px;
  outline: none;

  &:focus {
    border-color: #18181b;
  }
`;

const SelectInput = styled.select`
  width: 100%;
  height: 28px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid #d4d4d8;
  background: #ffffff;
  color: #18181b;
  font-size: 12px;
  outline: none;

  &:focus {
    border-color: #18181b;
  }
`;

const UrlPreview = styled.div`
  padding: 4px 8px;
  border-radius: 5px;
  background: #f4f4f5;
  color: #52525b;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const InheritNote = styled.div`
  padding: 5px 8px;
  border-radius: 5px;
  background: #f4f4f5;
  color: #52525b;
  font-size: 11px;
  line-height: 1.35;
`;

const ErrorText = styled.div`
  padding: 5px 8px;
  border-radius: 5px;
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
  margin: 2px 0 6px 14px;
  padding: 10px;
  flex-shrink: 0;
  border-radius: 7px;
  border: 1px solid #e4e4e7;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CheckboxRow = styled.label`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 5px;
  background: #f4f4f5;
  color: #3f3f46;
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
  padding-top: 6px;
  border-top: 1px solid #e4e4e7;
`;

const EmptyNote = styled.div`
  padding: 6px 10px 6px 22px;
  font-size: 11px;
  color: #a1a1aa;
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

  const [quickMenuFolder, setQuickMenuFolder] = useState<string | null>(null);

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

  const [isNewFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderParent, setNewFolderParent] =
    useState<string>(ROOT_FOLDER_VALUE);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState<string | null>(null);

  const [openDrawerPageId, setOpenDrawerPageId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editFolder, setEditFolder] = useState<string>(ROOT_FOLDER_VALUE);
  const [createRedirectOnChange, setCreateRedirectOnChange] = useState(true);
  const [drawerError, setDrawerError] = useState<string | null>(null);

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
      setNewPageError(slugCheck.error ?? "Enter a valid URL.");
      return;
    }

    if (
      newPageKind === "dynamic" &&
      (!newPageCollectionId || !collections?.[newPageCollectionId])
    ) {
      setNewPageError("Select a collection for this template.");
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
        `A page already exists at "${formatAppPath(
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
      setNewFolderError("Enter a folder name.");
      return;
    }

    const seg =
      trimmed.startsWith("[") && trimmed.endsWith("]")
        ? trimmed
        : slugifyTitle(trimmed);
    const fullCandidate = combineFolderAndSlug(newFolderParent, seg);
    const check = validateSlug(fullCandidate);
    if (!seg || !check.valid) {
      setNewFolderError("Use lowercase letters, numbers, hyphens, or [slug].");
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
        setDrawerError(slugCheck.error ?? "Invalid URL.");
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

    return (
      <div key={layout.id} data-testid={`layout-row-${layout.id}`}>
        <TreeRow $active={isActive}>
          <FileBtn
            type="button"
            onClick={() => onSelectLayout(layout)}
            aria-current={isActive ? "page" : undefined}
          >
            <FileIconWrap $active={isActive}>
              <IconLayout />
            </FileIconWrap>
            <FileNameText $active={isActive}>layout</FileNameText>
            <FileMetaText>{layout.name}</FileMetaText>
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
            <InheritNote>
              {scopePrefix === "/"
                ? "Wraps all pages under app/ unless overridden by a subfolder layout."
                : scopePrefix
                ? `Wraps pages under ${formatAppPath(scopePrefix)}/*.`
                : "Reusable layout — assign from any page's settings."}
            </InheritNote>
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
                  Set Default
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

    const fileName = isSystem ? getSystemFileName(page.systemPageType) : "page";
    const metaLabel = isSystem
      ? getSystemCode(page.systemPageType) || page.title
      : page.title;

    const seoScore = seoScoreByPageId?.[page.id];
    const isRootSystem =
      isSystem &&
      getSystemPageFolderPath(page) === "/" &&
      page.systemPageType === "404";
    const deleteDisabled = isHome || isRootSystem;
    const deleteTooltip = isHome
      ? "The Home page can't be deleted"
      : isRootSystem
      ? "The root not-found page can't be deleted"
      : `Delete ${page.title}`;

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

    const seoAriaLabel = isSystem
      ? `SEO settings for ${fileName}`
      : `SEO settings for ${page.title}`;
    const settingsAriaLabel = isSystem
      ? `Page settings for ${fileName}`
      : `Page settings for ${page.title}`;

    return (
      <div key={page.id} data-testid={`page-row-${page.id}`}>
        <TreeRow $active={isActive}>
          <FileBtn
            type="button"
            onClick={() => onSelectPage(page)}
            aria-current={isActive ? "page" : undefined}
          >
            <FileIconWrap $active={isActive}>
              {isSystem ? (
                <IconAlert />
              ) : isHome ? (
                <IconHome />
              ) : isDynamic ? (
                <IconTemplate />
              ) : (
                <IconFile />
              )}
            </FileIconWrap>
            <FileNameText $active={isActive}>{fileName}</FileNameText>
            <FileMetaText>{metaLabel}</FileMetaText>
            {!isSystem ? (
              <StatusDot
                $status={page.status}
                title={
                  page.status === "published"
                    ? "Live"
                    : page.status === "draft"
                    ? "Draft"
                    : "Archived"
                }
              />
            ) : null}
          </FileBtn>

          <RowActions $alwaysVisible={isActive || isDrawerOpen}>
            {onOpenPageSeo && !isSystem ? (
              <SmallActionBtn
                type="button"
                aria-label={seoAriaLabel}
                title={
                  typeof seoScore === "number"
                    ? `Google readiness: ${seoScore}/100`
                    : seoAriaLabel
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
              aria-label={settingsAriaLabel}
              aria-expanded={isDrawerOpen}
              title={settingsAriaLabel}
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
            <InheritNote>
              {page.layoutId === null
                ? "Standalone page (no layout)."
                : typeof page.layoutId === "string"
                ? `Assigned layout: ${
                    activeEffectiveLayout?.name ?? page.layoutId
                  }`
                : inheritedLayout
                ? `Inherits ${formatAppPath(
                    inheritedScope ?? "/",
                    "layout"
                  )} (${inheritedLayout.name})`
                : "No layout wraps this folder."}
            </InheritNote>

            <FieldGroup>
              <FieldLabel htmlFor={`edit-title-${page.id}`}>Title</FieldLabel>
              <TextInput
                id={`edit-title-${page.id}`}
                aria-label={`Page name for ${page.title}`}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </FieldGroup>

            {!isSystem ? (
              <>
                <FieldGroup>
                  <FieldLabel htmlFor={`edit-folder-${page.id}`}>
                    Folder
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
                  <FieldLabel htmlFor={`edit-slug-${page.id}`}>Slug</FieldLabel>
                  <TextInput
                    id={`edit-slug-${page.id}`}
                    aria-label={`Web address for ${page.title}`}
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
                  Redirect {normalizeRoutePath(page.path)} →{" "}
                  {pendingCheck.normalized} (301)
                </span>
              </CheckboxRow>
            ) : null}

            <FieldGroup>
              <FieldLabel htmlFor={`edit-layout-${page.id}`}>Layout</FieldLabel>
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
                    ? `Inherit (${inheritedLayout.name})`
                    : "Inherit from folder"}
                </option>
                {layouts.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.name}
                  </option>
                ))}
                <option value={NO_LAYOUT_VALUE}>None</option>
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
            <ChevronWrap>
              <IconChevron $open={isOpen} />
            </ChevronWrap>
            <FolderIconWrap>
              <IconFolder open={isOpen} />
            </FolderIconWrap>
            <FolderNameText>{node.name}</FolderNameText>
            {isRoot ? <FolderHint>/</FolderHint> : null}
          </FolderBtn>

          <RowActions $alwaysVisible={menuOpen}>
            <SmallActionBtn
              type="button"
              $active={menuOpen}
              aria-label={`Add file in ${isRoot ? "app" : node.prefix}`}
              title={`Add to ${formatAppPath(node.prefix)}/`}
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
            <QuickMenuHeader>
              <span>{formatAppPath(node.prefix)}/</span>
              <SmallActionBtn
                type="button"
                aria-label="Close quick menu"
                onClick={() => setQuickMenuFolder(null)}
              >
                <IconClose />
              </SmallActionBtn>
            </QuickMenuHeader>
            <QuickMenuItem
              type="button"
              disabled={hasPage}
              onClick={() => openAddPageInFolder(node.prefix)}
            >
              <QuickMenuLeft>
                <QuickMenuName>page</QuickMenuName>
                <QuickMenuDesc>Route content</QuickMenuDesc>
              </QuickMenuLeft>
              {hasPage ? <ExistsTag>Exists</ExistsTag> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={hasLayout || isBusy}
              onClick={() => void handleQuickAddLayout(node.prefix)}
            >
              <QuickMenuLeft>
                <QuickMenuName>layout</QuickMenuName>
                <QuickMenuDesc>Shared wrapper</QuickMenuDesc>
              </QuickMenuLeft>
              {hasLayout ? <ExistsTag>Exists</ExistsTag> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={has404 || isBusy}
              onClick={() => void handleQuickAddSystemPage(node.prefix, "404")}
            >
              <QuickMenuLeft>
                <QuickMenuName>not-found</QuickMenuName>
                <QuickMenuDesc>404 fallback</QuickMenuDesc>
              </QuickMenuLeft>
              {has404 ? <ExistsTag>Exists</ExistsTag> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              disabled={hasError || isBusy}
              onClick={() => void handleQuickAddSystemPage(node.prefix, "500")}
            >
              <QuickMenuLeft>
                <QuickMenuName>error</QuickMenuName>
                <QuickMenuDesc>Error boundary</QuickMenuDesc>
              </QuickMenuLeft>
              {hasError ? <ExistsTag>Exists</ExistsTag> : null}
            </QuickMenuItem>
            <QuickMenuItem
              type="button"
              onClick={() => openNewFolderIn(node.prefix)}
            >
              <QuickMenuLeft>
                <QuickMenuName>New Folder</QuickMenuName>
                <QuickMenuDesc>Nested route or [slug]</QuickMenuDesc>
              </QuickMenuLeft>
            </QuickMenuItem>
          </QuickMenu>
        ) : null}

        {isOpen ? (
          <TreeChildren>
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
              <EmptyNote>Empty folder</EmptyNote>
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
        <PanelTitle>Pages</PanelTitle>
        <HeaderActions>
          <IconBtn
            type="button"
            $active={isNewPageOpen}
            aria-label="Add Page"
            title="New page"
            onClick={() => openAddPageInFolder(ROOT_FOLDER_VALUE)}
          >
            <IconPlus />
          </IconBtn>
          <IconBtn
            type="button"
            $active={isNewFolderOpen}
            aria-label="New Folder"
            title="New folder"
            onClick={() => openNewFolderIn(ROOT_FOLDER_VALUE)}
          >
            <IconFolderPlus />
          </IconBtn>
          {onOpenSiteSeo ? (
            <IconBtn
              type="button"
              aria-label="Site Settings"
              title="Site settings"
              onClick={onOpenSiteSeo}
            >
              <IconGear />
            </IconBtn>
          ) : null}
        </HeaderActions>
      </PanelHeader>

      {showSearch ? (
        <SearchWrap>
          <SearchBox>
            <IconSearch />
            <SearchInput
              type="search"
              aria-label="Search pages"
              placeholder="Filter…"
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
        <ScrollContent>
          {panelError ? <ErrorText role="alert">{panelError}</ErrorText> : null}

          {isNewFolderOpen ? (
            <InlineCard
              aria-label="New Folder Form"
              onSubmit={(e) => void handleCreateFolderSubmit(e)}
            >
              <CardHeader>
                <CardTitle>New Folder</CardTitle>
                <IconBtn
                  type="button"
                  aria-label="Close new folder form"
                  onClick={() => setNewFolderOpen(false)}
                >
                  <IconClose />
                </IconBtn>
              </CardHeader>
              <FieldGroup>
                <FieldLabel htmlFor="new-folder-name">Name</FieldLabel>
                <TextInput
                  id="new-folder-name"
                  placeholder="services or [slug]"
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
                  Create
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
                <CardTitle>New Page</CardTitle>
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
                    Static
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
                    Dynamic
                  </TypePill>
                </TypePills>
              ) : null}

              <FieldGroup>
                <FieldLabel htmlFor="new-page-title">Title</FieldLabel>
                <TextInput
                  id="new-page-title"
                  placeholder={
                    newPageKind === "dynamic" ? "Post Detail" : "Contact Us"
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
                  <FieldLabel htmlFor="new-page-collection">
                    Collection
                  </FieldLabel>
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
                <FieldLabel htmlFor="new-page-slug">Slug</FieldLabel>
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
                <FieldLabel htmlFor="new-page-layout">Layout</FieldLabel>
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
                  <option value={NO_LAYOUT_VALUE}>None</option>
                </SelectInput>
              </FieldGroup>

              {newPageError ? (
                <ErrorText role="alert">{newPageError}</ErrorText>
              ) : null}

              <CardActions>
                <SecondaryBtn
                  type="button"
                  onClick={() => setNewPageOpen(false)}
                >
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn type="submit" disabled={isBusy}>
                  Create
                </PrimaryBtn>
              </CardActions>
            </InlineCard>
          ) : null}

          {filteredRoot ? (
            renderFolder(filteredRoot, true)
          ) : (
            <EmptyNote>No matching routes</EmptyNote>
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
                  <ChevronWrap>
                    <IconChevron
                      $open={isUnscopedOpen || Boolean(normalizedQuery)}
                    />
                  </ChevronWrap>
                  <FolderIconWrap>
                    <IconFolder
                      open={isUnscopedOpen || Boolean(normalizedQuery)}
                    />
                  </FolderIconWrap>
                  <FolderNameText>_layouts</FolderNameText>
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
        </ScrollContent>
      </ScrollArea>
    </PanelRoot>
  );
}
