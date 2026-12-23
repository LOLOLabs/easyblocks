import {
  CompilationCache,
  CompilationMetadata,
  CompiledShopstoryComponentConfig,
  Config,
  DeviceRange,
  Document,
  ExternalData,
  FetchOutputResources,
  InlineTypeWidgetComponentProps,
  NoCodeComponentEntry,
  NonEmptyRenderableContent,
  Template,
  TokenTypeWidgetComponentProps,
  WidgetComponentProps,
  buildEntry,
  compileInternal,
  createCompilationContext,
  getDefaultLocale,
  isTrulyResponsiveValue,
  mergeCompilationMeta,
  normalize,
  normalizeInput,
  responsiveValueGet,
  validate,
} from "@lololabs/easyblocks-core";
import {
  CanvasLoadedEvent,
  ChangeResponsiveEvent,
  CompilationContextType,
  ComponentPickerOpenedEvent,
  EasyblocksCanvasBridge,
  EasyblocksCanvasBridgePayload,
  FormChangeEvent,
  InternalComponentDefinition,
  ItemInsertedEvent,
  ItemMovedEvent,
  LogSelectedEvent,
  MoveItemsEvent,
  PasteItemsEvent,
  RedoEvent,
  RemoveItemsEvent,
  DuplicateItemsEvent,
  ToggleItemEvent,
  SetFocussedFieldEvent,
  UndoEvent,
  componentPickerClosed,
  duplicateConfig,
  findComponentDefinitionById,
  findExternalsInternal,
  parsePath,
  traverseComponents,
} from "@lololabs/easyblocks-core/_internals";
import { Colors, Fonts, useToaster } from "@lololabs/easyblocks-design-system";
import {
  deepClone,
  dotNotationGet,
  uniqueId,
  useForceRerender,
} from "@lololabs/easyblocks-utils";
import throttle from "lodash.throttle";
import React, {
  ComponentType,
  memo,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
} from "react";
import Modal from "react-modal";
import styled from "styled-components";

import { ConfigAfterAutoContext } from "./ConfigAfterAutoContext";
import { ExternalDataChangeHandler } from "./EasyblocksEditorProps";
import { EditorContext, EditorContextType } from "./EditorContext";
import { EditorExternalDataProvider } from "./EditorExternalDataProvider";
import { EditorIframe } from "./EditorIframe";
import { EditorSidebar } from "./EditorSidebar";
import { EditorTopBar, TOP_BAR_HEIGHT } from "./EditorTopBar";
import { ModalPicker } from "./ModalPicker";
import { reconcile } from "./paste/reconcile";
import { TemplateModal } from "./TemplateModal";
import {
  duplicateItems,
  logItems,
  moveItems,
  pasteItems,
  removeItems,
  replaceItems,
} from "./editorActions";
import { Form } from "./form";
import { destinationResolver } from "./paste/destinationResolver";
import { pasteManager } from "./paste/manager";
import { SelectionFrame } from "./selectionFrame/SelectionFrame";
import { getTemplates } from "./templates/getTemplates";
import { useForm } from "./tinacms/react-core";
import {
  ActionsType,
  OpenComponentPickerConfig,
  OpenTemplateModalAction,
} from "./types";
import { useDataSaver } from "./useDataSaver";
import { useEditorGlobalKeyboardShortcuts } from "./useEditorGlobalKeyboardShortcuts";
import { useEditorHistory, EditorHistoryChange } from "./useEditorHistory";
import { checkLocalesCorrectness } from "./utils/locales/checkLocalesCorrectness";
import { removeLocalizedFlag } from "./utils/locales/removeLocalizedFlag";
import { resolveItemMove } from "./utils/resolveItemMove";
import { TemplatePicker } from "./TemplatePicker";

const ContentContainer = styled.div`
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const SidebarAndContentContainer = styled.div<{ height: "100vh" | "100%" }>`
  height: ${(props) => `calc(${props.height} - ${TOP_BAR_HEIGHT}px)`};
  width: 100%;
  min-width: 0;
  overflow: hidden;
  background: #fafafa;
  display: flex;
  flex-direction: row;
  align-items: stretch;
`;

const SidebarContainer = styled.div`
  flex: 0 0 260px;
  background: ${Colors.white};
  border-left: 1px solid ${Colors.black100};
  box-sizing: border-box;

  > * {
    box-sizing: border-box;
  }

  overflow-y: auto;
`;

const DataSaverRoot = styled.div`
  position: fixed;
  width: 100%;
  height: 100%;
  z-index: 100000;
  display: flex;
  justify-content: center;
  align-items: center;
`;

const DataSaverOverlay = styled.div`
  z-index: -1;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.25);
`;

const DataSaverModal = styled.div`
  background: white;
  padding: 32px;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  ${Fonts.body}
  font-size: 16px;
`;

const AuthenticationScreen = styled.div`
  width: 100%;
  height: 100%;
  min-height: 240px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 24px;
  text-align: center;
  ${Fonts.bodyLarge}
`;

const noop = () => {};
const EMPTY_EXTERNAL_DATA: FetchOutputResources = {};

interface EditorProps {
  config: Config;
  locale?: string;
  readOnly: boolean;
  documentId: string | null;
  documentRevision?: number;
  layoutDocumentId?: string | null;
  layoutRevision?: number;
  layoutName?: string | null;
  layoutExternalData?: ExternalData;
  onEditLayout?: (layoutId: string) => void;
  rootComponentId: string | null;
  rootTemplateId: string | null;
  save?: (document: Document) => Promise<void>;
  onClose?: () => void;
  externalData: FetchOutputResources;
  onExternalDataChange: ExternalDataChangeHandler;
  widgets?: Record<
    string,
    | ComponentType<WidgetComponentProps<any>>
    | ComponentType<InlineTypeWidgetComponentProps<any>>
    | ComponentType<TokenTypeWidgetComponentProps<any>>
  >;
  components?: Record<string, ComponentType<any>>;
  scale?: boolean;
  heightMode?: "viewport" | "container" | "full";
  theme?: "studio" | "classic";
  canvasURL?: string;
  pickers?: Record<string, TemplatePicker>;
  disableShortcuts?: boolean;
}

export const Editor = memo(EditorBackendInitializer);

function EditorBackendInitializer(props: EditorProps) {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [document, setDocument] = useState<Document | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        if (props.documentId) {
          const nextDoc = await props.config.backend.documents.get({
            id: props.documentId,
          });

          if (cancelled) return;

          if (!nextDoc) {
            throw new Error(
              `Can't fetch document with id: ${props.documentId}`
            );
          }

          setError(undefined);
          setDocument(deepClone(nextDoc));
        } else {
          if (cancelled) return;
          setError(undefined);
          setDocument(null);
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError(
          `Backend initialization error, check out console for more details.`
        );
        return;
      }

      if (!cancelled) {
        setEnabled(true);
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [
    props.documentId,
    props.documentRevision,
    props.config.backend.documents,
  ]);

  if (!enabled) {
    return <AuthenticationScreen>Loading...</AuthenticationScreen>;
  }

  if (error) {
    return (
      <DataSaverRoot>
        <DataSaverOverlay />
        <DataSaverModal>{error}</DataSaverModal>
      </DataSaverRoot>
    );
  }

  return <EditorWrapper {...props} document={document} />;
}

