import React, {
  Fragment,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useDndContext } from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { PlaceholderAppearance } from "@lololabs/easyblocks-core";
import {
  ComponentBuilder,
  parsePath,
  useEasyblocksMetadata,
  type ComponentBuilderProps,
} from "@lololabs/easyblocks-core/_internals";
import { RuntimeStoreContext, useBlockFocusFlags } from "./CanvasRuntimeStore";
import { getStaticCanvasClasses } from "./canvasStyles";
import { useUpdateFramePosition } from "./useUpdateFramePosition";

function toArray<T>(val: T | T[] | undefined): T[] {
  if (val === undefined) return [];
  return Array.isArray(val) ? val : [val];
}

function isPathsParentEqual(path1: string, path2: string): boolean {
  const parts1 = path1.split(".");
  const parts2 = path2.split(".");
  return parts1.slice(0, -1).join(".") === parts2.slice(0, -1).join(".");
}

const DroppablePlaceholder = memo(function DroppablePlaceholder({
  id,
  direction,
  path,
  position,
}: {
  id: string;
  direction: string;
  path: string;
  position: "before" | "after";
}) {
  const meta = useEasyblocksMetadata();
  const classes = getStaticCanvasClasses(meta.stitches);

  const { isOver, activeIndex, index, setNodeRef, attributes, listeners } =
    useSortable({
      id: `${id}.${position}`,
      data: { path },
      disabled: { draggable: true, droppable: false },
    });
  const isInsertingBefore = activeIndex > index;

  return (
    <div
      data-draggable-over={isOver}
      data-direction={direction}
      data-position={position}
      data-insert-pos={isInsertingBefore ? "before" : "after"}
      className={classes.dropPlaceholderClassName}
      ref={setNodeRef}
      {...attributes}
      {...listeners}
    />
  );
});

function getParentPathInfo(path: string): {
  parentPath: string;
  parentFieldName: string;
} {
  const parts = path.split(".");
  if (parts.length < 2) {
    return { parentPath: "", parentFieldName: parts[0] ?? "" };
  }
  const lastPart = parts[parts.length - 1];
  const isIndexed = /^\d+$/.test(lastPart);
  if (isIndexed) {
    return {
      parentFieldName: parts[parts.length - 2] ?? "",
      parentPath: parts.slice(0, -2).join("."),
    };
  }
  return {
    parentFieldName: lastPart,
    parentPath: parts.slice(0, -1).join("."),
  };
}

