"use client";

import React from "react";
import type { NoCodeComponentProps } from "@lololabs/easyblocks-core";

export interface ErrorStateSectionProps extends NoCodeComponentProps {
  statusCode?: string;
  heading?: string;
  message?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

export function ErrorStateSection({
  statusCode = "404",
  heading = "Page not found",
  message = "The page you are looking for might have been moved, renamed, or is temporarily unavailable.",
  primaryCtaLabel = "Back to Home",
  primaryCtaHref = "/site",
  secondaryCtaLabel,
  secondaryCtaHref,
  __easyblocks,
}: ErrorStateSectionProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (__easyblocks?.isEditing) {
      e.preventDefault();
    }
  };

  return (
    <section
      style={{
        backgroundColor: "#f8f7f4",
        color: "#111318",
        padding: "clamp(72px, 12vw, 136px) clamp(20px, 5vw, 48px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        flex: "1 1 auto",
      }}
    >
      <div
        style={{
          maxWidth: 620,
          width: "100%",
          textAlign: "center",
          position: "relative",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            fontFamily:
              '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
            fontSize: "clamp(96px, 18vw, 168px)",
            fontWeight: 800,
            lineHeight: 0.9,
            letterSpacing: "-0.05em",
            color: "rgba(17, 19, 24, 0.08)",
            userSelect: "none",
            marginBottom: -28,
          }}
        >
          {statusCode}
        </div>

        <span
          style={{
            position: "relative",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 999,
            backgroundColor: "#fdf1ee",
            border: "1px solid #f7cfc4",
            color: "#e04826",
            fontFamily: '"test-soehne-mono", ui-monospace, monospace',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          Error {statusCode}
        </span>

        <h1
          style={{
            position: "relative",
            margin: 0,
            fontFamily:
              '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
            fontSize: "clamp(30px, 4.8vw, 44px)",
            lineHeight: 1.12,
            letterSpacing: "-0.025em",
            fontWeight: 800,
            color: "#111318",
          }}
        >
          {heading}
        </h1>

        {message ? (
          <p
            style={{
              margin: "16px auto 0",
              maxWidth: 480,
              fontSize: 16,
              lineHeight: 1.65,
              color: "#525866",
            }}
          >
            {message}
          </p>
        ) : null}

        <div
          style={{
            marginTop: 32,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
          }}
        >
          {primaryCtaLabel ? (
            <a
              href={primaryCtaHref || "/site"}
              onClick={handleLinkClick}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 22px",
                borderRadius: 8,
                backgroundColor: "#111318",
                color: "#f8f7f4",
                textDecoration: "none",
                fontSize: 14.5,
                fontWeight: 600,
              }}
            >
              {primaryCtaLabel}
            </a>
          ) : null}

          {secondaryCtaLabel && secondaryCtaHref ? (
            <a
              href={secondaryCtaHref}
              onClick={handleLinkClick}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 22px",
                borderRadius: 8,
                backgroundColor: "#ffffff",
                color: "#111318",
                border: "1px solid #d3d0c7",
                textDecoration: "none",
                fontSize: 14.5,
                fontWeight: 600,
              }}
            >
              {secondaryCtaLabel}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
