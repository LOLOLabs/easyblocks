"use client";

import React from "react";
import {
  getSectionPaintStyle,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";

export interface FeatureListItem {
  title: string;
  description: string;
  badge: string;
  metric: number;
  category: string;
  highlighted: boolean;
  accentColor: string;
  linkUrl: string;
}

export interface FeatureListSectionProps extends NoCodeComponentProps {
  heading?: string;
  subheading?: string;
  layout?: "grid" | "list";
  columns?: "2" | "3";
  backgroundColor?: string;
  padding?: string;
  items?: FeatureListItem[];
}

export function FeatureListSection({
  heading = "Inline Array Items",
  subheading,
  layout = "grid",
  columns = "3",
  backgroundColor = "#f9f8f3",
  padding = "48px",
  items = [],
  __easyblocks,
}: FeatureListSectionProps) {
  const isGrid = layout !== "list";
  const resolvedColumns = columns === "2" ? 2 : 3;

  return (
    <section
      style={{
        ...getSectionPaintStyle(__easyblocks, 320),
        backgroundColor,
        paddingTop: padding,
        paddingBottom: padding,
        paddingLeft: "clamp(20px, 5vw, 72px)",
        paddingRight: "clamp(20px, 5vw, 72px)",
        color: "#111318",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                fontSize: 11,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#e04826",
                marginBottom: 10,
              }}
            >
              <span>BUILT-IN TYPE: &quot;array&quot;</span>
              <span>·</span>
              <span>{items.length} INLINE ITEMS</span>
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: '"test-national-2", Inter, sans-serif',
                fontSize: "clamp(24px, 3.2vw, 36px)",
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                fontWeight: 700,
              }}
            >
              {heading}
            </h2>
            {subheading ? (
              <p
                style={{
                  margin: "10px 0 0",
                  fontSize: 15,
                  lineHeight: 1.6,
                  color: "#525866",
                }}
              >
                {subheading}
              </p>
            ) : null}
          </div>
        </div>

        <div
          style={
            isGrid
              ? {
                  display: "grid",
                  gridTemplateColumns: `repeat(auto-fit, minmax(${
                    resolvedColumns === 2 ? "320px" : "250px"
                  }, 1fr))`,
                  gap: 16,
                }
              : {
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }
          }
        >
          {items.map((item, idx) => {
            const accent = item.accentColor || "#252525";
            return (
              <article
                key={idx}
                style={{
                  background: item.highlighted ? "#111318" : "#ffffff",
                  color: item.highlighted ? "#f9f8f3" : "#111318",
                  border: item.highlighted
                    ? `1px solid ${accent}`
                    : "1px solid #e4e2dc",
                  borderTop: `3px solid ${accent}`,
                  borderRadius: 10,
                  padding: isGrid ? 22 : "18px 22px",
                  display: "flex",
                  flexDirection: isGrid ? "column" : "row",
                  alignItems: isGrid ? "stretch" : "center",
                  justifyContent: "space-between",
                  gap: 14,
                }}
              >
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    {item.badge ? (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          background: item.highlighted
                            ? "rgba(255,255,255,0.14)"
                            : "#f1f0ea",
                          color: item.highlighted ? "#ffffff" : "#252525",
                        }}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                    <span
                      style={{
                        fontFamily:
                          '"test-soehne-mono", ui-monospace, monospace',
                        fontSize: 10,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: item.highlighted ? "#b8bcc8" : "#6b7280",
                      }}
                    >
                      {item.category || "Feature"}
                    </span>
                  </div>

                  <h3
                    style={{
                      margin: 0,
                      fontFamily: '"test-national-2", Inter, sans-serif',
                      fontSize: 18,
                      lineHeight: 1.3,
                      fontWeight: 600,
                    }}
                  >
                    {item.title || `Item ${idx + 1}`}
                  </h3>

                  {item.description ? (
                    <p
                      style={{
                        margin: "8px 0 0",
                        fontSize: 13.5,
                        lineHeight: 1.55,
                        color: item.highlighted ? "#d4d7df" : "#525866",
                      }}
                    >
                      {item.description}
                    </p>
                  ) : null}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingTop: isGrid ? 12 : 0,
                    borderTop: isGrid
                      ? item.highlighted
                        ? "1px solid rgba(255,255,255,0.12)"
                        : "1px solid #efede7"
                      : "none",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      fontFamily: '"test-national-2", Inter, sans-serif',
                      fontSize: 22,
                      fontWeight: 700,
                      color: item.highlighted ? "#ffffff" : accent,
                    }}
                  >
                    {typeof item.metric === "number" ? item.metric : 0}
                  </div>

                  {item.linkUrl ? (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        if (__easyblocks?.isEditing) {
                          e.preventDefault();
                        }
                      }}
                      style={{
                        fontFamily:
                          '"test-soehne-mono", ui-monospace, monospace',
                        fontSize: 11,
                        fontWeight: 600,
                        textDecoration: "none",
                        color: item.highlighted ? "#93c5fd" : "#0574e4",
                      }}
                    >
                      Learn more →
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