function getAtPath(obj: any, path: string): any {
  if (!path) return obj;
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    if (cur == null) return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

const BlocksControls = memo(function BlocksControls({
  children,
  path,
  disabled,
  direction,
  id,
  index,
  length,
}: {
  children: React.ReactNode;
  path: string;
  disabled?: boolean;
  direction: "horizontal" | "vertical";
  id: string;
  index: number;
  length: number;
}) {
  const store = useContext(RuntimeStoreContext);
  const meta = useEasyblocksMetadata();
  const dndContext = useDndContext();
  const [node, setNode] = useState<HTMLElement | null>(null);

  const {
    isActive,
    isChildComponentActive,
    isAncestorComponentActive,
    isSiblingComponentActive,
    isMultiSelection,
  } = useBlockFocusFlags(path);

  useUpdateFramePosition(node, Boolean(disabled) || !isActive);

  const formValues = store?.snapshot.formValues;
  const { parentPath, parentFieldName } = useMemo(
    () => getParentPathInfo(path),
    [path]
  );
  const parentComponentId = formValues
    ? getAtPath(formValues, parentPath)?._component
    : undefined;
  const entryComponentDefinition = parentComponentId
    ? meta.vars.definitions.components.find(
        (c: any) => c.id === parentComponentId
      )
    : undefined;

  const isEntryComponentOrComponentFixed = Boolean(
    entryComponentDefinition?.schema.some(
      (s: any) => s.prop === parentFieldName && s.type === "component"
    )
  );

  const draggedPath = dndContext.active?.data?.current?.path as
    | string
    | undefined;
  const draggedEntryParse = useMemo(() => {
    if (!draggedPath || !formValues) return null;
    try {
      return parsePath(draggedPath, { values: formValues });
    } catch {
      return null;
    }
  }, [draggedPath, formValues]);

  const draggedComponentDefinition = draggedEntryParse
    ? meta.vars.definitions.components.find(
        (c: any) => c.id === draggedEntryParse.templateId
      )
    : null;

  const allowedTypes = useMemo(() => {
    if (!entryComponentDefinition) return [];
    const collectionProps = entryComponentDefinition.schema.filter(
      (s: any) =>
        s.prop === parentFieldName && s.type === "component-collection"
    );
    return Array.from(
      new Set(collectionProps.flatMap((s: any) => s.accepts || []))
    );
  }, [entryComponentDefinition, parentFieldName]);

  const canDraggedComponentBeDropped =
    entryComponentDefinition && draggedComponentDefinition
      ? allowedTypes.length > 0 &&
        allowedTypes.some(
          (type) =>
            toArray(draggedComponentDefinition.type ?? []).includes(type) ||
            draggedComponentDefinition.id === type
        )
      : true;

  const isDraggingIntoSelfOrDescendant =
    Boolean(draggedPath) &&
    (path === draggedPath || path.startsWith(`${draggedPath}.`));

  const isDroppableDisabled =
    Boolean(disabled) ||
    isEntryComponentOrComponentFixed ||
    isDraggingIntoSelfOrDescendant ||
    !canDraggedComponentBeDropped;

  const sortable = useSortable({
    id,
    data: { path },
    disabled: {
      draggable:
        Boolean(disabled) ||
        isMultiSelection ||
        isEntryComponentOrComponentFixed ||
        (!isActive &&
          !isAncestorComponentActive &&
          !isSiblingComponentActive &&
          !isChildComponentActive),
      droppable: isDroppableDisabled,
    },
    strategy:
      direction === "horizontal"
        ? horizontalListSortingStrategy
        : verticalListSortingStrategy,
  });

  const { setNodeRef: setSortableNodeRef } = sortable;
  const handleBlockRef = useCallback(
    (el: HTMLDivElement | null) => {
      setNode(el);
      setSortableNodeRef(el);
    },
    [setSortableNodeRef]
  );

  useEffect(() => {
    return () => {
      if (!store) return;
      const currentFocus = store.snapshot.focussedField;
      if (
        isActive &&
        node &&
        !window.document.contains(node) &&
        path === currentFocus[0]
      ) {
        window.parent.postMessage(
          { type: "@easyblocks-editor/focus", payload: { target: [] } },
          "*"
        );
      }
    };
  }, [isActive, node, path, store]);

  if (disabled) {
    return <Fragment>{children}</Fragment>;
  }

  const classes = getStaticCanvasClasses(meta.stitches);
  const isInsertingBefore = sortable.activeIndex > sortable.index;
  const isActivePathInDifferentCollection =
    Boolean(draggedPath) && !isPathsParentEqual(draggedPath!, path);

  const focusOnBlock = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (!isActive) {
      event.preventDefault();
    } else {
      return;
    }
    const targetEl = event.target instanceof HTMLElement ? event.target : null;
    const closestEditable = targetEl?.closest('[contenteditable="true"]');
    const isActiveContentEditable =
      document.activeElement?.getAttribute("contenteditable") === "true";
    if (closestEditable || isActiveContentEditable) {
      return;
    }

    const currentFocus = store?.snapshot.focussedField ?? [];
    const isMultipleSelection = event.shiftKey;
    let nextFocusedField: string[] | string = path;
    if (isMultipleSelection) {
      if (currentFocus.includes(path)) {
        const filtered = currentFocus.filter((f) => f !== path);
        nextFocusedField = filtered.length > 0 ? filtered : [];
      } else {
        nextFocusedField = [...currentFocus, path];
      }
    }

    window.parent.postMessage(
      {
        type: "@easyblocks-editor/focus",
        payload: { target: nextFocusedField },
      },
      "*"
    );
    if (isMultipleSelection) {
      document.getSelection()?.removeAllRanges();
    }
  };

  return (
    <Fragment>
      {!isDroppableDisabled &&
        isActivePathInDifferentCollection &&
        sortable.activeIndex < sortable.index &&
        index === 0 && (
          <DroppablePlaceholder
            id={id}
            direction={direction}
            path={path}
            position="before"
          />
        )}
      <div
        data-active={isActive}
        data-children-selection-disabled={!isActive && !isChildComponentActive}
        data-draggable-dragging={sortable.active !== null}
        data-draggable-over={sortable.isOver}
        data-draggable-active={
          sortable.active !== null && sortable.active?.id === id
        }
        data-direction={direction}
        data-insert-pos={isInsertingBefore ? "before" : "after"}
        className={classes.wrapperClassName}
        ref={handleBlockRef}
        onClick={focusOnBlock}
        {...sortable.attributes}
        {...sortable.listeners}
      >
        {children}
      </div>
      {!isDroppableDisabled &&
        isActivePathInDifferentCollection &&
        sortable.activeIndex > sortable.index &&
        index === length - 1 && (
          <DroppablePlaceholder
            id={id}
            direction={direction}
            path={path}
            position="after"
          />
        )}
    </Fragment>
  );
});

export type EditableComponentBuilderProps = ComponentBuilderProps & {
  index: number;
  length: number;
};

export const EditableComponentBuilder = memo(function EditableComponentBuilder(
  props: EditableComponentBuilderProps
) {
  const { path, compiled, index, length, components, ...restPassedProps } =
    props;
  return (
    <BlocksControls
      path={path}
      id={compiled._id}
      disabled={compiled.__editing?.noInline}
      direction={compiled.__editing?.direction ?? "vertical"}
      index={index}
      length={length}
    >
      <ComponentBuilder
        compiled={compiled}
        path={path}
        passedProps={restPassedProps}
        components={components}
      />
    </BlocksControls>
  );
});

