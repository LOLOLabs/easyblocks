"use client";

import React from "react";
import type { NoCodeComponentProps } from "@lololabs/easyblocks-core";

export interface SiteHeaderLink {
  label: string;
  href: string;
}

export interface SiteHeaderProps extends NoCodeComponentProps {
  brandName?: string;
  brandHref?: string;
  links?: SiteHeaderLink[];
  ctaLabel?: string;
  ctaHref?: string;
  sticky?: boolean;
}

export function SiteHeader({
  brandName = "Easyblocks Editorial",
  brandHref = "/site",
  links = [],
  ctaLabel,
  ctaHref = "/",
  sticky = true,
  __easyblocks,
}: SiteHeaderProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (__easyblocks?.isEditing) {
      e.preventDefault();
    }
  };

  return (
    <header
      style={{
        position: sticky ? "sticky" : "relative",
        top: 0,
        zIndex: 40,
        backgroundColor: "rgba(248, 247, 244, 0.94)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid #e4e2dc",
        width: "100%",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "14px clamp(20px, 5vw, 48px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 20,
          flexWrap: "wrap",
        }}
      >
        <a
          href={brandHref || "/site"}
          onClick={handleLinkClick}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
            color: "#111318",
            fontFamily:
              '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
            fontSize: 17,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            whiteSpace: "nowrap",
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
              flexShrink: 0,
            }}
          />
          <span>{brandName}</span>
        </a>

        <nav
          aria-label="Primary navigation"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "clamp(14px, 2.5vw, 28px)",
            flexWrap: "wrap",
          }}
        >
          {links.map((link, index) => (
            <a
              key={`${link.href}-${index}`}
              href={link.href || "#"}
              onClick={handleLinkClick}
              style={{
                textDecoration: "none",
                color: "#3f4450",
                fontFamily:
                  '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                fontSize: 14,
                fontWeight: 500,
                lineHeight: 1.4,
                whiteSpace: "nowrap",
              }}
            >
              {link.label}
            </a>
          ))}

          {ctaLabel ? (
            <a
              href={ctaHref || "/"}
              onClick={handleLinkClick}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "9px 16px",
                borderRadius: 8,
                backgroundColor: "#111318",
                color: "#f8f7f4",
                textDecoration: "none",
                fontFamily:
                  '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                fontSize: 13.5,
                fontWeight: 600,
                lineHeight: 1,
                whiteSpace: "nowrap",
              }}
            >
              {ctaLabel}
            </a>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
