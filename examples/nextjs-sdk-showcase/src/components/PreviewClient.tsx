"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Easyblocks,
  buildDocument,
  easyblocksGetCssText,
  type ExternalData,
  type RenderableDocument,
} from "@lololabs/easyblocks-core";
import { Code2, Globe, PenTool } from "lucide-react";
import { ensureShowcaseDocumentsSeeded } from "@/easyblocks/backend";
import { easyblocksComponents } from "@/easyblocks/components";
import { easyblocksConfig } from "@/easyblocks/config";
import { SHOWCASE_PAGES } from "@/easyblocks/seeds";
import { myCustomFetch } from "@/easyblocks/widgets";
import { SiteNav } from "./SiteNav";

export function PreviewClient() {
  const searchParams = useSearchParams();
  const initialDocParam = searchParams.get("doc");
  const initialDoc = SHOWCASE_PAGES.some((p) => p.id === initialDocParam)
    ? (initialDocParam as string)
    : "home";

  const [activeDocId, setActiveDocId] = useState(initialDoc);
  const [locale, setLocale] = useState<"en-US" | "de-DE">("en-US");
  const [renderable, setRenderable] = useState<RenderableDocument | null>(null);
  const [externalData, setExternalData] = useState<ExternalData>({});
  const [showInspector, setShowInspector] = useState(false);
  const [cssSnapshot, setCssSnapshot] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);

    async function loadAndCompile() {
      await ensureShowcaseDocumentsSeeded();
      const result = await buildDocument({
        documentId: activeDocId,
        config: easyblocksConfig,
        locale,
      });
      const fetchedExternal = await myCustomFetch(result.externalData);
      if (!cancelled) {
        setRenderable(result.renderableDocument);
        setExternalData(fetchedExternal);
      }
    }

    loadAndCompile().catch((err) => {
      if (!cancelled) {
        setRenderable(null);
        setError(
          err instanceof Error ? err.message : "Failed to build document"
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeDocId, locale]);

  useEffect(() => {
    if (showInspector && renderable) {
      setCssSnapshot(easyblocksGetCssText());
    }
  }, [showInspector, renderable]);

  return (
    <div>
      <SiteNav />

      <div className="eb-preview-bar">
        <div className="eb-preview-bar-inner">
          <div className="eb-preview-controls">
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 11,
                fontWeight: 700,
                color: "var(--ink-subtle)",
                textTransform: "uppercase",
              }}
            >
              Document:
            </span>
            {SHOWCASE_PAGES.map((page) => (
              <button
                key={page.id}
                type="button"
                onClick={() => setActiveDocId(page.id)}
                className={`eb-preview-pill${
                  activeDocId === page.id ? " is-active" : ""
                }`}
              >
                {page.title}
              </button>
            ))}
          </div>

          <div className="eb-preview-controls">
            <Globe size={14} color="#525866" />
            {(["en-US", "de-DE"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                className={`eb-preview-pill${
                  locale === code ? " is-active" : ""
                }`}
              >
                {code}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowInspector((prev) => !prev)}
              className={`eb-preview-pill${showInspector ? " is-active" : ""}`}
            >
              <Code2 size={14} />
              <span>{showInspector ? "Hide Inspector" : "Inspect Output"}</span>
            </button>

            <Link
              href={`/studio?doc=${encodeURIComponent(activeDocId)}`}
              className="eb-preview-pill is-active"
              style={{ background: "#e04826", borderColor: "#e04826" }}
            >
              <PenTool size={13} />
              <span>Edit in Studio</span>
            </Link>
          </div>
        </div>
      </div>

      {showInspector && renderable ? (
        <div className="eb-inspector-drawer">
          <div style={{ marginBottom: 10, color: "#6ee7b7" }}>
            buildDocument(&#123; documentId: &quot;{activeDocId}&quot;, locale:
            &quot;
            {locale}&quot; &#125;) · Stitches CSS length: {cssSnapshot.length}{" "}
            chars
          </div>
          <pre style={{ margin: 0, maxHeight: 280, overflow: "auto" }}>
            {JSON.stringify(
              {
                locale,
                sections:
                  renderable.renderableContent?.components?.data?.length ?? 0,
                stitchesCssPreview: cssSnapshot.slice(0, 600),
                configAfterAuto: renderable.configAfterAuto,
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : null}

      {error ? (
        <div style={{ padding: 48, textAlign: "center", color: "#b91c1c" }}>
          {error}
        </div>
      ) : renderable ? (
        <div className="eb-preview-stage">
          <Easyblocks
            renderableDocument={renderable}
            externalData={externalData}
            components={easyblocksComponents}
          />
        </div>
      ) : (
        <div
          style={{
            padding: 64,
            textAlign: "center",
            fontFamily: "var(--font-mono)",
            fontSize: 13,
            color: "var(--ink-muted)",
          }}
        >
          Compiling &quot;{activeDocId}&quot; ({locale}) via buildDocument()…
        </div>
      )}
    </div>
  );
}