interface EditorWrapperProps extends EditorProps {
  document: Document | null;
}

const EditorWrapper = memo((props: EditorWrapperProps) => {
  if (!props.document) {
    if (props.rootTemplateId) {
      if (props.rootComponentId) {
        throw new Error(
          "You can't pass both 'rootContainer' and 'rootTemplate' parameters to the editor"
        );
      }

      const template = props.config.templates?.find(
        (template) => template.id === props.rootTemplateId
      );

      if (!template) {
        throw new Error(
          `The template given in "rootTemplate" ("${props.rootTemplateId}") doesn't exist in Config.templates`
        );
      }
    } else {
      if (props.rootComponentId === null) {
        throw new Error(
          "When you create a new document you must pass a 'rootContainer' or 'rootTemplate' parameter to the editor"
        );
      }

      if (
        !props.config.components?.find(
          (component) => component.id === props.rootComponentId
        )
      ) {
        throw new Error(
          `The component given in rootContainer ("${props.rootComponentId}") doesn't exist in Config.components`
        );
      }
    }
  }

  // Locales
  if (!props.config.locales) {
    throw new Error("Required property Config.locales is empty");
  }

  const locale = useMemo(() => {
    // very important to check locales correctness, circular references etc. Other functions
    checkLocalesCorrectness(props.config.locales);
    return props.locale ?? getDefaultLocale(props.config.locales).code;
  }, [props.locale, props.config.locales]);

  const rootTemplateEntry = useMemo(() => {
    return props.rootTemplateId
      ? props.config.templates?.find((t) => t.id === props.rootTemplateId)
          ?.entry
      : null;
  }, [props.rootTemplateId, props.config.templates]);

  const rootComponentId = props.document
    ? props.document.entry._component
    : rootTemplateEntry?._component ?? props.rootComponentId;

  const compilationContext = useMemo(() => {
    return createCompilationContext(
      props.config,
      { locale },
      rootComponentId as string
    );
  }, [locale, props.config, rootComponentId]);

  const initialEntry = useMemo(() => {
    return props.document
      ? adaptRemoteConfig(props.document.entry, compilationContext)
      : normalize(
          rootTemplateEntry ?? {
            _id: uniqueId(),
            _component: rootComponentId as string,
          },
          compilationContext
        );
  }, [compilationContext, props.document, rootComponentId, rootTemplateEntry]);

  return (
    <EditorContent
      {...props}
      compilationContext={compilationContext}
      initialDocument={props.document}
      initialEntry={initialEntry}
    />
  );
});

interface EditorContentProps extends EditorProps {
  compilationContext: CompilationContextType;
  initialDocument: Document | null;
  initialEntry: NoCodeComponentEntry;
}

function parseExternalDataId(externalDataId: string): {
  configId: string;
  fieldPath: string;
} {
  const firstDotIndex = externalDataId.indexOf(".");
  if (firstDotIndex === -1) {
    return {
      configId: externalDataId,
      fieldPath: "",
    };
  }

  return {
    configId: externalDataId.slice(0, firstDotIndex),
    fieldPath: externalDataId.slice(firstDotIndex + 1),
  };
}

