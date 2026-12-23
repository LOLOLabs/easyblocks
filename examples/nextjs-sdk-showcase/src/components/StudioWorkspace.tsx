"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  DynamicPreviewBar,
  EasyblocksEditor,
  PageSeoPanel,
  SitePagesPanel,
  SiteSeoModal,
} from "@lololabs/easyblocks-editor";
import {
  auditPageSeo,
  resolveLayoutForPath,
  resolvePageSeo,
  type DynamicCollectionItem,
  type ExternalData,
  type LayoutRecord,
  type NoCodeComponentEntry,
  type PageKind,
  type PageRecord,
  type PageSeoConfig,
  type RedirectRecord,
  type SiteSettings,
  type SystemPageType,
} from "@lololabs/easyblocks-core";
import { cleanString } from "@lololabs/easyblocks-utils";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CopyPlus,
  ExternalLink,
  Eye,
  FileText,
  GripVertical,
  Layers,
  LayoutGrid,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ensureShowcaseDocumentsSeeded,
  resetShowcaseDocument,
  showcaseBackend,
  syncShowcaseSiteStateToServer,
} from "@/easyblocks/backend";
import { postsCollection } from "@/data/posts";
import { easyblocksComponents } from "@/easyblocks/components";
import { easyblocksConfig } from "@/easyblocks/config";
import { easyblocksWidgets, myCustomFetch } from "@/easyblocks/widgets";
import {
  PALETTE_CATALOG,
  SHOWCASE_PAGES,
  clonePaletteEntryFresh,
  type PaletteCatalogItem,
  type PaletteCategory,
} from "@/easyblocks/seeds";

interface BridgePayloadLike {
  formValues?: {
    _id?: string;
    _component?: string;
    data?: NoCodeComponentEntry[];
  };
  focussedField?: string[];
}

interface EditorContextLike {
  setFocussedField?: (field: string[] | string) => void;
  form?: {
    mutators?: {
      move?: (name: string, from: number, to: number) => void;
    };
  };
  actions?: {
    insertItem?: (args: {
      name: string;
      index: number;
      block: NoCodeComponentEntry;
    }) => void;
    duplicateItems?: (paths: string[]) => void;
    removeItems?: (paths: string[]) => void;
    openComponentPicker?: (config: {
      path: string;
    }) => Promise<NoCodeComponentEntry | undefined>;
    runChange?: (cb: () => string[] | undefined | void) => void;
  };
}

type WindowWithBridge = Window & {
  __easyblocksCanvasBridge?: {
    current: BridgePayloadLike | null;
    subscribe: (listener: (payload: BridgePayloadLike) => void) => () => void;
  };
  editorWindowAPI?: {
    flushSave?: () => Promise<void> | void;
    editorContext?: EditorContextLike;
  };
};

const PALETTE_CATEGORY_ORDER: Array<PaletteCategory | "Header & Footer"> = [
  "Header & Footer",
  "Banners",
  "Grids & Sliders",
  "Two Cards",
  "Basic & Custom",
];

function makeLayoutThumb(label: string): string {
  const safe = label
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#f8fafc"/><rect x="18" y="24" width="284" height="132" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="6 4"/><rect x="38" y="48" width="110" height="12" rx="4" fill="#2563eb" fill-opacity="0.85"/><rect x="38" y="72" width="200" height="8" rx="3" fill="#94a3b8" fill-opacity="0.5"/><rect x="38" y="92" width="160" height="8" rx="3" fill="#94a3b8" fill-opacity="0.35"/><text x="160" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#334155">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const LAYOUT_PALETTE_ITEMS: PaletteCatalogItem[] = [
  {
    id: "layout-header",
    label: "Site Header",
    category: "Header & Footer" as PaletteCategory,
    description: "Top navigation bar with logo, links, and button.",
    badge: "Layout",
    thumbnail: makeLayoutThumb("Site Header"),
    entry: {
      _id: "layout-header-tpl",
      _component: "SiteHeader",
      brandName: "My Website",
      brandHref: "/site",
      sticky: true,
      links: [
        { label: "Home", href: "/site" },
        { label: "About", href: "/site/about" },
        { label: "Blog", href: "/site/posts" },
      ],
      ctaLabel: "Contact",
      ctaHref: "/site/contact",
    },
  },
  {
    id: "layout-footer",
    label: "Site Footer",
    category: "Header & Footer" as PaletteCategory,
    description: "Bottom footer with links and copyright.",
    badge: "Layout",
    thumbnail: makeLayoutThumb("Site Footer"),
    entry: {
      _id: "layout-footer-tpl",
      _component: "SiteFooter",
      brandName: "My Website",
      tagline: "Built with Easyblocks visual website builder.",
      links: [
        { label: "Home", href: "/site" },
        { label: "About", href: "/site/about" },
        { label: "Blog", href: "/site/posts" },
      ],
      copyright: "© 2026 My Website",
    },
  },
  {
    id: "layout-page-slot",
    label: "Page Content Area",
    category: "Header & Footer" as PaletteCategory,
    description: "Where each page's unique content renders.",
    badge: "Slot",
    thumbnail: makeLayoutThumb("Page Content Area"),
    entry: {
      _id: "layout-slot-tpl",
      _component: "@easyblocks/page-slot",
      tag: "main",
    },
  },
];

const DIRECT_DROP_INDICATOR_ID = "eb-direct-drop-indicator";

function ensureDropIndicator(doc: Document): HTMLDivElement {
  let indicator = doc.getElementById(
    DIRECT_DROP_INDICATOR_ID
  ) as HTMLDivElement | null;
  if (!indicator) {
    indicator = doc.createElement("div");
    indicator.id = DIRECT_DROP_INDICATOR_ID;
    indicator.style.position = "fixed";
    indicator.style.left = "0";
    indicator.style.right = "0";
    indicator.style.height = "3px";
    indicator.style.background = "#2563eb";
    indicator.style.boxShadow =
      "0 0 0 1px rgba(255,255,255,0.9), 0 0 10px rgba(37,99,235,0.5)";
    indicator.style.pointerEvents = "none";
    indicator.style.zIndex = "999999";
    indicator.style.display = "none";

    const pill = doc.createElement("span");
    pill.textContent = "Drop here";
    pill.style.position = "absolute";
    pill.style.left = "50%";
    pill.style.top = "-10px";
    pill.style.transform = "translateX(-50%)";
    pill.style.padding = "2px 8px";
    pill.style.borderRadius = "999px";
    pill.style.background = "#2563eb";
    pill.style.color = "#ffffff";
    pill.style.fontFamily = "system-ui, -apple-system, sans-serif";
    pill.style.fontSize = "10px";
    pill.style.fontWeight = "600";
    pill.style.lineHeight = "1.4";
    pill.style.whiteSpace = "nowrap";
    pill.style.boxShadow = "0 2px 6px rgba(37,99,235,0.35)";
    indicator.appendChild(pill);

    doc.body.appendChild(indicator);
  }
  return indicator;
}

