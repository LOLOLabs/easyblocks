import {
  createIndexedDBBackend,
  type Document,
} from "@lololabs/easyblocks-core";
import { SHOWCASE_PAGES } from "./seeds";

export const showcaseBackend = createIndexedDBBackend({
  dbName: "lololabs_easyblocks_official_demo_v3",
});

let seedPromise: Promise<void> | null = null;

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