function useBuiltContent(
  editorContextRef: React.MutableRefObject<EditorContextType>,
  compilationContext: CompilationContextType,
  breakpointIndex: string,
  isEditing: boolean,
  compilationCache: CompilationCache,
  config: Config,
  rawContent: NoCodeComponentEntry,
  externalData: ExternalData,
  onExternalDataChange: ExternalDataChangeHandler
): NonEmptyRenderableContent & {
  meta: CompilationMetadata;
} {
  const lastRequestedExternalIdsRef = useRef<
    Map<string, string | number | null | object>
  >(new Map());

  const buildEntryResult = useMemo<ReturnType<typeof buildEntry>>(() => {
    const editorContext = editorContextRef.current;
    let configById: Map<string, NoCodeComponentEntry> | null = null;

    const getConfigById = (id: string): NoCodeComponentEntry | undefined => {
      if (!configById) {
        configById = new Map<string, NoCodeComponentEntry>();
        traverseComponents(rawContent, editorContext, ({ componentConfig }) => {
          configById!.set(componentConfig._id, componentConfig);
        });
      }
      return configById.get(id);
    };

    /*
     * Why do we merge meta instead of overriding?
     * It might seem redundant. We could only take the newest meta and re-render, right?
     *
     * The problem is when we have nested Shopstory content.
     * The first call "buildSync" only compiles 1 level deep, doesn't compile deeper nested items.
     * Deeper nested items are compiled only when fetch is finished.
     *
     * Because of that, when we switch isEditing from true to false following thing will happen:
     * 1. We'll get only Metadata from 1 level compile.
     * 2. Shopstory Editor will try to re-render everything.
     * 3. It will remember old RenderableContent in the resources.
     * 4. But the metadata from old RenderableContent is not yet added.
     * 5. This will cause errors because there won't be enough definitions in the metadata.
     *
     * The solution is merging. Metadata code + definitions is growing incrementally in the editor.
     * There is no performance overhead of this operation and we might be sure that any definitions
     * that were added at any point will be available later.
     *
     */
    let cachedNormalized: NoCodeComponentEntry | null = null;

    return buildEntry({
      entry: rawContent,
      config,
      locale: compilationContext.contextParams.locale,
      externalData,
      compiler: {
        findExternals: () => {
          const normalized =
            cachedNormalized ??
            normalize(
              normalizeInput(rawContent),
              editorContext,
              compilationCache
            );
          return findExternalsInternal(
            normalized,
            editorContext,
            compilationCache
          );
        },
        validate,
        compile: (content) => {
          let resultMeta: CompilationMetadata = {
            vars: {
              devices: compilationContext.devices,
              locale: compilationContext.contextParams.locale,
              definitions: {
                actions: [],
                components: [],
                links: [],
                textModifiers: [],
              },
            },
          };

          const normalizedContent = normalize(
            normalizeInput(content),
            editorContext,
            compilationCache
          );
          cachedNormalized = normalizedContent;

          const { meta, ...rest } = compileInternal(
            normalizedContent,
            editorContext,
            compilationCache
          );

          resultMeta = mergeCompilationMeta(resultMeta, meta);

          return {
            ...rest,
            meta: resultMeta,
          };
        },
      },
      isExternalDataChanged(externalDataValue, defaultIsExternalDataChanged) {
        // When editing, we consider external data to be changed in more ways.
        const storedExternalData = externalData[externalDataValue.id];

        // If external data for given id is already stored, but now the external id is empty it means that the user
        // has removed that external value and thus the user of editor has to remove it from its external data.
        if (storedExternalData && externalDataValue.externalId === null) {
          return true;
        }

        // If external data for given id is already stored, but the requested external id changed
        // (e.g. user picked a different product or reordered/deleted an array item), re-fetch it.
        if (storedExternalData && externalDataValue.externalId && rawContent) {
          const prevRequestedId = lastRequestedExternalIdsRef.current.get(
            externalDataValue.id
          );
          if (prevRequestedId !== undefined) {
            return prevRequestedId !== externalDataValue.externalId;
          }

          const { configId, fieldPath } = parseExternalDataId(
            externalDataValue.id
          );

          const config = getConfigById(
            configId === "$" ? rawContent._id : configId
          );

          if (!config) {
            return false;
          }

          let value = dotNotationGet(config, fieldPath);
          if (
            !(value && typeof value === "object" && "id" in value) &&
            fieldPath.includes(".")
          ) {
            const lastDotIndex = fieldPath.lastIndexOf(".");
            const parentPath = fieldPath.slice(0, lastDotIndex);
            const breakpointIndex = fieldPath.slice(lastDotIndex + 1);
            const parentVal = dotNotationGet(config, parentPath);
            if (isTrulyResponsiveValue(parentVal)) {
              value = responsiveValueGet(parentVal, breakpointIndex);
            }
          }

          const hasExternalIdChanged =
            value === undefined || value.id !== externalDataValue.externalId;

          return hasExternalIdChanged;
        }

        return defaultIsExternalDataChanged(externalDataValue);
      },
    });
  }, [
    config,
    compilationContext,
    breakpointIndex,
    isEditing,
    compilationCache,
    externalData,
    rawContent,
  ]);

  useEffect(() => {
    const entries = Object.entries(buildEntryResult.externalData);
    if (entries.length > 0) {
      entries.forEach(([id, req]) => {
        if (req.id === null) {
          lastRequestedExternalIdsRef.current.delete(id);
        } else {
          lastRequestedExternalIdsRef.current.set(id, req.id);
        }
      });
      onExternalDataChange(
        buildEntryResult.externalData,
        compilationContext.contextParams
      );
    }
  }, [
    buildEntryResult.externalData,
    compilationContext.contextParams,
    onExternalDataChange,
  ]);

  return buildEntryResult;
}

function calculateViewportRelatedStuff(
  viewport: string,
  devices: DeviceRange[],
  mainBreakpointIndex: string,
  scale: boolean,
  availableSize?: { width: number; height: number }
) {
  let activeDevice: DeviceRange | undefined;

  // Calculate active device
  if (viewport === "fit-screen") {
    if (!availableSize) {
      activeDevice = devices.find(
        (device) => device.id === mainBreakpointIndex
      );
    } else {
      const matchingDevice = getMatchingDevice(devices, availableSize.width);
      if (!matchingDevice) {
        throw new Error("can't find matching device");
      }

      activeDevice = matchingDevice;
    }
  } else {
    activeDevice = devices.find((device) => device.id === viewport);
  }

  if (activeDevice === undefined) {
    throw new Error("can't find active device");
  }

  const activeDeviceId = activeDevice.id;

  const activeDeviceIndex = devices.findIndex(
    (device) => device.id === activeDeviceId
  );

  // Calculate width, height and scale
  let width: number, height: number;
  let scaleFactor: number = Number.NaN;
  let offsetY = 0;

  if (!availableSize) {
    // lack of available size (first render) should wait until size is available to perform calculations
    width = 0;
    height = 0;
  } else {
    if (viewport === "fit-screen") {
      width = availableSize.width;
      height = availableSize.height;
    } else {
      const smallestNonScaledWidth =
        activeDeviceIndex === 0
          ? 0
          : devices[activeDeviceIndex - 1].breakpoint ?? 0;

      width = activeDevice.w;
      height =
        activeDevice.h === null
          ? availableSize.height
          : Math.min(activeDevice.h, availableSize.height);

      if (activeDevice.w <= availableSize.width) {
        // fits
      } else if (smallestNonScaledWidth <= availableSize.width || !scale) {
        // fits currently selected device range
        width = availableSize.width;
      } else {
        // we must scale
        scaleFactor = availableSize.width / activeDevice.w;

        if (activeDevice.h === null) {
          height = availableSize.height / scaleFactor;
          offsetY = (availableSize.height - height) / 2;
        }
      }
    }
  }

  return {
    breakpointIndex: activeDeviceId,
    iframeSize: {
      width,
      height,
      transform: Number.isFinite(scaleFactor)
        ? `translateY(${offsetY}px) scale(${scaleFactor})`
        : "none",
    },
  };
}

