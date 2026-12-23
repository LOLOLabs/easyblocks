import {
  createIndexedDBBackend,
  type Document,
} from "@lololabs/easyblocks-core";
import { SHOWCASE_PAGES } from "./seeds";
import { createSeedSiteState, type SerializedSiteState } from "./siteSeeds";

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
  // 1. Seed legacy showcase demo documents
  for (const page of SHOWCASE_PAGES) {
    try {
      await showcaseBackend.documents.get({ id: page.id });
    } catch {
      await showcaseBackend.documents.put(page.createDocument(1));
    }
  }

  // 2. Seed multi-page site documents, layouts, pages, redirects, and siteSettings
  const siteSeed = createSeedSiteState();
  for (const doc of siteSeed.documents) {
    try {
      await showcaseBackend.documents.get({ id: doc.id });
    } catch {
      await showcaseBackend.documents.put(doc);
    }
  }

  const existingLayouts = await showcaseBackend.layouts.list();
  if (existingLayouts.length === 0) {
    for (const layout of siteSeed.layouts) {
      await showcaseBackend.layouts.put(layout);
    }
  }

  const existingPages = await showcaseBackend.pages.list();
  if (existingPages.length === 0) {
    for (const page of siteSeed.pages) {
      await showcaseBackend.pages.put(page);
    }
  }

  const existingSettings = await showcaseBackend.siteSettings.get();
  if (!existingSettings) {
    await showcaseBackend.siteSettings.save(siteSeed.siteSettings);
  }

  const existingRedirects = await showcaseBackend.redirects.list();
  if (existingRedirects.length === 0) {
    for (const redir of siteSeed.redirects) {
      await showcaseBackend.redirects.put(redir);
    }
  }
}

export async function exportSiteStateFromBackend(): Promise<SerializedSiteState | null> {
  const [documents, pages, layouts, redirects, siteSettings] =
    await Promise.all([
      showcaseBackend.documents.list(),
      showcaseBackend.pages.list(),
      showcaseBackend.layouts.list(),
      showcaseBackend.redirects.list(),
      showcaseBackend.siteSettings.get(),
    ]);

  if (!siteSettings) {
    return null;
  }

  return {
    documents,
    pages,
    layouts,
    redirects,
    siteSettings,
  };
}

export async function syncShowcaseSiteStateToServer(): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const state = await exportSiteStateFromBackend();
    if (!state) return;
    await fetch("/api/site/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });
  } catch (err) {
    console.warn("Could not sync site state to server SSR store:", err);
  }
}

export async function resetShowcaseDocument(id: string): Promise<Document> {
  const spec = SHOWCASE_PAGES.find((page) => page.id === id);
  if (spec) {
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

  const siteSeed = createSeedSiteState();
  const seedDoc = siteSeed.documents.find((d) => d.id === id);
  if (!seedDoc) {
    throw new Error(`Unknown showcase document "${id}"`);
  }

  let nextVersion = 2;
  try {
    const existing = await showcaseBackend.documents.get({ id });
    nextVersion = (existing.version ?? 1) + 1;
  } catch {
    nextVersion = 1;
  }

  const updated = await showcaseBackend.documents.put({
    ...seedDoc,
    version: nextVersion,
  });
  await syncShowcaseSiteStateToServer();
  return updated;
}
