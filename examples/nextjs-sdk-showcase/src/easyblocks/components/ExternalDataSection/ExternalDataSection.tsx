"use client";

import React from "react";
import {
  getSectionPaintStyle,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";
import type { ShopifyProduct } from "@/data/shopify";
import { formatPrice } from "@/data/shopify/formatPrice";

export interface CuratedExternalItem {
  product?: ShopifyProduct;
  customBadge?: string;
  showPrice?: boolean;
}

export interface ExternalDataSectionProps extends NoCodeComponentProps {
  heading?: string;
  subheading?: string;
  pickerNote?: string;
  backgroundColor?: string;
  featuredProduct?: ShopifyProduct;
  curatedItems?: CuratedExternalItem[];
}

export function ExternalDataSection({
  heading = "External Data Sources",
  subheading,
  pickerNote = "ExternalDataPicker (Table)",
  backgroundColor = "#f1f0ea",
  featuredProduct,
  curatedItems = [],
  __easyblocks,
}: ExternalDataSectionProps) {
  return (
    <section
      style={{
        ...getSectionPaintStyle(__easyblocks, 360),
        backgroundColor,
        paddingTop: 48,
        paddingBottom: 48,
        paddingLeft: "clamp(20px, 5vw, 72px)",
        paddingRight: "clamp(20px, 5vw, 72px)",
        color: "#111318",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ marginBottom: 24, maxWidth: 720 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 10px",
              borderRadius: 999,
              background: "#111318",
              color: "#ffffff",
              fontFamily: '"test-soehne-mono", ui-monospace, monospace',
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: 12,
            }}
          >
            {pickerNote}
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: '"test-national-2", Inter, sans-serif',
              fontSize: "clamp(24px, 3vw, 34px)",
              lineHeight: 1.15,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            {heading}
          </h2>
          {subheading ? (
            <p
              style={{
                margin: "10px 0 0",
                fontSize: 14.5,
                lineHeight: 1.6,
                color: "#525866",
              }}
            >
              {subheading}
            </p>
          ) : null}
        </div>

        {/* Featured external product spotlight */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            background: "#ffffff",
            border: "1px solid #e4e2dc",
            borderRadius: 12,
            overflow: "hidden",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              background: "#f8f7f4",
              minHeight: 220,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {featuredProduct?.primaryImage?.mediaObject?.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={featuredProduct.primaryImage.mediaObject.src}
                alt={featuredProduct.title}
                style={{
                  width: "100%",
                  height: "100%",
                  maxHeight: 300,
                  objectFit: "cover",
                  display: "block",
                }}
              />
            ) : (
              <span style={{ fontSize: 13, color: "#6b7280" }}>
                No featured product selected
              </span>
            )}
          </div>

          <div
            style={{
              padding: "24px 28px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <span
              style={{
                fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                fontSize: 10,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#e04826",
                fontWeight: 700,
              }}
            >
              Featured External Record
            </span>
            {featuredProduct ? (
              <>
                <h3
                  style={{
                    margin: 0,
                    fontFamily: '"test-national-2", Inter, sans-serif',
                    fontSize: 22,
                    fontWeight: 700,
                    lineHeight: 1.25,
                  }}
                >
                  {featuredProduct.title}
                </h3>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <strong style={{ fontSize: 18 }}>
                    {formatPrice(featuredProduct.price)}
                  </strong>
                  {featuredProduct.tags?.[0] ? (
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "#f1f0ea",
                        fontSize: 11,
                        textTransform: "uppercase",
                        fontWeight: 600,
                      }}
                    >
                      {featuredProduct.tags[0]}
                    </span>
                  ) : null}
                </div>
                <code
                  style={{
                    fontSize: 11,
                    color: "#525866",
                    background: "#f8f7f4",
                    padding: "4px 8px",
                    borderRadius: 4,
                    width: "fit-content",
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {featuredProduct.id}
                </code>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 14, color: "#6b7280" }}>
                Click this section in Studio and pick a product from the
                Featured Product picker in the right sidebar.
              </p>
            )}
          </div>
        </div>

        {/* Array of external products */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {curatedItems.map((item, idx) => {
            const prod = item.product;
            return (
              <article
                key={idx}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e2dc",
                  borderRadius: 10,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    height: 160,
                    background: "#f8f7f4",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                  }}
                >
                  {prod?.primaryImage?.mediaObject?.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prod.primaryImage.mediaObject.src}
                      alt={prod.title}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : (
                    <span
                      style={{
                        fontSize: 12,
                        color: "#6b7280",
                        padding: 12,
                        textAlign: "center",
                      }}
                    >
                      Pick a product in sidebar → Curated Products #{idx + 1}
                    </span>
                  )}
                  {item.customBadge ? (
                    <span
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 10,
                        padding: "3px 8px",
                        borderRadius: 4,
                        background: "#111318",
                        color: "#ffffff",
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {item.customBadge}
                    </span>
                  ) : null}
                </div>

                <div style={{ padding: 14 }}>
                  <div
                    style={{
                      fontFamily: '"test-national-2", Inter, sans-serif',
                      fontSize: 14,
                      fontWeight: 600,
                      lineHeight: 1.35,
                    }}
                  >
                    {prod ? prod.title : "Unassigned item"}
                  </div>
                  {prod && item.showPrice !== false ? (
                    <div
                      style={{
                        marginTop: 6,
                        fontFamily:
                          '"test-soehne-mono", ui-monospace, monospace',
                        fontSize: 12,
                        color: "#525866",
                      }}
                    >
                      {formatPrice(prod.price)}
                    </div>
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