const DEFAULT_APPEARANCE_BY_TYPE: Record<string, PlaceholderAppearance> = {
  section: { label: "Add section", aspectRatio: 3.2 },
  card: { label: "Add card", aspectRatio: 0.7 },
  button: { label: "Add button", width: 250, height: 50 },
  item: { label: "Add item", height: 50 },
  image: { label: "Add image", aspectRatio: 1 },
  icon: { label: "Pick icon", width: 50, height: 50 },
};

export function TypePlaceholder(props: {
  id: string;
  path: string;
  type: string;
  appearance?: PlaceholderAppearance;
  onClick: () => void;
}) {
  const store = useContext(RuntimeStoreContext);
  const meta = useEasyblocksMetadata();
  const dndContext = useDndContext();
  const classes = getStaticCanvasClasses(meta.stitches);

  const draggedPath = dndContext.active?.data?.current?.path as
    | string
    | undefined;
  const formValues = store?.snapshot.formValues;
  const draggedEntry = useMemo(() => {
    if (!draggedPath || !formValues) return null;
    try {
      return parsePath(draggedPath, { values: formValues });
    } catch {
      return null;
    }
  }, [draggedPath, formValues]);

  const draggedDef = draggedEntry
    ? meta.vars.definitions.components.find(
        (c: any) => c.id === draggedEntry.templateId
      )
    : null;

  const { parentPath, parentFieldName } = useMemo(
    () => getParentPathInfo(props.path),
    [props.path]
  );
  const parentComponentId = formValues
    ? getAtPath(formValues, parentPath)?._component
    : undefined;
  const parentDef = parentComponentId
    ? meta.vars.definitions.components.find(
        (c: any) => c.id === parentComponentId
      )
    : undefined;
  const schemaProp = parentDef?.schema.find(
    (s: any) => s.prop === parentFieldName && s.type === "component-collection"
  );

  const canDrop = useMemo(() => {
    if (!draggedDef) return true;
    const draggedTypes = toArray(draggedDef.type ?? []);
    if (schemaProp) {
      const accepts: string[] = Array.isArray((schemaProp as any).accepts)
        ? (schemaProp as any).accepts
        : [];
      if (accepts.length === 0) return false;
      return accepts.some(
        (accepted) =>
          draggedTypes.includes(accepted) || draggedDef.id === accepted
      );
    }
    return draggedTypes.includes(props.type) || draggedDef.id === props.type;
  }, [draggedDef, props.type, schemaProp]);

  const isDraggingIntoOwnPlaceholder =
    Boolean(draggedPath) &&
    (props.path === draggedPath || props.path.startsWith(`${draggedPath}.`));

  const { isOver, active, setDroppableNodeRef, attributes, listeners } =
    useSortable({
      id: `placeholder.${props.id}`,
      data: { path: props.path },
      disabled: {
        draggable: true,
        droppable: !canDrop || isDraggingIntoOwnPlaceholder,
      },
    });

  const appearance = props.appearance ??
    DEFAULT_APPEARANCE_BY_TYPE[props.type] ?? {
      label: "Add",
      width: 50,
      aspectRatio: 1,
    };

  const boxStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
  };
  if (appearance.height) {
    boxStyle.height = `${appearance.height}px`;
  } else if (appearance.aspectRatio) {
    boxStyle.paddingBottom = `${(1 / appearance.aspectRatio) * 100}%`;
  }

  return (
    <div
      className={classes.placeholderRootClassName}
      style={{ width: appearance.width ? `${appearance.width}px` : "auto" }}
      ref={setDroppableNodeRef}
      {...attributes}
      {...listeners}
    >
      <div style={boxStyle} />
      <div
        className={classes.placeholderContentClassName}
        data-draggable-over={isOver}
        data-draggable-dragging={active !== null}
        onClick={(e) => {
          e.stopPropagation();
          props.onClick();
        }}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 15 15"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ color: "#2296fe" }}
        >
          <path
            d="M8 2.75C8 2.47386 7.77614 2.25 7.5 2.25C7.22386 2.25 7 2.47386 7 2.75V7H2.75C2.47386 7 2.25 7.22386 2.25 7.5C2.25 7.77614 2.47386 8 2.75 8H7V12.25C7 12.5261 7.22386 12.75 7.5 12.75C7.77614 12.75 8 12.5261 8 12.25V8H12.25C12.5261 8 12.75 7.77614 12.75 7.5C12.75 7.22386 12.5261 7 12.25 7H8V2.75Z"
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
          />
        </svg>
        {appearance.label && <span>&nbsp;&nbsp;{appearance.label}</span>}
      </div>
    </div>
  );
}
