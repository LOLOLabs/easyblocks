import {
  Backend,
  Document,
  LayoutRecord,
  LayoutsBackend,
  NoCodeComponentEntry,
  PageRecord,
  PagesBackend,
  RedirectRecord,
  RedirectsBackend,
  SiteSettings,
  SiteSettingsBackend,
  SystemPageType,
  UserDefinedTemplate,
} from "./types";

export interface IndexedDBBackendOptions {
  dbName?: string;
  dbVersion?: number;
  stores?: {
    documents?: string;
    templates?: string;
    pages?: string;
    layouts?: string;
    siteSettings?: string;
    redirects?: string;
  };
  idGenerator?: (prefix: string) => string;
}

const DEFAULT_DB_NAME = "easyblocks_sdk_v1";
const DEFAULT_DB_VERSION = 2;
const DEFAULT_DOCUMENTS_STORE = "documents";
const DEFAULT_TEMPLATES_STORE = "templates";
const DEFAULT_PAGES_STORE = "pages";
const DEFAULT_LAYOUTS_STORE = "layouts";
const DEFAULT_SITE_SETTINGS_STORE = "site_settings";
const DEFAULT_REDIRECTS_STORE = "redirects";

function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === "/") {
    return "/";
  }
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const withoutTrailingSlash = withLeadingSlash.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}

