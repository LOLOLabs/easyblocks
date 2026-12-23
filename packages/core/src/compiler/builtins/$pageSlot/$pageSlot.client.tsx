"use client";

import React from "react";
import { usePageSlotContent } from "../../../components/PageSlotContext";
import type { PageSlotTag } from "./$pageSlot";

const ALLOWED_TAGS: ReadonlyArray<PageSlotTag> = [
  "main",
  "section",
  "article",
  "div",
];

export interface PageSlotClientProps {
  tag?: PageSlotTag;
  Root?: React.ReactElement;
  __easyblocks?: {
    isEditing?: boolean;
  };
}

export function PageSlotClient(props: PageSlotClientProps) {
  const { tag, Root } = props;
  const slotContent = usePageSlotContent();

  const Tag: PageSlotTag = tag && ALLOWED_TAGS.includes(tag) ? tag : "main";

  if (slotContent !== undefined) {
    if (Root) {
      return (
        <Root.type {...Root.props} as={Tag}>
          {slotContent}
        </Root.type>
      );
    }

    return <Tag>{slotContent}</Tag>;
  }

  const placeholder = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        minHeight: "120px",
        padding: "24px",
        boxSizing: "border-box",
        border: "2px dashed #94a3b8",
        borderRadius: "8px",
        backgroundColor: "rgba(148, 163, 184, 0.08)",
        color: "#475569",
        textAlign: "center",
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <strong style={{ fontSize: "14px", fontWeight: 600, color: "#1e293b" }}>
        Page Content Slot
      </strong>
      <span style={{ fontSize: "12px", marginTop: "4px", color: "#64748b" }}>
        Active page sections render here
      </span>
    </div>
  );

  if (Root) {
    return (
      <Root.type {...Root.props} as={Tag}>
        {placeholder}
      </Root.type>
    );
  }

  return <Tag>{placeholder}</Tag>;
}
