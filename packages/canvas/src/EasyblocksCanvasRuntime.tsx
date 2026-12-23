import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  DndContext,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  type CollisionDetection,
  type DragCancelEvent,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import {
  Easyblocks,
  PageSlotProvider,
  type NoCodeComponentEntry,
} from "@lololabs/easyblocks-core";
import {
  EasyblocksCanvasProvider,
  EasyblocksMetadataProvider,
  RichTextEditor,
  TextEditor,
  configTraverse,
  itemMoved,
  useEasyblocksCanvasSelector,
  useEasyblocksCanvasStore,
} from "@lololabs/easyblocks-core/_internals";
import { EditableComponentBuilder, TypePlaceholder } from "./BlocksControls";
import { CanvasRuntimeStore, RuntimeStoreContext } from "./CanvasRuntimeStore";
import { CANVAS_GLOBAL_STYLES } from "./canvasStyles";
import { useCanvasKeyboardShortcuts } from "./useCanvasKeyboardShortcuts";

export interface EasyblocksCanvasRuntimeProps {
  components: Record<string, React.ComponentType<any>>;
  loadingFallback?: React.ReactNode;
}

function ifValidPlacement(
  value: string | undefined
): "before" | "after" | undefined {
  if (value === "before" || value === "after") {
    return value;
  }
  return undefined;
}

const customCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) return pointerCollisions;
  return rectIntersection(args);
};