function defaultIdGenerator(prefix: string): string {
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

/**
 * Generic SSR-safe IndexedDB persistence adapter implementing Easyblocks' `Backend` interface,
 * with automatic fallback to an instance-scoped in-memory Map when IndexedDB is unavailable.
 */
export class IndexedDBBackend implements Backend {
  private readonly dbName: string;
  private readonly dbVersion: number;
  private readonly documentsStore: string;
  private readonly templatesStore: string;
  private readonly pagesStore: string;
  private readonly layoutsStore: string;
  private readonly siteSettingsStore: string;
  private readonly redirectsStore: string;
  private readonly generateId: (prefix: string) => string;
  private readonly memoryDocuments = new Map<string, Document>();
  private readonly memoryTemplates = new Map<string, UserDefinedTemplate>();
  private readonly memoryPages = new Map<string, PageRecord>();
  private readonly memoryLayouts = new Map<string, LayoutRecord>();
  private readonly memorySiteSettings = new Map<string, SiteSettings>();
  private readonly memoryRedirects = new Map<string, RedirectRecord>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  constructor(options: IndexedDBBackendOptions = {}) {
    this.dbName = options.dbName ?? DEFAULT_DB_NAME;
    this.dbVersion = options.dbVersion ?? DEFAULT_DB_VERSION;
    this.documentsStore = options.stores?.documents ?? DEFAULT_DOCUMENTS_STORE;
    this.templatesStore = options.stores?.templates ?? DEFAULT_TEMPLATES_STORE;
    this.pagesStore = options.stores?.pages ?? DEFAULT_PAGES_STORE;
    this.layoutsStore = options.stores?.layouts ?? DEFAULT_LAYOUTS_STORE;
    this.siteSettingsStore =
      options.stores?.siteSettings ?? DEFAULT_SITE_SETTINGS_STORE;
    this.redirectsStore = options.stores?.redirects ?? DEFAULT_REDIRECTS_STORE;
    this.generateId = options.idGenerator ?? defaultIdGenerator;
  }

  private openDb(): Promise<IDBDatabase | null> {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return Promise.resolve(null);
    }
    if (this.dbPromise) {
      return this.dbPromise;
    }
    this.dbPromise = new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(this.dbName, this.dbVersion);
        request.onupgradeneeded = () => {
          const db = request.result;
          const stores = [
            this.documentsStore,
            this.templatesStore,
            this.pagesStore,
            this.layoutsStore,
            this.siteSettingsStore,
            this.redirectsStore,
          ];
          for (const storeName of stores) {
            if (!db.objectStoreNames.contains(storeName)) {
              db.createObjectStore(storeName, { keyPath: "id" });
            }
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  private async getRecord<T>(
    storeName: string,
    key: string,
    memoryMap: Map<string, T>
  ): Promise<T | null> {
    const db = await this.openDb();
    if (!db) {
      return memoryMap.get(key) ?? null;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () =>
        reject(req.error ?? new Error("IndexedDB read error"));
    });
  }

  private async getAllRecords<T>(
    storeName: string,
    memoryMap: Map<string, T>
  ): Promise<T[]> {
    const db = await this.openDb();
    if (!db) {
      return Array.from(memoryMap.values());
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[] | undefined) ?? []);
      req.onerror = () =>
        reject(req.error ?? new Error("IndexedDB getAll error"));
    });
  }

  private async putRecord<T extends { id: string }>(
    storeName: string,
    value: T,
    memoryMap: Map<string, T>
  ): Promise<T> {
    memoryMap.set(value.id, value);
    const db = await this.openDb();
    if (!db) {
      return value;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () =>
        reject(req.error ?? new Error("IndexedDB write error"));
    });
  }

  private async deleteRecord<T>(
    storeName: string,
    key: string,
    memoryMap: Map<string, T>
  ): Promise<void> {
    memoryMap.delete(key);
    const db = await this.openDb();
    if (!db) {
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error("IndexedDB delete error"));
    });
  }

  documents = {
    get: async (payload: {
      id: string;
      locale?: string;
    }): Promise<Document> => {
      const doc = await this.getRecord<Document>(
        this.documentsStore,
        payload.id,
        this.memoryDocuments
      );
      if (!doc) {
        throw new Error(`Easyblocks document "${payload.id}" not found`);
      }
      return doc;
    },

    create: async (
      payload: Omit<Document, "id" | "version">
    ): Promise<Document> => {
      const doc: Document = {
        id: this.generateId("doc"),
        version: 1,
        entry: payload.entry,
      };
      return this.putRecord(this.documentsStore, doc, this.memoryDocuments);
    },

    update: async (payload: Document): Promise<Document> => {
      const existing = await this.getRecord<Document>(
        this.documentsStore,
        payload.id,
        this.memoryDocuments
      );
      const nextVersion = Math.max(
        (existing?.version ?? 0) + 1,
        (payload.version ?? 0) + 1
      );
      const updated: Document = {
        id: payload.id,
        version: nextVersion,
        entry: payload.entry,
      };
      return this.putRecord(this.documentsStore, updated, this.memoryDocuments);
    },

    list: async (): Promise<Document[]> => {
      return this.getAllRecords<Document>(
        this.documentsStore,
        this.memoryDocuments
      );
    },

    put: async (doc: Document): Promise<Document> => {
      return this.putRecord(this.documentsStore, doc, this.memoryDocuments);
    },

    delete: async (payload: { id: string }): Promise<void> => {
      await this.deleteRecord(
        this.documentsStore,
        payload.id,
        this.memoryDocuments
      );
    },
  };

  templates = {
    get: async (payload: { id: string }): Promise<UserDefinedTemplate> => {
      const tpl = await this.getRecord<UserDefinedTemplate>(
        this.templatesStore,
        payload.id,
        this.memoryTemplates
      );
      if (!tpl) {
        throw new Error(`Easyblocks template "${payload.id}" not found`);
      }
      return tpl;
    },

    getAll: async (): Promise<UserDefinedTemplate[]> => {
      return this.getAllRecords<UserDefinedTemplate>(
        this.templatesStore,
        this.memoryTemplates
      );
    },

    create: async (payload: {
      label: string;
      entry: NoCodeComponentEntry;
      width?: number;
      widthAuto?: boolean;
    }): Promise<UserDefinedTemplate> => {
      const tpl: UserDefinedTemplate = {
        id: this.generateId("tpl"),
        label: payload.label,
        entry: payload.entry,
        isUserDefined: true,
        width: payload.width,
        widthAuto: payload.widthAuto,
      };
      return this.putRecord(this.templatesStore, tpl, this.memoryTemplates);
    },

    update: async (payload: {
      id: string;
      label: string;
    }): Promise<Omit<UserDefinedTemplate, "entry">> => {
      const existing = await this.getRecord<UserDefinedTemplate>(
        this.templatesStore,
        payload.id,
        this.memoryTemplates
      );
      if (!existing) {
        throw new Error(`Easyblocks template "${payload.id}" not found`);
      }
      const updated: UserDefinedTemplate = {
        ...existing,
        label: payload.label,
      };
      await this.putRecord(this.templatesStore, updated, this.memoryTemplates);
      const { entry: _entry, ...rest } = updated;
      void _entry;
      return rest;
    },

    delete: async (payload: { id: string }): Promise<void> => {
      await this.deleteRecord(
        this.templatesStore,
        payload.id,
        this.memoryTemplates
      );
    },
  };

  pages: PagesBackend = {
    list: async (): Promise<PageRecord[]> => {
      return this.getAllRecords<PageRecord>(this.pagesStore, this.memoryPages);
    },

    get: async (payload: { id: string }): Promise<PageRecord | null> => {
      return this.getRecord<PageRecord>(
        this.pagesStore,
        payload.id,
        this.memoryPages
      );
    },

    getByPath: async (payload: {
      path: string;
      locale?: string;
    }): Promise<PageRecord | null> => {
      const target = normalizePath(payload.path);
      const allPages = await this.getAllRecords<PageRecord>(
        this.pagesStore,
        this.memoryPages
      );
      if (payload.locale) {
        const localizedMatch = allPages.find((page) => {
          const localizedPath = page.localizedPaths?.[payload.locale as string];
          return (
            typeof localizedPath === "string" &&
            normalizePath(localizedPath) === target
          );
        });
        if (localizedMatch) {
          return localizedMatch;
        }
      }
      return (
        allPages.find((page) => normalizePath(page.path) === target) ?? null
      );
    },

    getSystemPage: async (payload: {
      type: SystemPageType;
    }): Promise<PageRecord | null> => {
      const allPages = await this.getAllRecords<PageRecord>(
        this.pagesStore,
        this.memoryPages
      );
      return (
        allPages.find(
          (page) =>
            page.kind === "system" && page.systemPageType === payload.type
        ) ?? null
      );
    },

    create: async (
      payload: Omit<PageRecord, "id" | "createdAt" | "updatedAt"> & {
        id?: string;
      }
    ): Promise<PageRecord> => {
      const now = new Date().toISOString();
      const record: PageRecord = {
        ...payload,
        id: payload.id || this.generateId("page"),
        createdAt: now,
        updatedAt: now,
      };
      return this.putRecord(this.pagesStore, record, this.memoryPages);
    },

    update: async (payload: PageRecord): Promise<PageRecord> => {
      const updated: PageRecord = {
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      return this.putRecord(this.pagesStore, updated, this.memoryPages);
    },

    put: async (payload: PageRecord): Promise<PageRecord> => {
      return this.putRecord(this.pagesStore, payload, this.memoryPages);
    },

    delete: async (payload: { id: string }): Promise<void> => {
      await this.deleteRecord(this.pagesStore, payload.id, this.memoryPages);
    },
  };

  layouts: LayoutsBackend = {
    list: async (): Promise<LayoutRecord[]> => {
      return this.getAllRecords<LayoutRecord>(
        this.layoutsStore,
        this.memoryLayouts
      );
    },

    get: async (payload: { id: string }): Promise<LayoutRecord | null> => {
      return this.getRecord<LayoutRecord>(
        this.layoutsStore,
        payload.id,
        this.memoryLayouts
      );
    },

    getDefault: async (): Promise<LayoutRecord | null> => {
      const allLayouts = await this.getAllRecords<LayoutRecord>(
        this.layoutsStore,
        this.memoryLayouts
      );
      return (
        allLayouts.find((layout) => layout.isDefault === true) ??
        allLayouts[0] ??
        null
      );
    },

    create: async (
      payload: Omit<LayoutRecord, "id" | "createdAt" | "updatedAt"> & {
        id?: string;
      }
    ): Promise<LayoutRecord> => {
      const now = new Date().toISOString();
      const record: LayoutRecord = {
        ...payload,
        id: payload.id || this.generateId("layout"),
        createdAt: now,
        updatedAt: now,
      };
      return this.putRecord(this.layoutsStore, record, this.memoryLayouts);
    },

    update: async (payload: LayoutRecord): Promise<LayoutRecord> => {
      const updated: LayoutRecord = {
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      return this.putRecord(this.layoutsStore, updated, this.memoryLayouts);
    },

    put: async (payload: LayoutRecord): Promise<LayoutRecord> => {
      return this.putRecord(this.layoutsStore, payload, this.memoryLayouts);
    },

    delete: async (payload: { id: string }): Promise<void> => {
      await this.deleteRecord(
        this.layoutsStore,
        payload.id,
        this.memoryLayouts
      );
    },
  };

  siteSettings: SiteSettingsBackend = {
    get: async (): Promise<SiteSettings | null> => {
      const defaultRecord = await this.getRecord<SiteSettings>(
        this.siteSettingsStore,
        "default",
        this.memorySiteSettings
      );
      if (defaultRecord) {
        return defaultRecord;
      }
      const all = await this.getAllRecords<SiteSettings>(
        this.siteSettingsStore,
        this.memorySiteSettings
      );
      return all[0] ?? null;
    },

    save: async (payload: SiteSettings): Promise<SiteSettings> => {
      const record: SiteSettings = {
        ...payload,
        id: payload.id || "default",
        updatedAt: new Date().toISOString(),
      };
      return this.putRecord(
        this.siteSettingsStore,
        record,
        this.memorySiteSettings
      );
    },
  };

  redirects: RedirectsBackend = {
    list: async (): Promise<RedirectRecord[]> => {
      return this.getAllRecords<RedirectRecord>(
        this.redirectsStore,
        this.memoryRedirects
      );
    },

    get: async (payload: { id: string }): Promise<RedirectRecord | null> => {
      return this.getRecord<RedirectRecord>(
        this.redirectsStore,
        payload.id,
        this.memoryRedirects
      );
    },

    create: async (
      payload: Omit<RedirectRecord, "id" | "createdAt"> & { id?: string }
    ): Promise<RedirectRecord> => {
      const record: RedirectRecord = {
        ...payload,
        id: payload.id || this.generateId("redir"),
        createdAt: new Date().toISOString(),
      };
      return this.putRecord(this.redirectsStore, record, this.memoryRedirects);
    },

    update: async (payload: RedirectRecord): Promise<RedirectRecord> => {
      return this.putRecord(this.redirectsStore, payload, this.memoryRedirects);
    },

    put: async (payload: RedirectRecord): Promise<RedirectRecord> => {
      return this.putRecord(this.redirectsStore, payload, this.memoryRedirects);
    },

    delete: async (payload: { id: string }): Promise<void> => {
      await this.deleteRecord(
        this.redirectsStore,
        payload.id,
        this.memoryRedirects
      );
    },
  };
}

export function createIndexedDBBackend(
  options?: IndexedDBBackendOptions
): IndexedDBBackend {
  return new IndexedDBBackend(options);
}
