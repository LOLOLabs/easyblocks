import fs from "node:fs/promises";
import path from "node:path";
import {
  createIndexedDBBackend,
  type Backend,
} from "@lololabs/easyblocks-core";
import { createSeedSiteState, type SerializedSiteState } from "./siteSeeds";

const STATE_FILE_PATH = path.join(process.cwd(), ".easyblocks-site-state.json");

function normalizeState(raw: unknown): SerializedSiteState {
  const seed = createSeedSiteState();
  if (!raw || typeof raw !== "object") {
    return seed;
  }

  const candidate = raw as Partial<SerializedSiteState>;

  return {
    documents: Array.isArray(candidate.documents)
      ? candidate.documents
      : seed.documents,
    pages: Array.isArray(candidate.pages) ? candidate.pages : seed.pages,
    layouts: Array.isArray(candidate.layouts)
      ? candidate.layouts
      : seed.layouts,
    redirects: Array.isArray(candidate.redirects)
      ? candidate.redirects
      : seed.redirects,
    siteSettings:
      candidate.siteSettings && typeof candidate.siteSettings === "object"
        ? candidate.siteSettings
        : seed.siteSettings,
  };
}

export async function readServerSiteState(): Promise<SerializedSiteState> {
  try {
    const content = await fs.readFile(STATE_FILE_PATH, "utf-8");
    const parsed = JSON.parse(content);
    return normalizeState(parsed);
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError?.code === "ENOENT" || error instanceof SyntaxError) {
      return createSeedSiteState();
    }
    console.warn(
      "[easyblocks] Failed to read .easyblocks-site-state.json, falling back to seeds:",
      error
    );
    return createSeedSiteState();
  }
}

export async function writeServerSiteState(
  state: SerializedSiteState
): Promise<void> {
  const normalized = normalizeState(state);
  const serialized = JSON.stringify(normalized, null, 2);
  const tempPath = `${STATE_FILE_PATH}.${Date.now()}.tmp`;

  try {
    await fs.writeFile(tempPath, serialized, "utf-8");
    await fs.rename(tempPath, STATE_FILE_PATH);
  } catch {
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    await fs.writeFile(STATE_FILE_PATH, serialized, "utf-8");
  }
}

export async function getServerSiteBackend(): Promise<Backend> {
  const state = await readServerSiteState();
  const backend = createIndexedDBBackend({
    dbName: "easyblocks_server_memory",
  });

  await Promise.all([
    ...state.documents.map((doc) => backend.documents.put(doc)),
    ...state.pages.map((page) => backend.pages.put(page)),
    ...state.layouts.map((layout) => backend.layouts.put(layout)),
    ...state.redirects.map((redir) => backend.redirects.put(redir)),
    backend.siteSettings.save(state.siteSettings),
  ]);

  return backend;
}
