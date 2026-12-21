import {
  CompiledComponentConfig,
  ExternalWithSchemaProp,
  NoCodeComponentEntry,
  SerializedRenderableComponentDefinition,
} from "../types";
import {
  ContextProps,
  EditingInfoComponent,
  EditingInfoComponentCollection,
  InternalEditingInfo,
} from "./types";

type CompilationCacheItemValue = {
  /**
   * Values compared during compilation to determine if component has changed
   */
  values: {
    values: { _id: string; _component: string } & Record<string, any>;
    params: Record<string, any>;
  };
  valuesAfterAuto: {
    values: { _id: string; _component: string } & Record<string, any>;
    params: Record<string, any>;
  };
  compiledValues: Record<string, any>;
  compiledConfig: CompiledComponentConfig;
  contextProps: { [componentName in string]: Record<string, any> };
  // TODO: editor only????
  editingContextProps?: InternalEditingInfo["components"];
};

type UsedDefinitionsSnapshot = {
  components: SerializedRenderableComponentDefinition[];
  actions: any[];
  links: any[];
  textModifiers: any[];
};

type CompilationCacheEditingMeta = {
  isEditing: boolean;
  breakpointIndex?: string;
  configPrefix: string;
  parentComponentEditingInfo?:
    | EditingInfoComponent
    | EditingInfoComponentCollection;
  normalizedInput?: NoCodeComponentEntry;
  contextProps?: ContextProps;
  fullConfigAfterAuto?: NoCodeComponentEntry;
  usedDefinitions?: UsedDefinitionsSnapshot;
};

class CompilationCache {
  private cache: Map<string, CompilationCacheItemValue>;
  private editingMeta: Map<string, CompilationCacheEditingMeta>;
  private normalizedNodeCache: Map<
    string,
    WeakMap<NoCodeComponentEntry, NoCodeComponentEntry>
  >;
  private externalsCache: Map<
    string,
    WeakMap<NoCodeComponentEntry, ExternalWithSchemaProp[]>
  >;

  constructor();
  constructor(initialEntries: Array<[string, CompilationCacheItemValue]>);
  constructor(initialEntries?: Array<[string, CompilationCacheItemValue]>) {
    this.cache = initialEntries ? new Map(initialEntries) : new Map();
    this.editingMeta = new Map();
    this.normalizedNodeCache = new Map();
    this.externalsCache = new Map();
  }

  get(key: string): CompilationCacheItemValue | undefined {
    return this.cache.get(key);
  }

  set(key: string, entry: CompilationCacheItemValue): void {
    this.cache.set(key, entry);
  }

  getEditingMeta(key: string): CompilationCacheEditingMeta | undefined {
    return this.editingMeta.get(key);
  }

  setEditingMeta(key: string, meta: CompilationCacheEditingMeta): void {
    this.editingMeta.set(key, meta);
  }

  getNormalized(
    locale: string,
    node: NoCodeComponentEntry
  ): NoCodeComponentEntry | undefined {
    return this.normalizedNodeCache.get(locale)?.get(node);
  }

  setNormalized(
    locale: string,
    node: NoCodeComponentEntry,
    normalized: NoCodeComponentEntry
  ): void {
    let map = this.normalizedNodeCache.get(locale);
    if (!map) {
      map = new WeakMap();
      this.normalizedNodeCache.set(locale, map);
    }
    map.set(node, normalized);
  }

  getExternals(
    locale: string,
    node: NoCodeComponentEntry
  ): ExternalWithSchemaProp[] | undefined {
    return this.externalsCache.get(locale)?.get(node);
  }

  setExternals(
    locale: string,
    node: NoCodeComponentEntry,
    list: ExternalWithSchemaProp[]
  ): void {
    let map = this.externalsCache.get(locale);
    if (!map) {
      map = new WeakMap();
      this.externalsCache.set(locale, map);
    }
    map.set(node, list);
  }

  get count(): number {
    return this.cache.size;
  }

  remove(path: string) {
    this.cache.delete(path);
    this.editingMeta.delete(path);
  }

  clear() {
    this.cache.clear();
    this.editingMeta.clear();
    this.normalizedNodeCache.clear();
    this.externalsCache.clear();
  }
}

export { CompilationCache };
export type {
  CompilationCacheItemValue,
  CompilationCacheEditingMeta,
  UsedDefinitionsSnapshot,
};