function getSortableItems(
  formValues: NoCodeComponentEntry,
  definitions: any
): string[] {
  const sortableItems: string[] = [];
  if (!definitions?.components?.length) return sortableItems;
  try {
    configTraverse(
      formValues,
      { definitions } as any,
      ({ value, schemaProp, config }) => {
        if (
          schemaProp.type === "component-collection" &&
          Array.isArray(value)
        ) {
          if (value.length === 0) {
            if (config?._id) {
              sortableItems.push(`placeholder.${config._id}`);
            }
            return;
          }
          const firstId = value[0]?._id;
          if (firstId) {
            sortableItems.push(`${firstId}.before`);
          }
          for (let i = 0; i < value.length; i++) {
            const itemId = value[i]?._id;
            if (itemId) {
              sortableItems.push(itemId);
            }
          }
          const lastId = value[value.length - 1]?._id;
          if (lastId) {
            sortableItems.push(`${lastId}.after`);
          }
        }
      }
    );
  } catch {
    return [];
  }
  return sortableItems;
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

const subscribeNoop = () => () => {};
const getIsInIframe = () =>
  typeof window !== "undefined" && window.self !== window.top;
const getIsInIframeServer = () => false;

function EasyblocksCanvasInner({
  loadingFallback,
}: {
  loadingFallback?: React.ReactNode;
}) {
  const canvasStore = useEasyblocksCanvasStore();
  const store = useMemo(() => new CanvasRuntimeStore(), []);

  // Subscribe ONLY to structural/content fields — explicitly excluding focussedField
  // so clicking blocks NEVER re-renders EasyblocksCanvasInner, DndContext, or Easyblocks!
  const canvasSlice = useEasyblocksCanvasSelector(
    (state: any) => {
      if (!state) return null;
      const ctxDefs = state.definitions;
      const effectiveDefs =
        ctxDefs &&
        Array.isArray(ctxDefs.components) &&
        ctxDefs.components.length > 0
          ? ctxDefs
          : state.meta?.vars?.definitions ?? { components: [] };
      return {
        compiled: state.compiled,
        meta: state.meta,
        externalData: state.externalData,
        layoutCompiled: state.layoutCompiled ?? null,
        layoutMeta: state.layoutMeta ?? null,
        layoutExternalData: state.layoutExternalData,
        layoutName: state.layoutName ?? null,
        layoutId: state.layoutId ?? null,
        components: state.components,
        isEditing: state.isEditing,
        definitions: effectiveDefs,
        formValues: state.formValues,
        disableShortcuts: Boolean(state.disableShortcuts),
      };
    },
    (a, b) => {
      if (a === b) return true;
      if (!a || !b) return false;
      return (
        a.compiled === b.compiled &&
        a.meta === b.meta &&
        a.externalData === b.externalData &&
        a.layoutCompiled === b.layoutCompiled &&
        a.layoutMeta === b.layoutMeta &&
        a.layoutExternalData === b.layoutExternalData &&
        a.layoutName === b.layoutName &&
        a.layoutId === b.layoutId &&
        a.components === b.components &&
        a.isEditing === b.isEditing &&
        a.definitions === b.definitions &&
        a.formValues === b.formValues &&
        a.disableShortcuts === b.disableShortcuts
      );
    }
  );

  // Push every canvasStore snapshot (including focussedField) directly into CanvasRuntimeStore
  // without re-rendering this root component.
  useEffect(() => {
    if (!canvasStore) return;
    const syncStore = () => {
      const state: any = canvasStore.getSnapshot();
      if (!state) return;
      const ctxDefs = state.definitions;
      const effectiveDefs =
        ctxDefs &&
        Array.isArray(ctxDefs.components) &&
        ctxDefs.components.length > 0
          ? ctxDefs
          : state.meta?.vars?.definitions ?? { components: [] };
      store.update({
        focussedField: state.focussedField ?? [],
        formValues: state.formValues,
        definitions: effectiveDefs,
      });
    };
    syncStore();
    return canvasStore.subscribe(syncStore);
  }, [canvasStore, store]);

  const enabled = useSyncExternalStore(
    subscribeNoop,
    getIsInIframe,
    getIsInIframeServer
  );

  useEffect(() => {
    if (window.self !== window.top) {
      window.parent.postMessage(
        { type: "@easyblocks-editor/canvas-loaded" },
        "*"
      );
    }
  }, []);

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 10 },
  });
  const sensors = useMemo(() => [mouseSensor], [mouseSensor]);

  useCanvasKeyboardShortcuts(store, Boolean(canvasSlice?.disableShortcuts));

  const formValues = canvasSlice?.formValues;
  const effectiveDefinitions = canvasSlice?.definitions;

  const prevSortableItemsRef = useRef<string[]>([]);
  const sortableItems = useMemo(() => {
    if (!formValues || !effectiveDefinitions) {
      return prevSortableItemsRef.current;
    }
    const next = getSortableItems(formValues, effectiveDefinitions);
    if (areStringArraysEqual(prevSortableItemsRef.current, next)) {
      return prevSortableItemsRef.current;
    }
    prevSortableItemsRef.current = next;
    return next;
  }, [formValues, effectiveDefinitions]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    document.documentElement.style.cursor = "grabbing";
    void event;
    window.parent.postMessage(
      { type: "@easyblocks-editor/focus", payload: { target: [] } },
      "*"
    );
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    document.documentElement.style.cursor = "";
    const activePath = event.active?.data?.current?.path as string | undefined;
    if (!activePath) return;

    if (event.over) {
      const overPath = event.over?.data?.current?.path as string | undefined;
      if (
        event.over.id === event.active.id ||
        !overPath ||
        activePath === overPath ||
        overPath.startsWith(`${activePath}.`)
      ) {
        window.parent.postMessage(
          { type: "@easyblocks-editor/focus", payload: { target: activePath } },
          "*"
        );
      } else {
        const placement = ifValidPlacement(
          event.over.id.toString().split(".")[1]
        );
        const movedEvent = itemMoved({
          fromPath: activePath,
          toPath: overPath,
          placement,
        });
        requestAnimationFrame(() => {
          window.parent.postMessage(movedEvent, "*");
        });
      }
    } else {
      window.parent.postMessage(
        { type: "@easyblocks-editor/focus", payload: { target: activePath } },
        "*"
      );
    }
  }, []);

  const handleDragCancel = useCallback((event: DragCancelEvent) => {
    document.documentElement.style.cursor = "";
    const activePath = event.active?.data?.current?.path as string | undefined;
    if (activePath) {
      window.parent.postMessage(
        { type: "@easyblocks-editor/focus", payload: { target: activePath } },
        "*"
      );
    }
  }, []);

  const meta = canvasSlice?.meta;
  const compiled = canvasSlice?.compiled;
  const renderableDocument = useMemo(
    () => (compiled && meta ? { renderableContent: compiled, meta } : null),
    [compiled, meta]
  );

  const layoutCompiled = canvasSlice?.layoutCompiled;
  const layoutMeta = canvasSlice?.layoutMeta;
  const layoutRenderableDocument = useMemo(
    () =>
      layoutCompiled && layoutMeta
        ? { renderableContent: layoutCompiled, meta: layoutMeta }
        : null,
    [layoutCompiled, layoutMeta]
  );

  if (!enabled || !canvasSlice || !renderableDocument) {
    if (loadingFallback !== undefined) {
      return <>{loadingFallback}</>;
    }
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "13px",
          color: "#64748b",
        }}
      >
        Loading canvas...
      </div>
    );
  }

  const {
    externalData,
    layoutExternalData,
    layoutName,
    layoutId,
    components,
    isEditing,
  } = canvasSlice;

  const pageNode = isEditing ? (
    <div style={{ minHeight: layoutRenderableDocument ? "180px" : "100vh" }}>
      <style dangerouslySetInnerHTML={{ __html: CANVAS_GLOBAL_STYLES }} />
      <DndContext
        sensors={sensors}
        collisionDetection={customCollisionDetection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={sortableItems}>
          <Easyblocks
            renderableDocument={renderableDocument}
            externalData={externalData}
            components={components}
          />
        </SortableContext>
      </DndContext>
    </div>
  ) : (
    <Easyblocks
      renderableDocument={renderableDocument}
      externalData={externalData}
      components={components}
    />
  );

  return (
    <RuntimeStoreContext.Provider value={store}>
      <EasyblocksMetadataProvider meta={meta}>
        <div
          onClick={() => {
            if (isEditing) {
              window.parent.postMessage(
                { type: "@easyblocks-editor/focus", payload: { target: [] } },
                "*"
              );
            }
          }}
        >
          {layoutRenderableDocument ? (
            <>
              {isEditing && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    position: "fixed",
                    top: 10,
                    right: 10,
                    zIndex: 9999,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "4px 6px 4px 10px",
                    borderRadius: "9999px",
                    background: "rgba(15, 23, 42, 0.86)",
                    color: "#f8fafc",
                    fontFamily:
                      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                    fontSize: "11px",
                    lineHeight: 1.2,
                    boxShadow: "0 4px 12px rgba(15, 23, 42, 0.18)",
                    backdropFilter: "blur(6px)",
                    border: "1px solid rgba(255, 255, 255, 0.14)",
                  }}
                >
                  <span
                    style={{
                      maxWidth: "200px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      fontWeight: 500,
                    }}
                  >
                    Layout: {layoutName ?? "Default Layout"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.parent.postMessage(
                        {
                          type: "@easyblocks-editor/edit-layout",
                          payload: { layoutId },
                        },
                        "*"
                      );
                    }}
                    style={{
                      appearance: "none",
                      border: "1px solid rgba(255, 255, 255, 0.22)",
                      background: "rgba(255, 255, 255, 0.12)",
                      color: "#ffffff",
                      borderRadius: "9999px",
                      padding: "3px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      lineHeight: 1.2,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Edit Layout
                  </button>
                </div>
              )}
              <PageSlotProvider value={pageNode}>
                <Easyblocks
                  renderableDocument={layoutRenderableDocument}
                  externalData={layoutExternalData}
                  components={components}
                />
              </PageSlotProvider>
            </>
          ) : (
            pageNode
          )}
        </div>
      </EasyblocksMetadataProvider>
    </RuntimeStoreContext.Provider>
  );
}

/**
 * Lightweight standalone canvas runtime for the Easyblocks iframe route.
 * Zero dependency on `@lololabs/easyblocks-editor`, `styled-components`, or `final-form`.
 */
export function EasyblocksCanvasRuntime({
  components,
  loadingFallback,
}: EasyblocksCanvasRuntimeProps) {
  const mergedComponents = useMemo(
    () => ({
      ...components,
      "@easyblocks/rich-text.editor": RichTextEditor,
      "@easyblocks/text.editor": TextEditor,
      "EditableComponentBuilder.editor": EditableComponentBuilder,
      Placeholder: TypePlaceholder,
    }),
    [components]
  );

  return (
    <EasyblocksCanvasProvider components={mergedComponents} useStoreOnly={true}>
      <EasyblocksCanvasInner loadingFallback={loadingFallback} />
    </EasyblocksCanvasProvider>
  );
}
