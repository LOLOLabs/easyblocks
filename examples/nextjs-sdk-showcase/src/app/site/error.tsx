"use client";

import Link from "next/link";

interface SiteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SiteError({ error, reset }: SiteErrorProps) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 24px",
        backgroundColor: "#f9f8f3",
        color: "#111318",
        textAlign: "center",
      }}
    >
      <span
        style={{
          fontFamily: '"test-soehne-mono", ui-monospace, monospace',
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: "0.1em",
          color: "#e04826",
          marginBottom: 12,
        }}
      >
        500
      </span>
      <h1
        style={{
          margin: 0,
          fontFamily: '"test-national-2", Inter, sans-serif',
          fontSize: "clamp(28px, 4vw, 44px)",
          lineHeight: 1.15,
          fontWeight: 700,
        }}
      >
        Something went wrong
      </h1>
      <p
        style={{
          margin: "12px 0 8px",
          maxWidth: 500,
          fontSize: 15,
          lineHeight: 1.6,
          color: "#525866",
        }}
      >
        An unexpected error occurred while rendering this page. You can try
        reloading the section or return to the homepage.
      </p>
      {error?.digest ? (
        <p
          style={{
            margin: "0 0 24px",
            fontFamily: '"test-soehne-mono", ui-monospace, monospace',
            fontSize: 12,
            color: "#6b7280",
          }}
        >
          Digest: {error.digest}
        </p>
      ) : (
        <div style={{ height: 20 }} />
      )}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          justifyContent: "center",
        }}
      >
        <button
          type="button"
          onClick={() => reset()}
          style={{
            padding: "10px 20px",
            borderRadius: 8,
            border: "none",
            backgroundColor: "#111318",
            color: "#f9f8f3",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
        <Link
          href="/site"
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "10px 20px",
            borderRadius: 8,
            border: "1px solid #d4d2cc",
            backgroundColor: "#ffffff",
            color: "#111318",
            fontSize: 14,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}
