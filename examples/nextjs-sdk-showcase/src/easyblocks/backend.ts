import {
  createIndexedDBBackend,
  type Document,
} from "@lololabs/easyblocks-core";
import { SHOWCASE_PAGES } from "./seeds";

export const showcaseBackend = createIndexedDBBackend({
  dbName: "lololabs_easyblocks_showcase_v4",
});

let seedPromise: Promise<void> | null = null;

/**
 * Ensures all demo documents (`home`, `pricing`, `changelog`) exist in IndexedDB
 * (or in-memory fallback during SSR) before `<EasyblocksEditor />` or `buildDocument()` reads them.
 */
export function ensureShowcaseDocumentsSeeded(): Promise<void> {
  if (typeof window === "undefined") {
    return seedAllMissing();
  }
  if (!seedPromise) {
    seedPromise = seedAllMissing().finally(() => {
      seedPromise = null;
    });
  }
  return seedPromise;
}

async function seedAllMissing(): Promise<void> {
  for (const page of SHOWCASE_PAGES) {
    try {
      await showcaseBackend.documents.get({ id: page.id });
    } catch {
      await showcaseBackend.documents.put(page.createDocument(1));
    }
  }
}

/**
 * Resets a showcase document back to its seeded template while bumping its version,
 * pairing cleanly with `<EasyblocksEditor documentRevision={...} />` in-place reloads.
 */
export async function resetShowcaseDocument(id: string): Promise<Document> {
  const spec = SHOWCASE_PAGES.find((page) => page.id === id);
  if (!spec) {
    throw new Error(`Unknown showcase document "${id}"`);
  }

  let nextVersion = 2;
  try {
    const existing = await showcaseBackend.documents.get({ id });
    nextVersion = (existing.version ?? 1) + 1;
  } catch {
    nextVersion = 1;
  }

  const freshDoc = spec.createDocument(nextVersion);
  return showcaseBackend.documents.put(freshDoc);
}
