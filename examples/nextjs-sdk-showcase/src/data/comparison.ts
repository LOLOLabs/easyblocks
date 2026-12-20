export type ComparisonCategory =
  | "Runtime & Perf"
  | "Canvas Architecture"
  | "React 19 & DX"
  | "Studio UX & Themes";

export interface SdkImprovement {
  id: string;
  category: ComparisonCategory;
  title: string;
  metric: string;
  beforeLabel: string;
  beforeDetail: string;
  afterLabel: string;
  afterDetail: string;
  sdkApi: string;
  demoRoute: string;
  demoLabel: string;
}

export const COMPARISON_CATEGORIES: Array<"All" | ComparisonCategory> = [
  "All",
  "Canvas Architecture",
  "Runtime & Perf",
  "Studio UX & Themes",
  "React 19 & DX",
];

export const SDK_IMPROVEMENTS: SdkImprovement[] = [
  {
    id: "zero-copy-bridge",
    category: "Canvas Architecture",
    title: "rAF-Coalesced Zero-Copy Canvas Bridge",
    metric: "Shared Memory · 1 frame/tick",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Serialized every state mutation via cross-frame window.postMessage structured cloning, causing lag spikes on large documents and orphan listeners on unmount.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Publishes coalesced updates over same-origin window.parent.__easyblocksCanvasBridge with automatic postMessage fallback and deterministic bridge cleanup on unmount.",
    sdkApi: "window.__easyblocksCanvasBridge",
    demoRoute: "/studio",
    demoLabel: "Inspect Bridge Telemetry",
  },
  {
    id: "standalone-canvas",
    category: "Canvas Architecture",
    title: "Dedicated 34.7 KB Standalone Canvas Package",
    metric: "34.7 KB · Zero Editor Deps",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Re-using <EasyblocksEditor /> on the canvas route forced the iframe to download the entire editor UI, styled-components, final-form, and sidebar widgets.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Ships @lololabs/easyblocks-canvas (<EasyblocksCanvasRuntime />) backed by a selective CanvasRuntimeStore and WeakMap Stitches cache—unrelated blocks never re-render.",
    sdkApi: "@lololabs/easyblocks-canvas",
    demoRoute: "/canvas",
    demoLabel: "Inspect Canvas Route",
  },
  {
    id: "instant-page-switch",
    category: "Studio UX & Themes",
    title: "Zero-Reload Multi-Page Switching & Revisions",
    metric: "0 Iframe Reloads",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Switching documents or resetting content required full route reloads or remounting the canvas iframe, losing scroll/canvas warmth and risking dropped saves.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Exposes documentRevision + window.editorWindowAPI.flushSave() alongside cancelled-safe document loading, resetting compilation cache and history in-place.",
    sdkApi: "documentRevision + flushSave()",
    demoRoute: "/studio",
    demoLabel: "Switch Pages in Studio",
  },
  {
    id: "idle-autosave",
    category: "Runtime & Perf",
    title: "O(1) Dirty Checking & Non-Terminal Idle Autosave",
    metric: "No Stale Save Lockout",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Deep-serialized form state on every change tick and could disable subsequent autosave loops after an imperative flush or initial document transition.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Uses O(1) lastSavedValuesRef short-circuits, requestIdleCallback scheduling (2s timeout), lastInitialKeyRef reset guards, and non-terminal flushSave().",
    sdkApi: "useDataSaver + EditorHistory.reset",
    demoRoute: "/studio",
    demoLabel: "Test Flush Save Live",
  },
  {
    id: "container-embedding",
    category: "Studio UX & Themes",
    title: "Container Embedding & Stage Theme Presets",
    metric: "Classic Properties · Studio Stage",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Hardcoded 100vh full-viewport assumptions clipped inside host admin shells.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Adds heightMode='container' | 'full' | 'viewport', dot-grid stage or classic backdrop via theme='studio' | 'classic', and preserves the classic 240px Properties inspector.",
    sdkApi: "heightMode & theme props",
    demoRoute: "/studio",
    demoLabel: "Toggle Studio / Classic",
  },
  {
    id: "paint-containment",
    category: "Runtime & Perf",
    title: "Offscreen Section Paint Containment & Memoized Builders",
    metric: "content-visibility: auto",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Re-painted and re-rendered entire section trees on selection changes and inline keystrokes across long landing pages.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Wraps ComponentBuilder with React.memo shallow prop comparison, passive rAF viewport width updates, structural MetadataProvider caching, and getSectionPaintStyle().",
    sdkApi: "getSectionPaintStyle()",
    demoRoute: "/preview",
    demoLabel: "Inspect Preview DOM",
  },
  {
    id: "react-19-esm",
    category: "React 19 & DX",
    title: "Native React 16.8–19 Support & Self-Contained Design System",
    metric: "ESM + CJS + NodeNext .d.ts",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Locked to React <=18 peers, leaked private @easyblocks/design-system workspace imports, used POSIX-only build scripts, and shipped extensionless NodeNext .d.ts.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Bundles @easyblocks/design-system inside @lololabs/easyblocks-editor, supports React 19 safely (unstable_batchedUpdates guard), and passes NodeNext & Bundler typechecking.",
    sdkApi: "peerDependencies: React 16–19",
    demoRoute: "/packages",
    demoLabel: "View Package Specs",
  },
  {
    id: "render-box-helpers",
    category: "React 19 & DX",
    title: "First-Class renderBox & resolveTextValue Helpers",
    metric: "Zero ForwardRef Pitfalls",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Developers accidentally rendered compiled ForwardRef <Box /> objects as JSX constructors or missed `{ value: string }` vs string text normalization.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Exports ergonomic renderBox(Root, extraProps, children) and resolveTextValue(prop) directly from @lololabs/easyblocks-core.",
    sdkApi: "renderBox / resolveTextValue",
    demoRoute: "/preview",
    demoLabel: "See Rendered Sections",
  },
  {
    id: "indexeddb-backend",
    category: "React 19 & DX",
    title: "Generic SSR-Safe IndexedDB Backend Adapter",
    metric: "Local-First + SSR Safe",
    beforeLabel: "Original / Swell Easyblocks",
    beforeDetail:
      "Required bespoke storage boilerplate or Easyblocks Cloud SaaS tokens just to persist local builder documents cleanly during Next.js SSR and hydration.",
    afterLabel: "LOLOLabs SDK v1.0.0",
    afterDetail:
      "Ships IndexedDBBackend / createIndexedDBBackend in @lololabs/easyblocks-core with automatic Map fallback when window.indexedDB is unavailable.",
    sdkApi: "createIndexedDBBackend()",
    demoRoute: "/studio",
    demoLabel: "Edit & Persist in IndexedDB",
  },
];

