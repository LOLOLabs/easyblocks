"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EasyblocksEditor } from "@lololabs/easyblocks-editor";
import type {
  ExternalData,
  NoCodeComponentEntry,
} from "@lololabs/easyblocks-core";
import { cleanString } from "@lololabs/easyblocks-utils";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CopyPlus,
  Eye,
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
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ensureShowcaseDocumentsSeeded,
  resetShowcaseDocument,
} from "@/easyblocks/backend";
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

const PALETTE_CATEGORY_ORDER: PaletteCategory[] = [
  "Banners",
  "Grids & Sliders",
  "Two Cards",
  "Basic & Custom",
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
    indicator.style.background = "#2296fe";
    indicator.style.boxShadow =
      "0 0 0 1px rgba(255,255,255,0.85), 0 0 8px rgba(34,150,254,0.45)";
    indicator.style.pointerEvents = "none";
    indicator.style.zIndex = "999999";
    indicator.style.display = "none";
    doc.body.appendChild(indicator);
  }
  return indicator;
}

function resolveCanvasDropTarget(
  doc: Document,
  win: Window,
  clientY: number,
  sectionCount: number
): { index: number; indicatorTop: number } {
  const wrapperNodes = Array.from(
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

  if (wrapperNodes.length === 0) {
    return { index: 0, indicatorTop: 12 };
  }

  for (const item of wrapperNodes) {
    const rect = item.el.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      return {
        index: item.index,
        indicatorTop: Math.max(2, Math.min(win.innerHeight - 4, rect.top)),
      };
    }
  }

  const lastRect =
    wrapperNodes[wrapperNodes.length - 1].el.getBoundingClientRect();
  return {
    index: sectionCount,
    indicatorTop: Math.max(2, Math.min(win.innerHeight - 4, lastRect.bottom)),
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
    : "home";

  const [ready, setReady] = useState(false);
  const [activeDocId, setActiveDocId] = useState(initialDoc);
  const [documentRevision, setDocumentRevision] = useState(1);
  const [theme, setTheme] = useState<"studio" | "classic">("classic");
  const [iframeLoads, setIframeLoads] = useState(0);
  const [statusNote, setStatusNote] = useState<string>("Ready");
  const [isBusy, setIsBusy] = useState(false);

  const [isLeftPanelOpen, setLeftPanelOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<"components" | "layers">("components");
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

  useEffect(() => {
    let active = true;
    ensureShowcaseDocumentsSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error("Failed to seed showcase documents:", err);
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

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
          : [];
        setSections(nextSections);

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

  const insertPaletteTemplate = useCallback(
    (item: PaletteCatalogItem, targetIndex?: number) => {
      const editorCtx = (window as WindowWithBridge).editorWindowAPI
        ?.editorContext;
      if (!editorCtx?.actions?.insertItem) {
        setStatusNote("Waiting for editor context…");
        return;
      }

      const index =
        typeof targetIndex === "number" ? targetIndex : sections.length;
      const blockCopy = clonePaletteEntryFresh(item.entry);

      editorCtx.actions.insertItem({
        name: "data",
        index,
        block: blockCopy,
      });

      setStatusNote(`Inserted "${item.label}" at position ${index + 1}`);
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
        sectionsLengthRef.current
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
      const { index } = resolveCanvasDropTarget(
        doc!,
        win!,
        e.clientY,
        sectionsLengthRef.current
      );
      removeIndicator();
      insertPaletteTemplateRef.current(draggingTemplate, index);
      setDraggingTemplate(null);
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
    const chosen = await editorCtx.actions.openComponentPicker({
      path: "data",
    });
    if (chosen) {
      editorCtx.actions.insertItem({
        name: "data",
        index: sections.length,
        block: chosen,
      });
      setStatusNote(`Inserted "${chosen._component}" via Section Picker`);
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

    editorCtx.actions.runChange(() => {
      editorCtx.form?.mutators?.move?.("data", fromIdx, toIdx);
      return [`data.${toIdx}`];
    });
    setStatusNote(`Moved section ${fromIdx + 1} → ${toIdx + 1}`);
  }, []);

  const handleFocusSection = useCallback((index: number) => {
    (
      window as WindowWithBridge
    ).editorWindowAPI?.editorContext?.setFocussedField?.([`data.${index}`]);
  }, []);

  const handleDuplicateSection = useCallback((index: number) => {
    const actions = (window as WindowWithBridge).editorWindowAPI?.editorContext
      ?.actions;
    actions?.duplicateItems?.([`data.${index}`]);
    setStatusNote(`Duplicated section ${index + 1}`);
  }, []);

  const handleDeleteSection = useCallback((index: number) => {
    const actions = (window as WindowWithBridge).editorWindowAPI?.editorContext
      ?.actions;
    actions?.removeItems?.([`data.${index}`]);
    setStatusNote(`Removed section ${index + 1}`);
  }, []);

  const handleSwitchPage = useCallback(
    async (nextDocId: string) => {
      if (nextDocId === activeDocId || isBusy) return;
      setIsBusy(true);
      setStatusNote(`Flushing before switching to ${nextDocId}…`);
      try {
        await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
        setActiveDocId(nextDocId);
        setStatusNote(`Switched to "${nextDocId}" (0 iframe reloads)`);
      } finally {
        setIsBusy(false);
      }
    },
    [activeDocId, isBusy]
  );

  const handleFlushSave = useCallback(async () => {
    setIsBusy(true);
    setStatusNote("Flushing save…");
    try {
      await (window as WindowWithBridge).editorWindowAPI?.flushSave?.();
      const stamp = new Date().toLocaleTimeString();
      setStatusNote(`Saved at ${stamp}`);
    } finally {
      setIsBusy(false);
    }
  }, []);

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
    return PALETTE_CATEGORY_ORDER.map((category) => ({
      category,
      items: PALETTE_CATALOG.filter((item) => {
        if (item.category !== category) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }),
    })).filter((group) => group.items.length > 0);
  }, [paletteQuery]);

  const activeSectionIndex = useMemo(() => {
    if (focussedField.length === 0) return -1;
    const match = /^data\.(\d+)/.exec(focussedField[0]);
    return match ? Number(match[1]) : -1;
  }, [focussedField]);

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
                onClick={() => setLeftTab("components")}
                className={`eb-left-tab${
                  leftTab === "components" ? " is-active" : ""
                }`}
              >
                <LayoutGrid size={13} />
                <span>Components ({PALETTE_CATALOG.length})</span>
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

            {leftTab === "components" ? (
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
          {ready ? (
            <EasyblocksEditor
              config={easyblocksConfig}
              components={easyblocksComponents}
              widgets={easyblocksWidgets}
              externalData={externalData}
              onExternalDataChange={handleExternalDataChange}
              documentId={activeDocId}
              documentRevision={documentRevision}
              heightMode="container"
              theme={theme}
              canvasURL="/canvas"
              readOnly={false}
            />
          ) : (
            <div className="eb-studio-loading">
              Seeding IndexedDB documents…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