function useRerenderOnIframeResize(iframe?: HTMLIFrameElement | null) {
  const { forceRerender } = useForceRerender();

  const resizeObserver = useMemo(
    () =>
      new ResizeObserver(
        throttle(() => {
          forceRerender();
        }, 100)
      ),
    [forceRerender]
  );

  useEffect(() => {
    if (!iframe) {
      return () => {};
    }

    resizeObserver.observe(iframe);

    return () => {
      resizeObserver.unobserve(iframe);
    };
  }, [iframe, resizeObserver]);
}

const EditorContent = memo(
  ({
    compilationContext,
    heightMode = "viewport",
    theme = "studio",
    initialDocument,
    initialEntry,
    externalData,
    scale = true,
    config,
    onClose,
    ...props
  }: EditorContentProps) => {
    const [currentViewport, setCurrentViewport] = useState<string>(
      compilationContext.mainBreakpointIndex
    ); // "{ breakpoint }" or "fit-screen"

    const iframeContainerRef = useRef<HTMLIFrameElement>(null);

    const availableWidth = iframeContainerRef.current?.clientWidth;
    const availableHeight = iframeContainerRef.current?.clientHeight;

    const { breakpointIndex, iframeSize } = useMemo(() => {
      const availableSize =
        typeof availableWidth === "number" &&
        typeof availableHeight === "number"
          ? { width: availableWidth, height: availableHeight }
          : undefined;

      return calculateViewportRelatedStuff(
        currentViewport,
        compilationContext.devices,
        compilationContext.mainBreakpointIndex,
        scale,
        availableSize
      );
    }, [
      currentViewport,
      availableWidth,
      availableHeight,
      compilationContext.mainBreakpointIndex,
      compilationContext.devices,
      scale,
    ]);

    // re-render on resize (recalculates viewport size, active breakpoint for fit-screen etc);
    useRerenderOnIframeResize(iframeContainerRef.current);

    const compilationCache = useMemo(() => new CompilationCache(), []);
    const [isEditing, setEditing] = useState(true);

    const [componentPickerData, setComponentPickerData] = useState<
      | {
          promiseResolve: (config: NoCodeComponentEntry | undefined) => void;
          config: OpenComponentPickerConfig;
        }
      | undefined
    >(undefined);

    const [focussedField, setFocussedField] = useState<string[]>([]);

    const handleSetFocussedField = useCallback((field: string[] | string) => {
      const nextFocusedField = Array.isArray(field) ? field : [field];
      setFocussedField(nextFocusedField);
    }, []);

    const onFocussedFieldClear = useCallback(() => {
      setFocussedField([]);
    }, []);

    const handleSetEditing = useCallback(() => {
      compilationCache.clear();
      setEditing((isEditing) => !isEditing);
    }, [compilationCache]);

    const closeComponentPickerModal = useCallback(
      (config?: NoCodeComponentEntry) => {
        setComponentPickerData(undefined);
        componentPickerData?.promiseResolve(config);
      },
      [componentPickerData]
    );

    const sidebarNodeRef = useRef<HTMLDivElement | null>(null);

    const formId = useMemo(() => {
      const documentPrefix = initialDocument?.id
        ? `-${initialDocument.id}`
        : "";
      const revisionSuffix =
        props.documentRevision !== undefined
          ? `-r${props.documentRevision}`
          : "";

      return `easyblocks-editor-${initialEntry._id}${documentPrefix}${revisionSuffix}`;
    }, [initialEntry._id, initialDocument?.id, props.documentRevision]);

    const [editableData, form] = useForm({
      id: formId,
      label: "Edit entry",
      fields: [],
      initialValues: initialEntry,
      onSubmit: async () => {},
    });

    const onHistoryChange = useCallback(
      ({ config, focusedField }: EditorHistoryChange) => {
        setFocussedField(focusedField);
        form.finalForm.change("", config);
      },
      [form]
    );

    const {
      undo,
      redo,
      push,
      reset: resetHistory,
    } = useEditorHistory({
      onChange: onHistoryChange,
    });

    const [templates, setTemplates] = useState<Template[] | undefined>(
      undefined
    );

    const [openTemplateModalAction, setOpenTemplateModalAction] = useState<
      OpenTemplateModalAction | undefined
    >(undefined);

    const editorContextRef = useRef<EditorContextType | undefined>(undefined);

    const { notify } = useToaster();

    const actions: ActionsType = useMemo<ActionsType>(
      () => ({
        openTemplateModal: setOpenTemplateModalAction,
        notify: (message) => {
          notify(message);
        },
        openComponentPicker: function (config) {
          return new Promise((resolve) => {
            setComponentPickerData({
              promiseResolve: resolve,
              config,
            });
          });
        },
        replaceItems: (paths, newConfig) => {
          actions.runChange(() => {
            if (editorContextRef.current) {
              replaceItems(paths, newConfig, editorContextRef.current);
            }
          });
        },
        moveItems: (fieldNames, direction) => {
          actions.runChange(() => {
            return moveItems(form, fieldNames, direction);
          });
        },
        removeItems: (fieldNames) => {
          actions.runChange(() => {
            if (editorContextRef.current) {
              removeItems(form, fieldNames, editorContextRef.current);
            }
          });
        },
        insertItem: ({ name, index, block }) => {
          const segments = name.split(".");
          let parentEntry: NoCodeComponentEntry | undefined;
          let fieldName: string | undefined;

          if (segments.length === 1) {
            parentEntry = form.values as NoCodeComponentEntry | undefined;
            fieldName = segments[0];
          } else {
            const directParent = dotNotationGet(
              form.values,
              segments.slice(0, -1).join(".")
            );
            if (
              directParent &&
              typeof directParent === "object" &&
              "_component" in directParent
            ) {
              parentEntry = directParent as NoCodeComponentEntry;
              fieldName = segments[segments.length - 1];
            } else {
              parentEntry = (
                segments.length === 2
                  ? form.values
                  : dotNotationGet(form.values, segments.slice(0, -2).join("."))
              ) as NoCodeComponentEntry | undefined;
              fieldName = segments[segments.length - 2];
            }
          }

          if (parentEntry?._component && fieldName) {
            const parentDef = findComponentDefinitionById(
              parentEntry._component,
              compilationContext
            );
            const targetSchemaProp = parentDef?.schema.find(
              (s) => s.prop === fieldName
            );
            if (
              targetSchemaProp?.type === "component-collection" &&
              Array.isArray((targetSchemaProp as any).accepts)
            ) {
              const accepts: string[] = (targetSchemaProp as any).accepts;
              const blockDef = block?._component
                ? findComponentDefinitionById(
                    block._component,
                    compilationContext
                  )
                : undefined;
              const blockTypes = blockDef?.type
                ? Array.isArray(blockDef.type)
                  ? blockDef.type
                  : [blockDef.type]
                : [];
              const isAccepted =
                blockDef !== undefined &&
                (blockTypes.some((t) => accepts.includes(t)) ||
                  accepts.includes(blockDef.id));

              if (!isAccepted) {
                notify(
                  `Cannot insert "${
                    block?._component ?? "unknown"
                  }" into "${fieldName}".`
                );
                return;
              }
            }
          }

          actions.runChange(() => {
            const duplicated = duplicateConfig(block, compilationContext);
            const reconciled =
              parentEntry?._component && fieldName
                ? reconcile({
                    context: compilationContext,
                    templateId: parentEntry._component,
                    fieldName,
                  })(duplicated)
                : duplicated;
            const normalizedBlock = normalize(reconciled, compilationContext);

            const currentValue = dotNotationGet(form.values, name);
            if (Array.isArray(currentValue)) {
              const clampedIndex = Math.max(
                0,
                Math.min(index, currentValue.length)
              );
              form.mutators.insert(name, clampedIndex, normalizedBlock);
              return [`${name}.${clampedIndex}`];
            }

            form.change(name, [normalizedBlock]);
            return [`${name}.0`];
          });
        },
        duplicateItems: (fieldNames) => {
          actions.runChange(() => {
            return duplicateItems(form, fieldNames, compilationContext);
          });
        },
        toggleItem: (path) => {
          actions.runChange(() => {
            const value = dotNotationGet(form.values, path);

            form.change(path, { ...value, disabled: !value.disabled });
          });
        },
        pasteItems: (what) => {
          actions.runChange(() => {
            setFocussedField((focussedField) => {
              pasteItems({
                what,
                where: focussedField,
                resolveDestination: destinationResolver({
                  form,
                  context: compilationContext,
                }),
                pasteCommand: pasteManager(),
              });

              return focussedField;
            });
          });
        },
        runChange: (configChangeCallback) => {
          // When multiple fields are selected, the update could probably invoke `form.change` multiple times.
          // To avoid multiple rerenders, we batch them to trigger single update.
          form.finalForm.batch(() => {
            const fieldsToFocus = configChangeCallback();

            if (fieldsToFocus !== undefined) {
              setFocussedField(fieldsToFocus);
              push({
                config: form.values,
                focussedField: fieldsToFocus,
              });
            } else {
              push({
                config: form.values,
                focussedField: focussedFieldRef.current,
              });
            }

            /* Send content change event to canvas to notify it about the change */
            shopstoryCanvasIframe.current?.contentWindow?.postMessage(
              "@easyblocks/content-changed",
              "*"
            );
          });
        },
        logSelectedItems: () => {
          setFocussedField((focussedField) => {
            if (editorContextRef.current) {
              logItems(editorContextRef.current.form, focussedField);
            }

            return focussedField;
          });
        },
      }),
      [compilationContext, form, notify, push]
    );

    const [isAdminMode, setAdminMode] = useState(false);

    const onAdminModeChange = useCallback((adminMode: boolean) => {
      setAdminMode(adminMode);
    }, []);

    const syncTemplates = useCallback(() => {
      getTemplates(
        editorContextRef.current as EditorContextType,
        (config.templates as any[]) ?? []
      ).then((newTemplates) => {
        setTemplates(newTemplates);
      });
    }, [config.templates]);

    useEffect(() => {
      syncTemplates();
    }, [syncTemplates]);

    const editorContext = useMemo<EditorContextType>(() => {
      const editorTypes: EditorContextType["types"] = Object.fromEntries(
        Object.entries(compilationContext.types).map(
          ([typeName, typeDefinition]) => {
            return [
              typeName,
              {
                ...typeDefinition,
                ...(typeDefinition.type === "external"
                  ? {
                      widgets: typeDefinition.widgets.map((w) => {
                        return {
                          ...w,
                          component: props.widgets?.[w.id] as any,
                        };
                      }),
                    }
                  : typeDefinition.widget
                  ? {
                      widget: {
                        ...typeDefinition.widget,
                        component: props.widgets?.[
                          typeDefinition.widget.id
                        ] as any,
                      },
                    }
                  : undefined),
              },
            ];
          }
        )
      );

      const editorContext: EditorContextType = {
        ...compilationContext,
        backend: config.backend,
        types: editorTypes,
        isAdminMode,
        templates,
        syncTemplates,
        breakpointIndex,
        focussedField,
        form,
        setFocussedField: handleSetFocussedField,
        isEditing,
        actions,
        save: async (documentData) => {
          window.postMessage({
            type: "@easyblocks/content-saved",
            document: documentData,
          });
        },
        compilationCache: compilationCache,
        readOnly: props.readOnly,
        disableCustomTemplates: config.disableCustomTemplates ?? false,
        disableShortcuts: Boolean(props.disableShortcuts),
        rootComponent: findComponentDefinitionById(
          initialEntry._component,
          compilationContext
        ) as InternalComponentDefinition,
        components: props.components ?? {},
      };

      editorContextRef.current = editorContext;

      return editorContext;
    }, [
      actions,
      breakpointIndex,
      compilationCache,
      compilationContext,
      focussedField,
      form,
      handleSetFocussedField,
      initialEntry._component,
      isAdminMode,
      isEditing,
      props.components,
      config.backend,
      config.disableCustomTemplates,
      props.readOnly,
      props.widgets,
      props.disableShortcuts,
      syncTemplates,
      templates,
    ]);

    const { configAfterAuto, renderableContent, meta } = useBuiltContent(
      editorContextRef as React.MutableRefObject<EditorContextType>,
      compilationContext,
      breakpointIndex,
      isEditing,
      compilationCache,
      config,
      editableData,
      externalData,
      props.onExternalDataChange
    );

    editorContext.compiledComponentConfig = renderableContent;
    editorContext.configAfterAuto = configAfterAuto;

    window.editorWindowAPI = window.editorWindowAPI || {};
    window.editorWindowAPI.editorContext = editorContext;
    window.editorWindowAPI.meta = meta;
    window.editorWindowAPI.compiled = renderableContent;
    window.editorWindowAPI.externalData = externalData;

    const initialEntryRef = useRef(initialEntry);
    initialEntryRef.current = initialEntry;

    useEffect(() => {
      compilationCache.clear();
      setFocussedField([]);
      resetHistory({
        config: initialEntryRef.current,
        focussedField: [],
      });
    }, [compilationCache, formId, resetHistory]);

    const [canvasLoaded, setCanvasLoaded] = useState(false);

    useEffect(() => {
      function handleEditorEvents(
        event:
          | ComponentPickerOpenedEvent
          | ItemInsertedEvent
          | ItemMovedEvent
          | ChangeResponsiveEvent
          | SetFocussedFieldEvent
          | UndoEvent
          | RedoEvent
          | FormChangeEvent
          | CanvasLoadedEvent
          | RemoveItemsEvent
          | DuplicateItemsEvent
          | ToggleItemEvent
          | PasteItemsEvent
          | MoveItemsEvent
          | LogSelectedEvent
      ) {
        switch (event.data.type) {
          case "@easyblocks-editor/remove-items": {
            actions.removeItems(event.data.payload.paths);
            break;
          }

          case "@easyblocks-editor/duplicate-items": {
            actions.duplicateItems(event.data.payload.paths);
            break;
          }

          case "@easyblocks-editor/paste-items": {
            actions.pasteItems(event.data.payload.configs);
            break;
          }

          case "@easyblocks-editor/move-items": {
            actions.moveItems(
              event.data.payload.paths,
              event.data.payload.direction
            );

            break;
          }

          case "@easyblocks-editor/toggle-item": {
            actions.toggleItem(event.data.payload.path);
            break;
          }

          case "@easyblocks-editor/log-selected-items": {
            actions.logSelectedItems();
            break;
          }

          case "@easyblocks-editor/canvas-loaded": {
            setCanvasLoaded((loaded) => !loaded);
            break;
          }

          case "@easyblocks-editor/form-change": {
            if (event.data.payload.focussedField) {
              actions.runChange(() => {
                if (
                  event.data.type === "@easyblocks-editor/form-change" &&
                  Array.isArray(event.data.payload.focussedField)
                ) {
                  form.change(event.data.payload.key, event.data.payload.value);
                  return event.data.payload.focussedField;
                }
              });
            } else {
              form.change(event.data.payload.key, event.data.payload.value);
            }

            break;
          }

          case "@easyblocks-editor/focus": {
            handleSetFocussedField(event.data.payload.target);
            break;
          }

          case "@easyblocks-editor/change-responsive": {
            setCurrentViewport(event.data.payload.device);
            break;
          }

          case "@easyblocks-editor/undo": {
            undo();
            break;
          }

          case "@easyblocks-editor/redo": {
            redo();
            break;
          }

          case "@easyblocks-editor/component-picker-opened": {
            actions
              .openComponentPicker({ path: event.data.payload.path })
              .then((config) => {
                const shopstoryCanvasIframe = window.document.getElementById(
                  "shopstory-canvas"
                ) as HTMLIFrameElement | undefined;

                shopstoryCanvasIframe?.contentWindow?.postMessage(
                  componentPickerClosed(config),
                  "*"
                );
              });

            break;
          }

          case "@easyblocks-editor/item-inserted": {
            actions.insertItem(event.data.payload);
            break;
          }

          case "@easyblocks-editor/item-moved": {
            const { fromPath, toPath, placement } = event.data.payload;
            const editorContext = editorContextRef.current as EditorContextType;

            const plan = resolveItemMove({
              fromPath,
              toPath,
              placement,
              formValues: form.values,
              definitions: editorContext.definitions,
            });

            if (plan.kind === "noop") {
              if (fromPath) {
                handleSetFocussedField(fromPath);
              }
              break;
            }

            if (plan.kind === "reorder") {
              actions.runChange(() => {
                form.mutators.move(
                  plan.collectionPath,
                  plan.fromIndex,
                  plan.toIndex
                );

                return [plan.nextFocusPath];
              });
              break;
            }

            actions.runChange(() => {
              const sourceEntry = dotNotationGet(form.values, plan.fromPath);
              const duplicated = duplicateConfig(sourceEntry, editorContext);
              const reconciled = reconcile({
                context: editorContext,
                templateId: plan.targetParentTemplateId,
                fieldName: plan.targetFieldName,
              })(duplicated);
              const normalizedBlock = normalize(reconciled, editorContext);

              const currentTarget = dotNotationGet(
                form.values,
                plan.insertionPath
              );
              if (Array.isArray(currentTarget)) {
                form.mutators.insert(
                  plan.insertionPath,
                  plan.insertionIndex,
                  normalizedBlock
                );
              } else {
                form.change(plan.insertionPath, [normalizedBlock]);
              }

              removeItems(form, [plan.adjustedFromPath], editorContext);

              return [plan.finalFocusPath];
            });

            break;
          }

          default:
            break;
        }
      }

      window.addEventListener("message", handleEditorEvents);

      return () => {
        window.removeEventListener("message", handleEditorEvents);
      };
    }, [actions, form, handleSetFocussedField, redo, undo]);

    const shopstoryCanvasIframe = useRef<HTMLIFrameElement | null>(null);

    useEffect(() => {
      const iframe = document.getElementById(
        "shopstory-canvas"
      ) as HTMLIFrameElement | null;
      shopstoryCanvasIframe.current = iframe;
      return () => {
        if (iframe) {
          queueMicrotask(() => {
            if (!iframe.isConnected) {
              try {
                iframe.src = "about:blank";
              } catch {
                // Ignore teardown errors
              }
            }
          });
        }
        shopstoryCanvasIframe.current = null;
      };
    }, []);

    const focussedFieldRef = useRef(focussedField);
    focussedFieldRef.current = focussedField;
    const isEditingRef = useRef(isEditing);
    isEditingRef.current = isEditing;

    const bridgeRef = useRef<EasyblocksCanvasBridge | null>(null);
    if (!bridgeRef.current && typeof window !== "undefined") {
      const listeners = new Set<
        (payload: EasyblocksCanvasBridgePayload) => void
      >();
      const bridge: EasyblocksCanvasBridge = {
        current: null,
        listeners,
        subscribe(fn) {
          listeners.add(fn);
          if (bridge.current) {
            fn(bridge.current);
          }
          return () => {
            listeners.delete(fn);
          };
        },
        emit(payload) {
          bridge.current = payload;
          listeners.forEach((fn) => fn(payload));
        },
      };
      bridgeRef.current = bridge;
      window.__easyblocksCanvasBridge = bridge;
    }

    useEffect(() => {
      const bridge = bridgeRef.current;
      if (bridge && typeof window !== "undefined") {
        window.__easyblocksCanvasBridge = bridge;
      }
      return () => {
        if (
          typeof window !== "undefined" &&
          window.__easyblocksCanvasBridge === bridge
        ) {
          delete window.__easyblocksCanvasBridge;
        }
      };
    }, []);

    const canvasRafRef = useRef<number | null>(null);
    const latestPayloadRef = useRef<EasyblocksCanvasBridgePayload | null>(null);

    const cleanedCompiled = useMemo(
      () =>
        ({
          ...renderableContent,
          __editing: null,
        } as unknown as CompiledShopstoryComponentConfig),
      [renderableContent]
    );

    const activeLayoutDocumentId =
      props.layoutDocumentId && props.layoutDocumentId !== props.documentId
        ? props.layoutDocumentId
        : null;

    const [layoutDocState, setLayoutDocState] = useState<{
      id: string;
      doc: Document;
    } | null>(null);

    useEffect(() => {
      if (!activeLayoutDocumentId) {
        setLayoutDocState(null);
        return;
      }

      const layoutId = activeLayoutDocumentId;
      let cancelled = false;

      async function fetchLayoutDocument() {
        try {
          const nextDoc = await config.backend.documents.get({
            id: layoutId,
          });
          if (cancelled) return;
          setLayoutDocState(
            nextDoc ? { id: layoutId, doc: deepClone(nextDoc) } : null
          );
        } catch (err) {
          if (cancelled) return;
          console.warn(`Failed to load layout document "${layoutId}":`, err);
          setLayoutDocState(null);
        }
      }

      fetchLayoutDocument();

      return () => {
        cancelled = true;
      };
    }, [
      activeLayoutDocumentId,
      props.layoutRevision,
      config.backend.documents,
    ]);

    const layoutExternalData = props.layoutExternalData ?? EMPTY_EXTERNAL_DATA;

    const layoutBuildResult = useMemo(() => {
      if (
        !activeLayoutDocumentId ||
        !layoutDocState ||
        layoutDocState.id !== activeLayoutDocumentId
      ) {
        return null;
      }

      try {
        return buildEntry({
          entry: layoutDocState.doc.entry,
          config,
          locale: editorContext.contextParams.locale,
          externalData: layoutExternalData,
        });
      } catch (err) {
        console.warn(
          `Failed to compile layout document "${activeLayoutDocumentId}":`,
          err
        );
        return null;
      }
    }, [
      activeLayoutDocumentId,
      layoutDocState,
      config,
      editorContext.contextParams.locale,
      layoutExternalData,
    ]);

    const layoutCompiled = layoutBuildResult?.renderableContent ?? null;
    const layoutMeta = layoutBuildResult?.meta ?? null;
    const layoutName = activeLayoutDocumentId ? props.layoutName ?? null : null;

    const onEditLayoutRef = useRef(props.onEditLayout);
    onEditLayoutRef.current = props.onEditLayout;

    useEffect(() => {
      function handleEditLayoutMessage(event: MessageEvent) {
        if (
          event.data?.type === "@easyblocks-editor/edit-layout" &&
          typeof event.data?.payload?.layoutId === "string"
        ) {
          onEditLayoutRef.current?.(event.data.payload.layoutId);
        }
      }

      window.addEventListener("message", handleEditLayoutMessage);

      return () => {
        window.removeEventListener("message", handleEditLayoutMessage);
      };
    }, []);

    const sendCanvasData = useCallback(() => {
      latestPayloadRef.current = {
        compiled: cleanedCompiled,
        meta,
        externalData: externalData,
        layoutCompiled,
        layoutMeta,
        layoutExternalData,
        layoutName,
        layoutId: activeLayoutDocumentId,
        formValues: form.values,
        definitions: meta?.vars?.definitions ?? {
          components: [],
          actions: [],
          links: [],
          textModifiers: [],
        },
        locale: editorContext.contextParams.locale,
        locales: editorContext.locales,
        isEditing: isEditingRef.current,
        devices: editorContext.devices,
        focussedField: focussedFieldRef.current,
        disableShortcuts: Boolean(props.disableShortcuts),
      };

      if (canvasRafRef.current !== null) {
        return;
      }

      canvasRafRef.current = requestAnimationFrame(() => {
        canvasRafRef.current = null;
        const payload = latestPayloadRef.current;
        if (!payload) {
          return;
        }

        const bridge = bridgeRef.current;
        if (bridge && bridge.listeners.size > 0) {
          bridge.emit(payload);
        } else {
          if (bridge) {
            bridge.current = payload;
          }
          shopstoryCanvasIframe.current?.contentWindow?.postMessage(
            {
              type: "@easyblocks/canvas-data",
              data: JSON.stringify(payload),
            },
            "*"
          );
        }
      });
    }, [
      activeLayoutDocumentId,
      cleanedCompiled,
      editorContext.contextParams.locale,
      editorContext.devices,
      editorContext.locales,
      layoutCompiled,
      layoutExternalData,
      layoutMeta,
      layoutName,
      props.disableShortcuts,
      externalData,
      form.values,
      meta,
    ]);

    useEffect(() => {
      sendCanvasData();
      if (window.editorWindowAPI.onUpdate) {
        window.editorWindowAPI.onUpdate();
      }
    }, [sendCanvasData, canvasLoaded, focussedField, isEditing]);

    useEffect(() => {
      return () => {
        if (canvasRafRef.current !== null) {
          cancelAnimationFrame(canvasRafRef.current);
          canvasRafRef.current = null;
        }
      };
    }, []);

    const [isDataSaverOverlayOpen, setDataSaverOverlayOpen] = useState(false);

    useEditorGlobalKeyboardShortcuts(editorContext);

    const { saveNow, flushSave } = useDataSaver(initialDocument, editorContext);
    window.editorWindowAPI.flushSave = flushSave;

    const onTopBarClose = useCallback(() => {
      setDataSaverOverlayOpen(true);
      saveNow().finally(() => {
        setDataSaverOverlayOpen(false);

        window.postMessage(
          {
            type: "@easyblocks/closed",
          },
          "*"
        );

        if (onClose) {
          onClose();
        }
      });
    }, [saveNow, onClose]);

    const appHeight = heightMode === "viewport" ? "100vh" : "100%";

    useEffect(() => {
      Modal.setAppElement("#shopstory-app");
    }, []);

    return (
      <div
        id="shopstory-app"
        data-easyblocks-theme={theme}
        style={{ height: appHeight, overflow: "hidden" }}
      >
        {isDataSaverOverlayOpen && (
          <DataSaverRoot>
            <DataSaverOverlay />

            <DataSaverModal>
              Saving data, please do not close the window...
            </DataSaverModal>
          </DataSaverRoot>
        )}

        <EditorContext.Provider value={editorContext}>
          <ConfigAfterAutoContext.Provider value={configAfterAuto}>
            <EditorExternalDataProvider externalData={externalData}>
              <div id="rootContainer" />

              <EditorTopBar
                onUndo={undo}
                onRedo={redo}
                onClose={onTopBarClose}
                devices={compilationContext.devices}
                viewport={currentViewport}
                onViewportChange={setCurrentViewport}
                onIsEditingChange={handleSetEditing}
                isEditing={isEditing}
                saveLabel="Save"
                locale={compilationContext.contextParams.locale}
                locales={editorContext.locales}
                onLocaleChange={noop}
                onAdminModeChange={onAdminModeChange}
                hideCloseButton={config.hideCloseButton ?? false}
                readOnly={editorContext.readOnly}
              />

              <SidebarAndContentContainer height={appHeight}>
                <ContentContainer onClick={onFocussedFieldClear}>
                  <EditorIframe
                    width={iframeSize.width}
                    height={iframeSize.height}
                    transform={iframeSize.transform}
                    containerRef={iframeContainerRef}
                    canvasURL={props.canvasURL}
                  />

                  {isEditing && (
                    <SelectionFrame
                      width={iframeSize.width}
                      height={iframeSize.height}
                      transform={iframeSize.transform}
                    />
                  )}
                </ContentContainer>

                {isEditing && (
                  <SidebarContainer ref={sidebarNodeRef}>
                    <EditorSidebar
                      focussedField={focussedField}
                      form={form}
                      formValues={editableData}
                    />
                  </SidebarContainer>
                )}

                {componentPickerData && (
                  <ModalPicker
                    onClose={closeComponentPickerModal}
                    config={componentPickerData.config}
                    pickers={props.pickers}
                  />
                )}
              </SidebarAndContentContainer>

              {openTemplateModalAction && (
                <TemplateModal
                  action={openTemplateModalAction}
                  onClose={() => {
                    setOpenTemplateModalAction(undefined);
                  }}
                  backend={editorContext.backend}
                />
              )}
            </EditorExternalDataProvider>
          </ConfigAfterAutoContext.Provider>
        </EditorContext.Provider>
      </div>
    );
  }
);

