import { CompiledComponentConfig } from "../types";
import {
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

type CompilationCacheEditingMeta = {
  isEditing: boolean;
  breakpointIndex?: string;
  configPrefix: string;
  parentComponentEditingInfo?:
    | EditingInfoComponent
    | EditingInfoComponentCollection;
};

class CompilationCache {
  private cache: Map<string, CompilationCacheItemValue>;
  private editingMeta: Map<string, CompilationCacheEditingMeta>;

  constructor();
  constructor(initialEntries: Array<[string, CompilationCacheItemValue]>);
  constructor(initialEntries?: Array<[string, CompilationCacheItemValue]>) {
    this.cache = initialEntries ? new Map(initialEntries) : new Map();
    this.editingMeta = new Map();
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
  }
}

export { CompilationCache };
export type { CompilationCacheItemValue, CompilationCacheEditingMeta };
