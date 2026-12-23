import React, {
  createContext,
  ReactNode,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  ComponentType,
} from "react";
import { EditorContextType } from "../_internals";
import {
  CompilationMetadata,
  CompiledShopstoryComponentConfig,
  FetchOutputResources,
} from "../types";

export type EasyblocksCanvasState = {
  meta: CompilationMetadata;
  compiled: CompiledShopstoryComponentConfig;
  externalData: FetchOutputResources;
  layoutCompiled?: CompiledShopstoryComponentConfig | null;
  layoutMeta?: CompilationMetadata | null;
  layoutExternalData?: FetchOutputResources;
  layoutName?: string | null;
  layoutId?: string | null;
  formValues: EditorContextType["form"]["values"];
  definitions: EditorContextType["definitions"];
  locale: EditorContextType["contextParams"]["locale"];
  locales: EditorContextType["locales"];
  isEditing: EditorContextType["isEditing"];
  devices: EditorContextType["devices"];
  focussedField: EditorContextType["focussedField"];
  components: Record<string, ComponentType<any>>;
  disableShortcuts: boolean;
};

export type EasyblocksCanvasBridgePayload = Omit<
  EasyblocksCanvasState,
  "components"
>;

export interface EasyblocksCanvasBridge {
  current: EasyblocksCanvasBridgePayload | null;
  listeners: Set<(payload: EasyblocksCanvasBridgePayload) => void>;
  subscribe: (
    fn: (payload: EasyblocksCanvasBridgePayload) => void
  ) => () => void;
  emit: (payload: EasyblocksCanvasBridgePayload) => void;
}

export class CanvasStateStore {
  private snapshot: EasyblocksCanvasState | null = null;
  private listeners = new Set<() => void>();

  getSnapshot = (): EasyblocksCanvasState | null => this.snapshot;

  setState(next: EasyblocksCanvasState | null) {
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}

const EasyblocksCanvasContext = createContext<EasyblocksCanvasState | null>(
  null
);
const EasyblocksCanvasStoreContext = createContext<CanvasStateStore | null>(
  null
);

type EasyblocksCanvasProviderProps = {
  children: ReactNode;
  components: Record<string, ComponentType<any>>;
  useStoreOnly?: boolean;
};

const EasyblocksCanvasProvider: React.FC<EasyblocksCanvasProviderProps> = ({
  children,
  components,
  useStoreOnly = false,
}) => {
  const [state, setState] = useState<EasyblocksCanvasState | null>(null);
  const store = useMemo(() => new CanvasStateStore(), []);
  const componentsRef = useRef(components);
  componentsRef.current = components;
  const useStoreOnlyRef = useRef(useStoreOnly);
  useStoreOnlyRef.current = useStoreOnly;

  useEffect(() => {
    let unsubscribeBridge: (() => void) | null = null;

    const applyNextState = (
      data: Partial<EasyblocksCanvasBridgePayload>,
      mergeWithPrev: boolean
    ) => {
      const prev = store.getSnapshot();
      const next = (
        mergeWithPrev && prev
          ? {
              ...prev,
              ...data,
              components: componentsRef.current,
            }
          : {
              ...data,
              components: componentsRef.current,
            }
      ) as EasyblocksCanvasState;
      store.setState(next);
      if (!useStoreOnlyRef.current) {
        setState(next);
      }
    };

    try {
      const parentWindow =
        window.parent && window.parent !== window
          ? (window.parent as Window & {
              __easyblocksCanvasBridge?: EasyblocksCanvasBridge;
            })
          : null;
      const bridge = parentWindow?.__easyblocksCanvasBridge ?? null;
      if (bridge && typeof bridge.subscribe === "function") {
        unsubscribeBridge = bridge.subscribe((data) => {
          applyNextState(data, false);
        });
      }
    } catch {
      // Cross-origin parent fallback to postMessage
    }

    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === "@easyblocks/canvas-data") {
        const data =
          typeof event.data.data === "string"
            ? JSON.parse(event.data.data)
            : event.data.data;
        applyNextState(data, true);
      }
    };

    window.addEventListener("message", handler);
    return () => {
      if (unsubscribeBridge) {
        unsubscribeBridge();
      }
      window.removeEventListener("message", handler);
    };
  }, [store]);

  return (
    <EasyblocksCanvasStoreContext.Provider value={store}>
      <EasyblocksCanvasContext.Provider value={state}>
        {children}
      </EasyblocksCanvasContext.Provider>
    </EasyblocksCanvasStoreContext.Provider>
  );
};

const useEasyblocksCanvasContext = () => {
  return useContext(EasyblocksCanvasContext);
};

const useEasyblocksCanvasStore = () => {
  return useContext(EasyblocksCanvasStoreContext);
};

const subscribeNoop = () => () => {};
const getNullSnapshot = () => null;

function useEasyblocksCanvasSelector<T>(
  selector: (state: EasyblocksCanvasState | null) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const store = useContext(EasyblocksCanvasStoreContext);
  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;
  const hasPrevRef = useRef(false);
  const prevSliceRef = useRef<T | undefined>(undefined);

  const getSelectedSnapshot = () => {
    const next = selectorRef.current(store ? store.getSnapshot() : null);
    if (
      hasPrevRef.current &&
      isEqualRef.current(prevSliceRef.current as T, next)
    ) {
      return prevSliceRef.current as T;
    }
    hasPrevRef.current = true;
    prevSliceRef.current = next;
    return next;
  };

  return useSyncExternalStore(
    store ? store.subscribe : subscribeNoop,
    getSelectedSnapshot,
    () => selectorRef.current(getNullSnapshot())
  );
}

export {
  EasyblocksCanvasProvider,
  useEasyblocksCanvasContext,
  useEasyblocksCanvasStore,
  useEasyblocksCanvasSelector,
};