function resolveCanvasDropTarget(
  doc: Document,
  win: Window,
  clientY: number,
  sectionCount: number,
  isLayoutRoot = false
): { index: number; indicatorTop: number } {
  let wrapperNodes: Array<{ el: HTMLElement; index: number }> = [];

  if (!isLayoutRoot) {
    wrapperNodes = Array.from(
      doc.querySelectorAll<HTMLElement>('[data-testid^="ItemWrappers."]')
    )
      .map((el) => {
        const testId = el.getAttribute("data-testid") ?? "";
        const match = /^ItemWrappers\.(\d+)$/.exec(testId);
        if (!match) return null;
        const index = Number(match[1]);
        if (!Number.isInteger(index) || index < 0 || index >= sectionCount) {
          return null;
        }
        return { el, index };
      })
      .filter(
        (entry): entry is { el: HTMLElement; index: number } => entry !== null
      )
      .sort((a, b) => a.index - b.index);
  }

  // Fallback for SiteLayout or any root that doesn't emit ItemWrappers.<index>
  if (wrapperNodes.length === 0) {
    const allDraggable = Array.from(
      doc.querySelectorAll<HTMLElement>("[data-active]")
    ).filter((el) => !el.parentElement?.closest("[data-active]"));
    wrapperNodes = allDraggable
      .slice(0, Math.max(sectionCount, allDraggable.length))
      .map((el, idx) => ({ el, index: idx }));
  }

  if (wrapperNodes.length === 0) {
    return { index: 0, indicatorTop: 24 };
  }

  for (const item of wrapperNodes) {
    const rect = item.el.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      return {
        index: item.index,
        indicatorTop: Math.max(12, Math.min(win.innerHeight - 12, rect.top)),
      };
    }
  }

  const lastRect =
    wrapperNodes[wrapperNodes.length - 1].el.getBoundingClientRect();
  return {
    index: sectionCount,
    indicatorTop: Math.max(12, Math.min(win.innerHeight - 12, lastRect.bottom)),
  };
}

function getDefinitionLabel(componentId: string): string {
  const match = easyblocksConfig.components?.find(
    (def) => def.id === componentId
  );
  return match?.label ?? componentId;
}

function getNestedCountLabel(entry: NoCodeComponentEntry): string | null {
  if (Array.isArray(entry.Cards)) return `${entry.Cards.length} cards`;
  if (Array.isArray(entry.Items)) return `${entry.Items.length} items`;
  if (Array.isArray(entry.items)) return `${entry.items.length} items`;
  if (Array.isArray(entry.curatedItems))
    return `${entry.curatedItems.length} products`;
  if (Array.isArray(entry.Buttons)) return `${entry.Buttons.length} buttons`;
  if (Array.isArray(entry.CoverCard) && entry.CoverCard.length > 0)
    return "Cover";
  if (Array.isArray(entry.Card1) || Array.isArray(entry.Card2))
    return "2 cards";
  return null;
}

