"use client";

import React from "react";
import type { ExternalData, RenderableDocument } from "../types";
import { Easyblocks } from "./Easyblocks";
import { PageSlotProvider } from "./PageSlotContext";

export interface EasyblocksSitePageProps {
  renderablePage: RenderableDocument | null;
  pageExternalData?: ExternalData;
  renderableLayout?: RenderableDocument | null;
  layoutExternalData?: ExternalData;
  components?: Record<string, React.ComponentType<any>>;
  jsonLd?: Record<string, unknown>[];
  fallback?: React.ReactNode;
}

function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function EasyblocksSitePage({
  renderablePage,
  pageExternalData,
  renderableLayout,
  layoutExternalData,
  components,
  jsonLd,
  fallback,
}: EasyblocksSitePageProps) {
  const pageElement = renderablePage ? (
    <Easyblocks
      renderableDocument={renderablePage}
      externalData={pageExternalData}
      components={components}
    />
  ) : (
    fallback ?? null
  );

  const content = renderableLayout?.renderableContent ? (
    <PageSlotProvider value={pageElement}>
      <Easyblocks
        renderableDocument={renderableLayout}
        externalData={layoutExternalData}
        components={components}
      />
    </PageSlotProvider>
  ) : (
    pageElement
  );

  return (
    <React.Fragment>
      {jsonLd && jsonLd.length > 0
        ? jsonLd.map((item, index) => (
            <script
              key={index}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: serializeJsonLd(item) }}
            />
          ))
        : null}
      {content}
    </React.Fragment>
  );
}