export interface SdkCodeSnippet {
  id: string;
  label: string;
  filename: string;
  packageTag: string;
  summary: string;
  code: string;
}

export const SDK_CODE_SNIPPETS: SdkCodeSnippet[] = [
  {
    id: "editor-host",
    label: "Host Studio",
    filename: "src/components/StudioWorkspace.tsx",
    packageTag: "@lololabs/easyblocks-editor",
    summary:
      "Embed inside a custom 56px top bar with heightMode='container', flushSave() page switching, documentRevision resets, and live theme toggling.",
    code: `import { EasyblocksEditor } from "@lololabs/easyblocks-editor";
import { easyblocksConfig } from "@/easyblocks/config";
import { easyblocksComponents } from "@/easyblocks/components";

const switchPage = async (nextId: string) => {
  await window.editorWindowAPI?.flushSave?.();
  setActiveDocId(nextId); // 0 iframe reloads!
};

<div style={{ flex: 1, minHeight: 0 }}>
  <EasyblocksEditor
    config={easyblocksConfig}
    components={easyblocksComponents}
    documentId={activeDocId}
    documentRevision={documentRevision}
    heightMode="container"
    theme={theme} // "studio" | "classic"
    canvasURL="/canvas"
    readOnly={false}
  />
</div>`,
  },
  {
    id: "canvas-route",
    label: "Canvas Route",
    filename: "src/app/canvas/page.tsx",
    packageTag: "@lololabs/easyblocks-canvas",
    summary:
      "Dedicated iframe route importing zero editor UI, styled-components, or final-form. Subscribes directly to window.parent.__easyblocksCanvasBridge.",
    code: `"use client";
import { EasyblocksCanvasRuntime } from "@lololabs/easyblocks-canvas";
import { easyblocksComponents } from "@/easyblocks/components";

export default function CanvasPage() {
  return (
    <EasyblocksCanvasRuntime
      components={easyblocksComponents}
      loadingFallback={<div>Hydrating canvas runtime…</div>}
    />
  );
}`,
  },
  {
    id: "block-renderer",
    label: "Block Renderer",
    filename: "src/easyblocks/components.tsx",
    packageTag: "@lololabs/easyblocks-core",
    summary:
      "Combine renderBox, resolveTextValue, and getSectionPaintStyle so compiled ForwardRef <Box /> elements stay type-safe and skip offscreen paint work.",
    code: `import {
  renderBox,
  resolveTextValue,
  getSectionPaintStyle,
  type EasyblocksBoxElement,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";

export function HeroBannerRenderer({
  Root,
  headline,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  headline?: unknown;
}) {
  return renderBox(
    Root,
    {
      as: "section",
      style: getSectionPaintStyle(__easyblocks, 420),
    },
    <h1>{resolveTextValue(headline)}</h1>
  );
}`,
  },
  {
    id: "indexeddb-preview",
    label: "IndexedDB & Preview",
    filename: "src/easyblocks/backend.ts + PreviewClient.tsx",
    packageTag: "@lololabs/easyblocks-core",
    summary:
      "Persist documents locally with SSR-safe IndexedDBBackend, compile via buildDocument(), and render cleanly with <Easyblocks />.",
    code: `import {
  buildDocument,
  createIndexedDBBackend,
  Easyblocks,
} from "@lololabs/easyblocks-core";

export const backend = createIndexedDBBackend({
  dbName: "lololabs_easyblocks_showcase_v1",
});

const { renderableDocument } = await buildDocument({
  documentId: "home",
  config: easyblocksConfig,
  locale: "en-US", // or "es-ES"
});

<Easyblocks
  renderableDocument={renderableDocument}
  components={easyblocksComponents}
/>;`,
  },
];
