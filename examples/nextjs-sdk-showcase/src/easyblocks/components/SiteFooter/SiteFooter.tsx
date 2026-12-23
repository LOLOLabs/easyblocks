"use client";

import React from "react";
import type { NoCodeComponentProps } from "@lololabs/easyblocks-core";

export interface SiteFooterLink {
  label: string;
  href: string;
}

export interface SiteFooterProps extends NoCodeComponentProps {
  brandName?: string;
  tagline?: string;
  links?: SiteFooterLink[];
  copyright?: string;
}

export function SiteFooter({
  brandName = "Easyblocks Editorial",
  tagline = "Composable visual publishing with clean semantic HTML, dynamic routes, and automatic SEO metadata.",
  links = [],
  copyright = "© 2026 Easyblocks SDK Showcase. All rights reserved.",
  __easyblocks,
}: SiteFooterProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (__easyblocks?.isEditing) {
      e.preventDefault();
    }
  };

  return (
    <footer
      style={{
        marginTop: "auto",
        backgroundColor: "#111318",
        color: "#f8f7f4",
        borderTop: "1px solid #262933",
        width: "100%",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "56px clamp(20px, 5vw, 48px) 36px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 32,
            paddingBottom: 36,
            borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontFamily:
                  '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#ffffff",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  backgroundColor: "#e04826",
                  display: "inline-block",
                }}
              />
              <span>{brandName}</span>
            </div>
            {tagline ? (
              <p
                style={{
                  margin: "12px 0 0",
                  fontSize: 14,
                  lineHeight: 1.65,
                  color: "#b8bcc8",
                }}
              >
                {tagline}
              </p>
            ) : null}
          </div>

          {links.length > 0 ? (
            <nav
              aria-label="Footer navigation"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px 28px",
                alignItems: "center",
              }}
            >
              {links.map((link, index) => (
                <a
                  key={`${link.href}-${index}`}
                  href={link.href || "#"}
                  onClick={handleLinkClick}
                  style={{
                    color: "#e4e2dc",
                    textDecoration: "none",
                    fontSize: 14,
                    fontWeight: 500,
                    lineHeight: 1.5,
                  }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ) : null}
        </div>

        <div
          style={{
            paddingTop: 22,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            fontFamily: '"test-soehne-mono", ui-monospace, monospace',
            fontSize: 12,
            color: "#9aa0ae",
          }}
        >
          <span>{copyright}</span>
          <span>Powered by Easyblocks SDK</span>
        </div>
      </div>
    </footer>
  );
}