function adaptRemoteConfig(
  config: NoCodeComponentEntry,
  compilationContext: CompilationContextType
): NoCodeComponentEntry {
  const withoutLocalizedFlag = removeLocalizedFlag(config, compilationContext);
  const normalized = normalize(withoutLocalizedFlag, compilationContext);
  return normalized;
}

function calculateInsertionIndex(
  fromPath: string,
  toPath: string,
  placement: "before" | "after" | undefined,
  form: Form
): number {
  const mostCommonPath = getMostCommonSubPath(fromPath, toPath);
  let mostCommonPathParseResult;
  let toPathParseResult;
  try {
    mostCommonPathParseResult = parsePath(mostCommonPath, form);
    toPathParseResult = parsePath(toPath, form);
  } catch {
    return 0;
  }
  const toPathNoCodeEntry = dotNotationGet(form.values, toPath);

  if (
    !toPathNoCodeEntry ||
    (Array.isArray(toPathNoCodeEntry) && toPathNoCodeEntry.length === 0) ||
    toPathParseResult.index === undefined
  ) {
    return 0;
  }

  // If there is no index in common path, it means that we're moving items between two sections
  if (mostCommonPathParseResult.index === undefined) {
    const fromPathRootSectionIndex = Number(fromPath.split(".")[1]);
    const toPathRootSectionIndex = Number(toPath.split(".")[1]);

    if (fromPathRootSectionIndex > toPathRootSectionIndex) {
      if (placement) {
        if (placement === "before") {
          return toPathParseResult.index;
        }

        return toPathParseResult.index + 1;
      }

      return toPathParseResult.index;
    }

    if (placement) {
      if (placement === "before") {
        return toPathParseResult.index;
      }

      return toPathParseResult.index + 1;
    }

    return toPathParseResult.index + 1;
  }

  return toPathParseResult.index + 1;
}

function getMostCommonSubPath(path1: string, path2: string): string {
  const fromPathParts = path1.split(".");
  const toPathParts = path2.split(".");
  const length = Math.min(fromPathParts.length, toPathParts.length);

  const mostCommonPathParts: string[] = [];

  for (let i = 0; i < length; ++i) {
    const currentFromPathPart = fromPathParts[i];
    const currentToPathPart = toPathParts[i];

    if (currentFromPathPart !== currentToPathPart) {
      break;
    }

    mostCommonPathParts.push(currentFromPathPart);
  }

  return mostCommonPathParts.join(".");
}

function getMatchingDevice(
  devices: Array<DeviceRange>,
  width: number
): DeviceRange | null {
  const highestDevice = devices.find((d) => d.breakpoint === null);

  const visibleDevices = devices.filter(
    (d) => !d.hidden && d.breakpoint !== null
  );

  for (let i = 0; i < visibleDevices.length; i++) {
    const currentDevice = visibleDevices[i];

    if ((currentDevice.breakpoint ?? 0) > width) {
      return currentDevice;
    }
  }

  if (highestDevice) {
    return highestDevice;
  }

  return null;
}
