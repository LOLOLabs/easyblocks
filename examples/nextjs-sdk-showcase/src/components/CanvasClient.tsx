"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EasyblocksCanvasRuntime } from "@lololabs/easyblocks-canvas";
import { easyblocksComponents } from "@/easyblocks/components";

/**
 * Pure standalone canvas route importing ONLY `@lololabs/easyblocks-canvas` and local renderers.
 * Zero dependency on `@lololabs/easyblocks-editor`, `styled-components`, or `final-form`.
 */
export function CanvasClient() {
  const [isTopWindow, setIsTopWindow] = useState(false);

  useEffect(() => {
    setIsTopWindow(window.self === window.top);
  }, []);

  if (isTopWindow) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#f8f7f4",
        }}
      >
        <div
          style={{
            maxWidth: 640,
            width: "100%",
            background: "#ffffff",
            border: "1px solid #e4e2dc",
            borderRadius: 12,
            padding: 28,
            boxShadow: "0 18px 40px rgba(17, 19, 24, 0.08)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              fontWeight: 700,
              color: "#e04826",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            @LOLOLABS/EASYBLOCKS-CANVAS · 34.7 KB RUNTIME
          </div>
          <h1
            style={{
              margin: "0 0 12px",
              fontFamily: "var(--font-display)",
              fontSize: 28,
            }}
          >
            Standalone Canvas Iframe Route
          </h1>
          <p style={{ margin: "0 0 16px", lineHeight: 1.6, color: "#525866" }}>
            This route mounts <code>&lt;EasyblocksCanvasRuntime /&gt;</code>{" "}
            with <strong>zero editor dependencies</strong> (no{" "}
            <code>@lololabs/easyblocks-editor</code>,{" "}
            <code>styled-components</code>, or <code>final-form</code>). When
            loaded inside <code>/studio</code>&apos;s iframe, it receives
            zero-copy shared-memory frames over{" "}
            <code>window.parent.__easyblocksCanvasBridge</code>.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link
              href="/studio"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 18px",
                borderRadius: 7,
                fontSize: 14,
                fontWeight: 600,
                background: "#111318",
                color: "#ffffff",
                border: "1px solid #111318",
                textDecoration: "none",
              }}
            >
              Mount Inside /studio Iframe →
            </Link>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 18px",
                borderRadius: 7,
                fontSize: 14,
                fontWeight: 600,
                background: "#ffffff",
                color: "#111318",
                border: "1px solid #cfccc3",
                textDecoration: "none",
              }}
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <EasyblocksCanvasRuntime
      components={easyblocksComponents}
      loadingFallback={
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            fontFamily: "monospace",
            fontSize: 13,
            color: "#475569",
          }}
        >
          Waiting for __easyblocksCanvasBridge sync…
        </div>
      }
    />
  );
}