export function StudioWorkspace() {
  const searchParams = useSearchParams();
  const requestedDoc = searchParams.get("doc");
  const initialDoc = SHOWCASE_PAGES.some((p) => p.id === requestedDoc)
    ? (requestedDoc as string)
    : requestedDoc ?? "doc-site-home";

  const [ready, setReady] = useState(false);
  const [activeDocId, setActiveDocId] = useState(initialDoc);
  const [documentRevision, setDocumentRevision] = useState(1);
  const [layoutRevision, setLayoutRevision] = useState(1);
  const [theme, setTheme] = useState<"studio" | "classic">("classic");
  const [iframeLoads, setIframeLoads] = useState(0);
  const [statusNote, setStatusNote] = useState<string>("Ready");
  const [isBusy, setIsBusy] = useState(false);

  const [sitePages, setSitePages] = useState<PageRecord[]>([]);
  const [siteLayouts, setSiteLayouts] = useState<LayoutRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [siteRedirects, setSiteRedirects] = useState<RedirectRecord[]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(
    requestedDoc && SHOWCASE_PAGES.some((p) => p.id === requestedDoc)
      ? null
      : "page-home"
  );
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const lastEditedPageIdRef = useRef<string | null>("page-home");
  const [isSeoPanelOpen, setSeoPanelOpen] = useState(false);
  const [isSiteSeoModalOpen, setSiteSeoModalOpen] = useState(false);
  const [selectedDynamicItem, setSelectedDynamicItem] =
    useState<DynamicCollectionItem | null>(null);
  const [liveFormValues, setLiveFormValues] =
    useState<NoCodeComponentEntry | null>(null);

  const [isLeftPanelOpen, setLeftPanelOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<"pages" | "components" | "layers">(
    "pages"
  );
  const [paletteQuery, setPaletteQuery] = useState("");
  const [sections, setSections] = useState<NoCodeComponentEntry[]>([]);
  const [focussedField, setFocussedField] = useState<string[]>([]);
  const [draggingTemplate, setDraggingTemplate] =
    useState<PaletteCatalogItem | null>(null);
  const [draggingLayerIndex, setDraggingLayerIndex] = useState<number | null>(
    null
  );
  const [dropLayerIndex, setDropLayerIndex] = useState<number | null>(null);
  const [isModified, setIsModified] = useState(false);
  const [externalData, setExternalData] = useState<ExternalData>({});

  const handleExternalDataChange = useCallback(
    async (externals: Record<string, any>) => {
      const fetchedExternalData = await myCustomFetch(externals);
      setExternalData((prev) => {
        const next: ExternalData = { ...prev, ...fetchedExternalData };
        for (const [id, externalDataValue] of Object.entries(externals)) {
          if (externalDataValue?.id === null && id in next) {
            delete next[id];
          }
        }
        return next;
      });
    },
    []
  );

  const mountRef = useRef<HTMLDivElement>(null);
  const bridgeCountRef = useRef<HTMLSpanElement>(null);
  const bridgeFramesCountRef = useRef(0);
  const isLeftPanelOpenRef = useRef(isLeftPanelOpen);
  isLeftPanelOpenRef.current = isLeftPanelOpen;
  const isModifiedRef = useRef(isModified);
  isModifiedRef.current = isModified;
  const lastFormValuesRef = useRef<BridgePayloadLike["formValues"] | null>(
    null
  );
  const baselineByKeyRef = useRef<
    Record<string, BridgePayloadLike["formValues"]>
  >({});
  const activeKey = `${activeDocId}:${documentRevision}`;
  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;

  const reloadSiteRecords = useCallback(async () => {
    const [pages, layouts, settings, redirects] = await Promise.all([
      showcaseBackend.pages.list(),
      showcaseBackend.layouts.list(),
      showcaseBackend.siteSettings.get(),
      showcaseBackend.redirects.list(),
    ]);
    setSitePages(pages);
    setSiteLayouts(layouts);
    setSiteSettings(settings);
    setSiteRedirects(redirects);
    return { pages, layouts, settings, redirects };
  }, []);

  useEffect(() => {
    let active = true;
    ensureShowcaseDocumentsSeeded()
      .then(async () => {
        if (!active) return;
        const { pages } = await reloadSiteRecords();
        if (!active) return;
        if (!requestedDoc) {
          const homePage =
            pages.find((p) => p.path === "/") ?? pages[0] ?? null;
          if (homePage) {
            setActivePageId(homePage.id);
            setActiveLayoutId(null);
            setActiveDocId(homePage.documentId);
          }
        }
        await syncShowcaseSiteStateToServer();
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error("Failed to seed showcase documents:", err);
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [reloadSiteRecords, requestedDoc]);

  const activePage = useMemo(
    () => sitePages.find((p) => p.id === activePageId) ?? null,
    [sitePages, activePageId]
  );

  const rootCollectionField =
    liveFormValues?._component === "SiteLayout" ? "sections" : "data";
  const isEditingLayout =
    rootCollectionField === "sections" || Boolean(activeLayoutId);
  const rootCollectionFieldRef = useRef(rootCollectionField);
  rootCollectionFieldRef.current = rootCollectionField;
  const isEditingLayoutRef = useRef(isEditingLayout);
  isEditingLayoutRef.current = isEditingLayout;

  const activeLayoutForEditing = useMemo(
    () => siteLayouts.find((l) => l.id === activeLayoutId) ?? null,
    [siteLayouts, activeLayoutId]
  );

  const effectivePreviewLayout = useMemo(() => {
    if (activeLayoutId || !activePage) return null;
    return resolveLayoutForPath({
      page: activePage,
      layouts: siteLayouts,
      siteSettings,
    });
  }, [activeLayoutId, activePage, siteLayouts, siteSettings]);

  const activeCollection = useMemo(() => {
    if (activePage?.kind !== "dynamic") return null;
    const colId = activePage.dynamicConfig?.collectionId;
    if (!colId) return null;
    return easyblocksConfig.collections?.[colId] ?? null;
  }, [activePage]);

  // Preload dynamic preview item whenever switching to a dynamic page
  useEffect(() => {
    if (activePage?.kind !== "dynamic" || !activeCollection) {
      setSelectedDynamicItem(null);
      return;
    }
    let cancelled = false;
    const preferredId = activePage.dynamicConfig?.previewItemId;
    (async () => {
      let item: DynamicCollectionItem | null = null;
      if (preferredId) {
        item = await activeCollection.getItemById(preferredId);
      }
      if (!item) {
        const list = await activeCollection.listItems({ limit: 1 });
        item = list[0] ?? null;
      }
      if (!cancelled) {
        setSelectedDynamicItem(item);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activePage, activeCollection]);

  // Merge selected dynamic preview item into externalData["$.<rootParamProp>"]
  const effectiveExternalData = useMemo<ExternalData>(() => {
    if (
      activePage?.kind !== "dynamic" ||
      !activePage.dynamicConfig?.rootParamProp ||
      !selectedDynamicItem
    ) {
      return externalData;
    }
    const key = `$.${activePage.dynamicConfig.rootParamProp}`;
    return {
      ...externalData,
      [key]: {
        type: "object",
        value: selectedDynamicItem.data,
      },
    };
  }, [activePage, externalData, selectedDynamicItem]);

  const activeLivePath = useMemo(() => {
    if (!activePage) return "/site";
    if (activePage.kind === "system") {
      return activePage.systemPageType === "404"
        ? "/site/this-page-does-not-exist"
        : "/site";
    }
    let resolved = activePage.path;
    if (activePage.kind === "dynamic" && selectedDynamicItem) {
      const paramName = activePage.dynamicConfig?.paramName ?? "slug";
      const encodedSlug = encodeURIComponent(selectedDynamicItem.slug);
      resolved = resolved
        .replace(`[...${paramName}]`, encodedSlug)
        .replace(`[${paramName}]`, encodedSlug);
    }
    if (resolved.includes("[") || resolved.includes("]")) {
      const staticSegments = resolved
        .split("/")
        .filter(
          (seg) => seg.length > 0 && !seg.includes("[") && !seg.includes("]")
        );
      resolved =
        staticSegments.length > 0 ? `/${staticSegments.join("/")}` : "/";
    }
    return resolved === "/"
      ? "/site"
      : `/site${resolved.startsWith("/") ? resolved : `/${resolved}`}`;
  }, [activePage, selectedDynamicItem]);

  const liveSeoScore = useMemo(() => {
    if (!activePage || !siteSettings) return null;
    const resolved = resolvePageSeo({
      siteSettings,
      page: activePage,
      locale: "en-US",
      locales: easyblocksConfig.locales,
      pathname: activePage.path,
      dynamicItem: selectedDynamicItem,
      basePath: "/site",
    });
    return auditPageSeo({
      page: activePage,
      siteSettings,
      entry: liveFormValues,
      resolvedSeo: resolved,
      externalData: effectiveExternalData,
      allPages: sitePages,
    });
  }, [
    activePage,
    siteSettings,
    selectedDynamicItem,
    liveFormValues,
    effectiveExternalData,
    sitePages,
  ]);

  // Track iframe mount/load count cleanly without modifying SDK internals
  useEffect(() => {
    if (!ready || !mountRef.current) return;

    const trackedIframes = new WeakSet<HTMLIFrameElement>();
    const countedInitialLoad = new WeakSet<HTMLIFrameElement>();

    const getIframeUrl = (iframe: HTMLIFrameElement): string => {
      try {
        return (
          iframe.contentWindow?.location?.href ||
          iframe.getAttribute("src") ||
          ""
        );
      } catch {
        return iframe.getAttribute("src") || "";
      }
    };

    const isBlankUrl = (url: string) => !url || url === "about:blank";

    const attachIframe = (iframe: HTMLIFrameElement) => {
      if (trackedIframes.has(iframe)) return;
      trackedIframes.add(iframe);

      const handleLoad = () => {
        if (isBlankUrl(getIframeUrl(iframe))) return;
        if (!countedInitialLoad.has(iframe)) {
          countedInitialLoad.add(iframe);
          setIframeLoads((count) => Math.max(count, 1));
          return;
        }
        setIframeLoads((count) => count + 1);
      };
      iframe.addEventListener("load", handleLoad);

      if (
        !countedInitialLoad.has(iframe) &&
        iframe.contentDocument?.readyState === "complete" &&
        !isBlankUrl(getIframeUrl(iframe))
      ) {
        countedInitialLoad.add(iframe);
        setIframeLoads((count) => Math.max(count, 1));
      }
    };

    const existing = mountRef.current.querySelector(
      "#shopstory-canvas"
    ) as HTMLIFrameElement | null;
    if (existing) {
      attachIframe(existing);
    }

    const observer = new MutationObserver(() => {
      const el = mountRef.current?.querySelector(
        "#shopstory-canvas"
      ) as HTMLIFrameElement | null;
      if (el) attachIframe(el);
    });

    observer.observe(mountRef.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ready]);

  // Subscribe to zero-copy window.__easyblocksCanvasBridge frames + mirror live sections & selection
  useEffect(() => {
    if (!ready) return;

    let unsubscribe: (() => void) | null = null;
    let pollTimer: number | null = null;

    const applyBridgePayload = (payload: BridgePayloadLike) => {
      bridgeFramesCountRef.current += 1;
      if (bridgeCountRef.current) {
        bridgeCountRef.current.textContent = `Bridge frames: ${bridgeFramesCountRef.current}`;
      }

      if (
        payload.formValues &&
        payload.formValues !== lastFormValuesRef.current
      ) {
        lastFormValuesRef.current = payload.formValues;
        const nextSections = Array.isArray(payload.formValues.data)
          ? payload.formValues.data
          : Array.isArray((payload.formValues as any).sections)
          ? ((payload.formValues as any).sections as NoCodeComponentEntry[])
          : [];
        setSections(nextSections);
        setLiveFormValues(payload.formValues as NoCodeComponentEntry);

        const key = activeKeyRef.current;
        if (!(key in baselineByKeyRef.current)) {
          baselineByKeyRef.current[key] = payload.formValues;
          if (isModifiedRef.current) {
            isModifiedRef.current = false;
            setIsModified(false);
          }
        } else {
          const nextModified =
            payload.formValues !== baselineByKeyRef.current[key];
          if (nextModified !== isModifiedRef.current) {
            isModifiedRef.current = nextModified;
            setIsModified(nextModified);
          }
        }
      }

      if (isLeftPanelOpenRef.current) {
        const nextFocus = Array.isArray(payload.focussedField)
          ? payload.focussedField
          : [];
        setFocussedField(nextFocus);
      }
    };

    const connectBridge = () => {
      const bridge = (window as WindowWithBridge).__easyblocksCanvasBridge;
      if (!bridge) return false;

      if (bridge.current) {
        applyBridgePayload(bridge.current);
      }
      unsubscribe = bridge.subscribe(applyBridgePayload);
      return true;
    };

    if (!connectBridge()) {
      pollTimer = window.setInterval(() => {
        if (connectBridge() && pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      }, 100);
    }

    return () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (unsubscribe) unsubscribe();
    };
  }, [ready]);

  const seoScoreByPageId = useMemo(() => {
    if (!siteSettings) return {} as Record<string, number>;
    const scores: Record<string, number> = {};
    for (const p of sitePages) {
      if (p.id === activePage?.id && liveSeoScore) {
        scores[p.id] = liveSeoScore.score;
        continue;
      }
      const resolved = resolvePageSeo({
        siteSettings,
        page: p,
        locale: "en-US",
        locales: easyblocksConfig.locales,
        pathname: p.path,
        basePath: "/site",
      });
      const hasBasicMeta =
        Boolean(p.seo?.title?.trim()) && Boolean(p.seo?.description?.trim());
      if (hasBasicMeta) {
        scores[p.id] = resolved.title.length >= 20 ? 88 : 74;
      } else if (p.kind === "system") {
        scores[p.id] = 90;
      } else {
        scores[p.id] = 55;
      }
    }
    return scores;
  }, [sitePages, siteSettings, activePage?.id, liveSeoScore]);

  const insertPaletteTemplate = useCallback(
    (item: PaletteCatalogItem, targetIndex?: number) => {
      const editorCtx = (window as WindowWithBridge).editorWindowAPI
        ?.editorContext;
      if (!editorCtx?.actions?.insertItem) {
        setStatusNote("Waiting for editor context…");
        return;
      }

      const fieldName = rootCollectionFieldRef.current;
      const index = Math.max(
        0,
        Math.min(
          sections.length,
          typeof targetIndex === "number" ? targetIndex : sections.length
        )
      );
      const blockCopy = clonePaletteEntryFresh(item.entry);

      try {
        editorCtx.actions.insertItem({
          name: fieldName,
          index,
          block: blockCopy,
        });
        setStatusNote(`Added "${item.label}"`);
      } catch (err) {
        console.warn("Could not insert block:", err);
        setStatusNote(`Couldn't add "${item.label}" here`);
      }
    },
    [sections.length]
  );

  const sectionsLengthRef = useRef(sections.length);
  sectionsLengthRef.current = sections.length;
  const insertPaletteTemplateRef = useRef(insertPaletteTemplate);
  insertPaletteTemplateRef.current = insertPaletteTemplate;

  // Allow direct HTML5 drag-and-drop onto the live #shopstory-canvas iframe
  useEffect(() => {
    if (!draggingTemplate) return;

    const iframe = mountRef.current?.querySelector(
      "#shopstory-canvas"
    ) as HTMLIFrameElement | null;
    let doc: Document | null = null;
    let win: Window | null = null;

    try {
      doc = iframe?.contentDocument ?? null;
      win = iframe?.contentWindow ?? null;
    } catch {
      return;
    }

    if (!doc || !win || !doc.body) return;

    const removeIndicator = () => {
      doc?.getElementById(DIRECT_DROP_INDICATOR_ID)?.remove();
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
      const { indicatorTop } = resolveCanvasDropTarget(
        doc!,
        win!,
        e.clientY,
        sectionsLengthRef.current,
        isEditingLayoutRef.current
      );
      const indicator = ensureDropIndicator(doc!);
      indicator.style.top = `${indicatorTop}px`;
      indicator.style.display = "block";

      if (e.clientY < 48) {
        win!.scrollBy(0, -14);
      } else if (e.clientY > win!.innerHeight - 48) {
        win!.scrollBy(0, 14);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      if (
        e.relatedTarget === null ||
        e.clientX <= 0 ||
        e.clientY <= 0 ||
        e.clientX >= win!.innerWidth ||
        e.clientY >= win!.innerHeight
      ) {
        const indicator = doc!.getElementById(
          DIRECT_DROP_INDICATOR_ID
        ) as HTMLDivElement | null;
        if (indicator) {
          indicator.style.display = "none";
        }
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        const { index } = resolveCanvasDropTarget(
          doc!,
          win!,
          e.clientY,
          sectionsLengthRef.current,
          isEditingLayoutRef.current
        );
        removeIndicator();
        insertPaletteTemplateRef.current(draggingTemplate, index);
      } catch (err) {
        console.warn("Drop failed safely:", err);
        removeIndicator();
        setStatusNote("Couldn't drop that block here");
      } finally {
        setDraggingTemplate(null);
      }
    };

    doc.addEventListener("dragover", handleDragOver);
    doc.addEventListener("dragleave", handleDragLeave);
    doc.addEventListener("drop", handleDrop);

    return () => {
      doc?.removeEventListener("dragover", handleDragOver);
      doc?.removeEventListener("dragleave", handleDragLeave);
      doc?.removeEventListener("drop", handleDrop);
      removeIndicator();
    };
  }, [draggingTemplate]);

  const handleOpenPickerModal = useCallback(async () => {
    const editorCtx = (window as WindowWithBridge).editorWindowAPI
      ?.editorContext;
    if (
      !editorCtx?.actions?.openComponentPicker ||
      !editorCtx.actions.insertItem
    ) {
      return;
    }
    const fieldName = rootCollectionFieldRef.current;
    const chosen = await editorCtx.actions.openComponentPicker({
      path: fieldName,
    });
    if (chosen) {
      editorCtx.actions.insertItem({
        name: fieldName,
        index: sections.length,
        block: chosen,
      });
      setStatusNote(`Added "${chosen._component}"`);
    }
  }, [sections.length]);

  const handleMoveSection = useCallback((fromIdx: number, toIdx: number) => {
    const editorCtx = (window as WindowWithBridge).editorWindowAPI
      ?.editorContext;
    if (
      !editorCtx?.actions?.runChange ||
      !editorCtx.form?.mutators?.move ||
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0
    ) {
      return;
    }

    const fieldName = rootCollectionFieldRef.current;
    editorCtx.actions.runChange(() => {
      editorCtx.form?.mutators?.move?.(fieldName, fromIdx, toIdx);
      return [`${fieldName}.${toIdx}`];
    });
    setStatusNote(`Moved section ${fromIdx + 1} → ${toIdx + 1}`);
  }, []);

  const handleFocusSection = useCallback((index: number) => {
    const fieldName = rootCollectionFieldRef.current;
    (
      window as WindowWithBridge
    ).editorWindowAPI?.editorContext?.setFocussedField?.([
      `${fieldName}.${index}`,
    ]);
  }, []);

  const handleDuplicateSection = useCallback((index: number) => {
    const fieldName = rootCollectionFieldRef.current;
    const actions = (window as WindowWithBridge).editorWindowAPI?.editorContext
      ?.actions;
    actions?.duplicateItems?.([`${fieldName}.${index}`]);
    setStatusNote(`Duplicated section ${index + 1}`);
  }, []);

  const handleDeleteSection = useCallback((index: number) => {
    const fieldName = rootCollectionFieldRef.current;
    const actions = (window as WindowWithBridge).editorWindowAPI?.editorContext
      ?.actions;
    actions?.removeItems?.([`${fieldName}.${index}`]);
    setStatusNote(`Removed section ${index + 1}`);
  }, []);

  const handleSwitchPage = useCallback(
    async (nextDocId: string) => {
      if (nextDocId === activeDocId || isBusy) return;
      setIsBusy(true);
      setStatusNote(`Flushing before switching to ${nextDocId}…`);
      try {
        await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
        setActivePageId(null);
        setActiveLayoutId(null);
        setActiveDocId(nextDocId);
        setStatusNote(`Switched to "${nextDocId}" (0 iframe reloads)`);
      } finally {
        setIsBusy(false);
      }
    },
    [activeDocId, isBusy]
  );

  const handleSelectSitePage = useCallback(
    async (page: PageRecord) => {
      if (page.id === activePageId && !activeLayoutId) return;
      setIsBusy(true);
      try {
        await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
        await syncShowcaseSiteStateToServer();
        lastEditedPageIdRef.current = page.id;
        setActiveLayoutId(null);
        setActivePageId(page.id);
        setActiveDocId(page.documentId);
        setStatusNote(`Editing "${page.title}" (${page.path})`);
      } finally {
        setIsBusy(false);
      }
    },
    [activePageId, activeLayoutId]
  );

  const handleSelectLayout = useCallback(
    async (layout: LayoutRecord) => {
      if (layout.id === activeLayoutId) return;
      setIsBusy(true);
      try {
        await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
        await syncShowcaseSiteStateToServer();
        if (activePageId) {
          lastEditedPageIdRef.current = activePageId;
        }
        setActivePageId(null);
        setActiveLayoutId(layout.id);
        setActiveDocId(layout.documentId);
        setSeoPanelOpen(false);
        setStatusNote(`Editing Header & Footer "${layout.name}"`);
      } finally {
        setIsBusy(false);
      }
    },
    [activeLayoutId, activePageId]
  );

  const handleEditLayoutFromCanvas = useCallback(
    async (layoutDocId: string) => {
      const target = siteLayouts.find((l) => l.documentId === layoutDocId);
      if (target) {
        await handleSelectLayout(target);
      }
    },
    [siteLayouts, handleSelectLayout]
  );

  const handleUpdatePageSeo = useCallback(
    async (
      nextSeo: PageSeoConfig,
      options?: { slug?: string; path?: string }
    ) => {
      if (!activePage) return;
      const updated: PageRecord = {
        ...activePage,
        seo: nextSeo,
        ...(options?.slug ? { slug: options.slug } : {}),
        ...(options?.path ? { path: options.path } : {}),
      };
      await showcaseBackend.pages.update(updated);
      await reloadSiteRecords();
      await syncShowcaseSiteStateToServer();
      setStatusNote(`Saved SEO for "${activePage.title}"`);
    },
    [activePage, reloadSiteRecords]
  );

  const handleSaveSiteSettings = useCallback(
    async (next: SiteSettings) => {
      await showcaseBackend.siteSettings.save(next);
      await reloadSiteRecords();
      await syncShowcaseSiteStateToServer();
      setStatusNote("Saved Site SEO settings");
    },
    [reloadSiteRecords]
  );

  const handleCreateRedirect = useCallback(
    async (payload: Omit<RedirectRecord, "id" | "createdAt">) => {
      await showcaseBackend.redirects.create(payload);
      await reloadSiteRecords();
      await syncShowcaseSiteStateToServer();
    },
    [reloadSiteRecords]
  );

  const handleToggleRedirect = useCallback(
    async (redirect: RedirectRecord) => {
      await showcaseBackend.redirects.update({
        ...redirect,
        enabled: !redirect.enabled,
      });
      await reloadSiteRecords();
      await syncShowcaseSiteStateToServer();
    },
    [reloadSiteRecords]
  );

  const handleDeleteRedirect = useCallback(
    async (id: string) => {
      await showcaseBackend.redirects.delete({ id });
      await reloadSiteRecords();
      await syncShowcaseSiteStateToServer();
    },
    [reloadSiteRecords]
  );

  const handlePagesChanged = useCallback(async () => {
    await reloadSiteRecords();
    setLayoutRevision((r) => r + 1);
    await syncShowcaseSiteStateToServer();
  }, [reloadSiteRecords]);

  const handleCreatePageDocument = useCallback(
    async (args: {
      title: string;
      kind: PageKind;
      rootComponentId: string;
      systemPageType?: SystemPageType;
    }): Promise<string> => {
      const id = `doc_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;

      if (args.kind === "system") {
        const is404 = args.systemPageType === "404";
        const created = await showcaseBackend.documents.create({
          entry: {
            _id: id,
            _component: args.rootComponentId,
            data: [
              {
                _id: `${id}_err`,
                _component: "ErrorStateSection",
                statusCode: is404 ? "404" : "500",
                heading: is404 ? "Page not found" : "Something went wrong",
                message: is404
                  ? "We couldn't find the page you're looking for in this section."
                  : "An unexpected error occurred while loading this page.",
                primaryCtaLabel: "Back to Home",
                primaryCtaHref: "/site",
                secondaryCtaLabel: "Browse Articles",
                secondaryCtaHref: "/site/posts",
              },
            ],
          },
        });
        return created.id;
      }

      if (args.kind === "dynamic") {
        const created = await showcaseBackend.documents.create({
          entry: {
            _id: id,
            _component: "PostDetailPage",
            data: [
              {
                _id: `${id}_detail`,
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
        });
        return created.id;
      }

      const created = await showcaseBackend.documents.create({
        entry: {
          _id: id,
          _component: args.rootComponentId,
          data: [],
        },
      });
      return created.id;
    },
    []
  );

  const handleCreateLayoutDocument = useCallback(
    async (args: {
      name: string;
      rootComponentId: string;
      scopePath?: string;
    }): Promise<string> => {
      const id = `doc_layout_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const scopeLabel =
        args.scopePath && args.scopePath !== "/" ? args.scopePath : "Site";
      const created = await showcaseBackend.documents.create({
        entry: {
          _id: id,
          _component: args.rootComponentId,
          sections: [
            {
              _id: `${id}_header`,
              _component: "SiteHeader",
              brandName: `${scopeLabel} · Easyblocks`,
              brandHref:
                args.scopePath && args.scopePath !== "/"
                  ? `/site${args.scopePath}`
                  : "/site",
              sticky: true,
              links: [
                { label: "Home", href: "/site" },
                { label: "About", href: "/site/about" },
                { label: "Blog", href: "/site/posts" },
              ],
              ctaLabel: "Open Studio",
              ctaHref: "/studio",
            },
            {
              _id: `${id}_slot`,
              _component: "@easyblocks/page-slot",
              tag: "main",
            },
            {
              _id: `${id}_footer`,
              _component: "SiteFooter",
              brandName: "Easyblocks Demo",
              tagline: `Shared layout wrapping ${args.scopePath ?? "/"}/*`,
              links: [
                { label: "Home", href: "/site" },
                { label: "Blog", href: "/site/posts" },
                { label: "Sitemap", href: "/sitemap.xml" },
              ],
              copyright: "© 2026 Easyblocks Demo",
            },
          ],
        },
      });
      return created.id;
    },
    []
  );

  const handleFlushSave = useCallback(async () => {
    setIsBusy(true);
    setStatusNote("Flushing save…");
    try {
      await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
      if (activeLayoutId) {
        setLayoutRevision((r) => r + 1);
      }
      await syncShowcaseSiteStateToServer();
      const stamp = new Date().toLocaleTimeString();
      setStatusNote(`Saved & synced to SSR at ${stamp}`);
    } finally {
      setIsBusy(false);
    }
  }, [activeLayoutId]);

  const handleResetPage = useCallback(async () => {
    if (isBusy) return;
    setIsBusy(true);
    setStatusNote(`Resetting "${activeDocId}"…`);
    try {
      await resetShowcaseDocument(activeDocId);
      setDocumentRevision((rev) => rev + 1);
      setStatusNote(`Reloaded "${activeDocId}" via documentRevision`);
    } finally {
      setIsBusy(false);
    }
  }, [activeDocId, isBusy]);

  const filteredCategories = useMemo(() => {
    const q = cleanString(paletteQuery).toLowerCase();
    const combinedCatalog = isEditingLayout
      ? [...LAYOUT_PALETTE_ITEMS, ...PALETTE_CATALOG]
      : PALETTE_CATALOG;
    return PALETTE_CATEGORY_ORDER.filter(
      (cat) => isEditingLayout || cat !== "Header & Footer"
    )
      .map((category) => ({
        category,
        items: combinedCatalog.filter((item) => {
          if (item.category !== category) return false;
          if (!q) return true;
          return (
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [paletteQuery, isEditingLayout]);

  const activeSectionIndex = useMemo(() => {
    if (focussedField.length === 0) return -1;
    const regex =
      rootCollectionField === "sections" ? /^sections\.(\d+)/ : /^data\.(\d+)/;
    const match = regex.exec(focussedField[0]);
    return match ? Number(match[1]) : -1;
  }, [focussedField, rootCollectionField]);

  return (
    <div className="eb-studio-shell">
      <div className="eb-studio-bar">
        <div className="eb-studio-group">
          <Link href="/" className="eb-studio-back" title="Back to Overview">
            <ArrowLeft size={13} />
            <span>Back</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setLeftPanelOpen((open) => {
                const next = !open;
                if (next) {
                  const latest = (window as WindowWithBridge)
                    .__easyblocksCanvasBridge?.current;
                  if (latest) {
                    const nextSections = Array.isArray(latest.formValues?.data)
                      ? latest.formValues.data
                      : Array.isArray((latest.formValues as any)?.sections)
                      ? ((latest.formValues as any)
                          .sections as NoCodeComponentEntry[])
                      : [];
                    const nextFocus = Array.isArray(latest.focussedField)
                      ? latest.focussedField
                      : [];
                    lastFormValuesRef.current = latest.formValues ?? null;
                    setSections(nextSections);
                    setFocussedField(nextFocus);
                  }
                }
                return next;
              });
            }}
            className="eb-studio-btn"
            title={
              isLeftPanelOpen
                ? "Hide Components & Layers panel"
                : "Show Components & Layers panel"
            }
          >
            {isLeftPanelOpen ? (
              <PanelLeftClose size={13} />
            ) : (
              <PanelLeftOpen size={13} />
            )}
            <span>Library</span>
          </button>

          <div
            className="eb-studio-pills"
            role="group"
            aria-label="Switch active document without reloading canvas"
          >
            {SHOWCASE_PAGES.map((page) => {
              const shortLabel =
                page.id === "home"
                  ? "Nooma"
                  : page.id === "sections"
                  ? "Sections"
                  : page.id === "blank"
                  ? "Simple"
                  : page.id === "product"
                  ? "Product"
                  : page.id === "arrays"
                  ? "Arrays"
                  : page.id === "external-data"
                  ? "External"
                  : page.title;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => handleSwitchPage(page.id)}
                  disabled={isBusy}
                  title={page.title}
                  className={`eb-studio-pill${
                    activeDocId === page.id ? " is-active" : ""
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="eb-studio-group">
          <div
            className="eb-studio-pills"
            role="group"
            aria-label="Editor theme"
          >
            <button
              type="button"
              onClick={() => setTheme("studio")}
              className={`eb-studio-pill${
                theme === "studio" ? " is-active" : ""
              }`}
              title="Dot-grid Studio stage backdrop"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => setTheme("classic")}
              className={`eb-studio-pill${
                theme === "classic" ? " is-active" : ""
              }`}
              title="Classic Easyblocks grey stage"
            >
              Classic
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetPage}
            disabled={isBusy}
            className="eb-studio-btn"
            title="Reset active document in IndexedDB & bump documentRevision"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleFlushSave}
            disabled={isBusy}
            className="eb-studio-btn"
            title="Call window.editorWindowAPI.flushSave()"
          >
            <Save size={12} />
            <span>Save</span>
          </button>
        </div>

        <div className="eb-studio-group">
          <span
            className="eb-studio-telemetry"
            data-testid="iframe-load-counter"
            title="Increments only when the #shopstory-canvas iframe actually reloads"
          >
            <Activity size={12} />
            <span>Iframe loads: {iframeLoads}</span>
          </span>

          <span
            className="eb-studio-telemetry"
            data-testid="bridge-frame-counter"
            title="Live updates delivered over window.__easyblocksCanvasBridge"
          >
            <Palette size={12} />
            <span ref={bridgeCountRef}>Bridge frames: 0</span>
          </span>

          <span
            className="eb-studio-status"
            title={`${isModified ? "Modified · " : "Clean · "}${statusNote}`}
          >
            {isModified ? "Modified · " : "Clean · "}
            {statusNote}
          </span>

          {activeLayoutForEditing ? (
            <div
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <span
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "4px 8px",
                  borderRadius: 6,
                  background: "#f3e8ff",
                  color: "#7e22ce",
                  border: "1px solid #e9d5ff",
                  whiteSpace: "nowrap",
                }}
              >
                {activeLayoutForEditing.scopePath &&
                activeLayoutForEditing.scopePath !== "/"
                  ? `app${activeLayoutForEditing.scopePath}/layout`
                  : "app/layout"}
              </span>
              <button
                type="button"
                onClick={() => {
                  const targetPage =
                    sitePages.find(
                      (p) => p.id === lastEditedPageIdRef.current
                    ) ??
                    sitePages.find((p) => p.path === "/") ??
                    sitePages[0];
                  if (targetPage) {
                    void handleSelectSitePage(targetPage);
                  }
                }}
                className="eb-studio-btn is-primary"
                title="Finish editing layout and return to your page"
              >
                <ArrowLeft size={12} />
                <span>Back to Page</span>
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setSeoPanelOpen((open) => !open)}
            disabled={!activePage}
            className={`eb-studio-btn${isSeoPanelOpen ? " is-primary" : ""}`}
            title="Search & Social Preview (Google readiness)"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            {liveSeoScore ? (
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "999px",
                  background:
                    liveSeoScore.score >= 85
                      ? "#10b981"
                      : liveSeoScore.score >= 65
                      ? "#f59e0b"
                      : "#ef4444",
                }}
              />
            ) : (
              <Search size={12} />
            )}
            <span>{liveSeoScore ? `SEO · ${liveSeoScore.score}` : "SEO"}</span>
          </button>

          <button
            type="button"
            onClick={() => setSiteSeoModalOpen(true)}
            className="eb-studio-btn"
            title="Site SEO Defaults, Robots.txt & Redirects"
          >
            <Settings size={12} />
            <span>Site</span>
          </button>

          <a
            href={activeLivePath}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              void Promise.resolve(
                (window as WindowWithBridge).editorWindowAPI?.flushSave?.()
              ).then(() => syncShowcaseSiteStateToServer());
            }}
            className="eb-studio-btn"
            title={`Open live SSR route: ${activeLivePath}`}
          >
            <ExternalLink size={12} />
            <span>Live SSR</span>
          </a>

          <Link
            href={`/preview?doc=${encodeURIComponent(activeDocId)}`}
            onClick={() => {
              void (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
            }}
            className="eb-studio-btn is-primary"
          >
            <Eye size={13} />
            <span>Preview</span>
          </Link>
        </div>
      </div>

      <div className="eb-studio-body">
        {isLeftPanelOpen ? (
          <aside
            className="eb-left-drawer"
            aria-label="Drag and drop components and page layers"
          >
            <div className="eb-left-tabs">
              <button
                type="button"
                onClick={() => setLeftTab("pages")}
                className={`eb-left-tab${
                  leftTab === "pages" ? " is-active" : ""
                }`}
              >
                <FileText size={13} />
                <span>Pages ({sitePages.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab("components")}
                className={`eb-left-tab${
                  leftTab === "components" ? " is-active" : ""
                }`}
              >
                <LayoutGrid size={13} />
                <span>Blocks</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab("layers")}
                className={`eb-left-tab${
                  leftTab === "layers" ? " is-active" : ""
                }`}
              >
                <Layers size={13} />
                <span>Layers ({sections.length})</span>
              </button>
            </div>

            {leftTab === "pages" ? (
              <div className="eb-left-pane" style={{ overflowY: "auto" }}>
                <SitePagesPanel
                  backend={showcaseBackend}
                  pages={sitePages}
                  layouts={siteLayouts}
                  siteSettings={siteSettings}
                  activePageId={activePageId}
                  activeLayoutId={activeLayoutId}
                  seoScoreByPageId={seoScoreByPageId}
                  collections={{ posts: postsCollection }}
                  defaultPageRootComponent="StandardPage"
                  defaultLayoutRootComponent="SiteLayout"
                  onSelectPage={handleSelectSitePage}
                  onSelectLayout={handleSelectLayout}
                  onOpenPageSeo={(page) => {
                    void handleSelectSitePage(page);
                    setSeoPanelOpen(true);
                  }}
                  onOpenSiteSeo={() => setSiteSeoModalOpen(true)}
                  onPagesChanged={handlePagesChanged}
                  onCreatePageDocument={handleCreatePageDocument}
                  onCreateLayoutDocument={handleCreateLayoutDocument}
                />
              </div>
            ) : leftTab === "components" ? (
              <div className="eb-left-pane">
                <div className="eb-palette-search">
                  <Search size={13} />
                  <input
                    type="search"
                    value={paletteQuery}
                    onChange={(e) => setPaletteQuery(e.target.value)}
                    placeholder="Filter sections to drag…"
                    aria-label="Filter components"
                  />
                </div>

                <div className="eb-palette-hint">
                  <Sparkles size={12} />
                  <span>
                    Drag any section onto the canvas, click <strong>+</strong>,
                    or drag cards & FAQs inside the iframe.
                  </span>
                </div>

                <div className="eb-palette-scroll">
                  {filteredCategories.map((group) => (
                    <div key={group.category} className="eb-palette-group">
                      <div className="eb-palette-group-title">
                        {group.category}
                      </div>
                      <div className="eb-palette-cards">
                        {group.items.map((item) => (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingTemplate(item);
                              e.dataTransfer.effectAllowed = "copy";
                              e.dataTransfer.setData("text/plain", item.id);
                            }}
                            onDragEnd={() => {
                              setDraggingTemplate(null);
                            }}
                            className={`eb-palette-card${
                              draggingTemplate?.id === item.id
                                ? " is-dragging"
                                : ""
                            }`}
                          >
                            <div className="eb-palette-thumb-wrap">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.thumbnail}
                                alt=""
                                draggable={false}
                                className="eb-palette-thumb"
                              />
                              <span
                                className="eb-palette-grip"
                                title="Drag onto canvas"
                              >
                                <GripVertical size={12} />
                              </span>
                            </div>
                            <div className="eb-palette-meta">
                              <div className="eb-palette-title-row">
                                <strong>{item.label}</strong>
                                {item.badge ? (
                                  <span className="eb-palette-badge">
                                    {item.badge}
                                  </span>
                                ) : null}
                              </div>
                              <p>{item.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => insertPaletteTemplate(item)}
                              className="eb-palette-add"
                              title={`Append ${item.label} to page`}
                              aria-label={`Add ${item.label}`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="eb-left-footer">
                  <button
                    type="button"
                    onClick={handleOpenPickerModal}
                    className="eb-picker-modal-btn"
                  >
                    <LayoutGrid size={13} />
                    <span>Open Native Section Picker Modal</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="eb-left-pane">
                <div className="eb-palette-hint">
                  <GripVertical size={12} />
                  <span>
                    Drag rows to reorder page sections cleanly, or click a layer
                    to edit it in the right inspector.
                  </span>
                </div>

                <div className="eb-palette-scroll">
                  {sections.length === 0 ? (
                    <div className="eb-layers-empty">
                      No sections on this page yet. Switch to Components and
                      drag one onto the canvas.
                    </div>
                  ) : (
                    <div className="eb-layers-list">
                      {sections.map((sec, idx) => {
                        const isSelected = activeSectionIndex === idx;
                        const nestedBadge = getNestedCountLabel(sec);
                        return (
                          <div
                            key={sec._id || idx}
                            draggable
                            onDragStart={(e) => {
                              setDraggingLayerIndex(idx);
                              setDropLayerIndex(idx);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", String(idx));
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (dropLayerIndex !== idx) {
                                setDropLayerIndex(idx);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (
                                draggingLayerIndex !== null &&
                                draggingLayerIndex !== idx
                              ) {
                                handleMoveSection(draggingLayerIndex, idx);
                              }
                              setDraggingLayerIndex(null);
                              setDropLayerIndex(null);
                            }}
                            onDragEnd={() => {
                              setDraggingLayerIndex(null);
                              setDropLayerIndex(null);
                            }}
                            onClick={() => handleFocusSection(idx)}
                            className={`eb-layer-row${
                              isSelected ? " is-selected" : ""
                            }${
                              dropLayerIndex === idx ? " is-drop-target" : ""
                            }`}
                          >
                            <GripVertical size={13} className="eb-layer-grip" />
                            <div className="eb-layer-info">
                              <span className="eb-layer-name">
                                {idx + 1}. {getDefinitionLabel(sec._component)}
                              </span>
                              {nestedBadge ? (
                                <span className="eb-layer-badge">
                                  {nestedBadge}
                                </span>
                              ) : null}
                            </div>

                            <div
                              className="eb-layer-actions"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSection(idx, idx - 1)}
                                title="Move up"
                                aria-label="Move section up"
                              >
                                <ArrowUp size={11} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === sections.length - 1}
                                onClick={() => handleMoveSection(idx, idx + 1)}
                                title="Move down"
                                aria-label="Move section down"
                              >
                                <ArrowDown size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateSection(idx)}
                                title="Duplicate"
                                aria-label="Duplicate section"
                              >
                                <CopyPlus size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSection(idx)}
                                title="Remove"
                                aria-label="Remove section"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        ) : null}

        <div
          className="eb-studio-mount"
          ref={mountRef}
          style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
          onDragOver={(e) => {
            if (!draggingTemplate) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
          }}
          onDrop={(e) => {
            if (!draggingTemplate) return;
            e.preventDefault();
            insertPaletteTemplateRef.current(
              draggingTemplate,
              sectionsLengthRef.current
            );
            setDraggingTemplate(null);
          }}
        >
          {ready && activePage?.kind === "dynamic" && activeCollection ? (
            <DynamicPreviewBar
              page={activePage}
              collection={activeCollection}
              selectedItemId={selectedDynamicItem?.id ?? null}
              onSelectItem={setSelectedDynamicItem}
              basePath="/site"
            />
          ) : null}

          <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
            {ready ? (
              <EasyblocksEditor
                config={easyblocksConfig}
                components={easyblocksComponents}
                widgets={easyblocksWidgets}
                externalData={effectiveExternalData}
                onExternalDataChange={handleExternalDataChange}
                documentId={activeDocId}
                documentRevision={documentRevision}
                layoutDocumentId={effectivePreviewLayout?.documentId ?? null}
                layoutRevision={layoutRevision}
                layoutName={
                  activeLayoutForEditing
                    ? null
                    : effectivePreviewLayout?.name ?? null
                }
                onEditLayout={(layoutDocId) => {
                  void handleEditLayoutFromCanvas(layoutDocId);
                }}
                heightMode="container"
                theme={theme}
                canvasURL="/canvas"
                readOnly={false}
              />
            ) : (
              <div className="eb-studio-loading">
                Seeding IndexedDB documents & site pages…
              </div>
            )}
          </div>
        </div>

        {isSeoPanelOpen && activePage && siteSettings ? (
          <aside
            aria-label="Page SEO Auditor and Meta Editor"
            style={{
              width: 380,
              flexShrink: 0,
              borderLeft: "1px solid #e2e8f0",
              background: "#ffffff",
              overflowY: "auto",
            }}
          >
            <PageSeoPanel
              page={activePage}
              siteSettings={siteSettings}
              allPages={sitePages}
              entry={liveFormValues}
              externalData={effectiveExternalData}
              dynamicItem={selectedDynamicItem}
              locale="en-US"
              basePath="/site"
              onUpdateSeo={handleUpdatePageSeo}
              onFocusPath={(path) => {
                (
                  window as WindowWithBridge
                ).editorWindowAPI?.editorContext?.setFocussedField?.([path]);
              }}
              onClose={() => setSeoPanelOpen(false)}
            />
          </aside>
        ) : null}

        {siteSettings ? (
          <SiteSeoModal
            isOpen={isSiteSeoModalOpen}
            siteSettings={siteSettings}
            redirects={siteRedirects}
            onClose={() => setSiteSeoModalOpen(false)}
            onSaveSiteSettings={handleSaveSiteSettings}
            onCreateRedirect={handleCreateRedirect}
            onToggleRedirect={handleToggleRedirect}
            onDeleteRedirect={handleDeleteRedirect}
          />
        ) : null}
      </div>
    </div>
  );
}
