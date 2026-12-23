"use client";

import React from "react";
import {
  getSectionPaintStyle,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";
import { getAllPosts, type PostRecord } from "@/data/posts";

export interface PostDetailSectionProps extends NoCodeComponentProps {
  post?: PostRecord | { self?: { value?: PostRecord } } | null;
  backLabel?: string;
  backHref?: string;
  showRelated?: boolean;
}

function resolvePost(input: PostDetailSectionProps["post"]): PostRecord | null {
  if (!input || typeof input !== "object") {
    return null;
  }
  if ("title" in input && "content" in input && Array.isArray(input.content)) {
    return input as PostRecord;
  }
  if (
    "self" in input &&
    input.self &&
    typeof input.self === "object" &&
    "value" in input.self &&
    input.self.value
  ) {
    return input.self.value as PostRecord;
  }
  return null;
}

function formatDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function PostDetailSection({
  post: rawPost,
  backLabel = "← Back to all articles",
  backHref = "/site/posts",
  showRelated = true,
  __easyblocks,
}: PostDetailSectionProps) {
  const post = resolvePost(rawPost);
  const normalizedBackHref = (backHref || "/site/posts").replace(/\/+$/, "");

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (__easyblocks?.isEditing) {
      e.preventDefault();
    }
  };

  if (!post) {
    return (
      <section
        style={{
          ...getSectionPaintStyle(__easyblocks, 360),
          backgroundColor: "#f8f7f4",
          color: "#111318",
          padding: "clamp(48px, 8vw, 96px) clamp(20px, 5vw, 48px)",
          width: "100%",
        }}
      >
        <div
          style={{
            maxWidth: 720,
            margin: "0 auto",
            backgroundColor: "#ffffff",
            border: "1px dashed #d3d0c7",
            borderRadius: 16,
            padding: "56px 32px",
            textAlign: "center",
          }}
        >
          <span
            style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: 999,
              backgroundColor: "#fdf1ee",
              color: "#e04826",
              fontFamily: '"test-soehne-mono", ui-monospace, monospace',
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 16,
            }}
          >
            Dynamic Post Template
          </span>
          <h1
            style={{
              margin: 0,
              fontFamily:
                '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            No preview post selected
          </h1>
          <p
            style={{
              margin: "12px auto 0",
              maxWidth: 460,
              fontSize: 15,
              lineHeight: 1.6,
              color: "#525866",
            }}
          >
            Select a sample article in the Dynamic Preview Bar above, or bind
            this section&apos;s Post prop in the inspector sidebar.
          </p>
        </div>
      </section>
    );
  }

  const allPosts = getAllPosts().filter(
    (candidate) => candidate.id !== post.id
  );
  const sameCategory = allPosts.filter(
    (candidate) => candidate.category === post.category
  );
  const otherPosts = allPosts.filter(
    (candidate) => candidate.category !== post.category
  );
  const relatedPosts = [...sameCategory, ...otherPosts].slice(0, 3);

  return (
    <section
      style={{
        ...getSectionPaintStyle(__easyblocks, 720),
        backgroundColor: "#f8f7f4",
        color: "#111318",
        padding:
          "clamp(32px, 5vw, 64px) clamp(20px, 5vw, 48px) clamp(56px, 7vw, 96px)",
        width: "100%",
      }}
    >
      <article style={{ maxWidth: 820, margin: "0 auto" }}>
        <nav
          aria-label="Breadcrumb"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            fontFamily: '"test-soehne-mono", ui-monospace, monospace',
            fontSize: 12,
            color: "#6b7280",
            marginBottom: 24,
          }}
        >
          <a
            href="/site"
            onClick={handleLinkClick}
            style={{ color: "#525866", textDecoration: "none" }}
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href={normalizedBackHref}
            onClick={handleLinkClick}
            style={{ color: "#525866", textDecoration: "none" }}
          >
            Posts
          </a>
          <span aria-hidden="true">/</span>
          <span
            aria-current="page"
            style={{
              color: "#111318",
              fontWeight: 600,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              maxWidth: "100%",
            }}
          >
            {post.title}
          </span>
        </nav>

        <header style={{ marginBottom: 32 }}>
          <span
            style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: 999,
              backgroundColor: "#fdf1ee",
              color: "#e04826",
              fontFamily: '"test-soehne-mono", ui-monospace, monospace',
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 16,
            }}
          >
            {post.category}
          </span>

          <h1
            style={{
              margin: 0,
              fontFamily:
                '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
              fontSize: "clamp(30px, 4.6vw, 48px)",
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
              fontWeight: 800,
              color: "#111318",
            }}
          >
            {post.title}
          </h1>

          {post.excerpt ? (
            <p
              style={{
                margin: "18px 0 0",
                fontSize: "clamp(17px, 2vw, 20px)",
                lineHeight: 1.55,
                color: "#525866",
              }}
            >
              {post.excerpt}
            </p>
          ) : null}

          <div
            style={{
              marginTop: 24,
              paddingTop: 18,
              borderTop: "1px solid #e4e2dc",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              fontSize: 14,
              color: "#525866",
            }}
          >
            <div>
              <strong style={{ color: "#111318", fontWeight: 700 }}>
                {post.author.name}
              </strong>
              {post.author.role ? (
                <span style={{ color: "#6b7280" }}> · {post.author.role}</span>
              ) : null}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                fontSize: 12,
                color: "#6b7280",
              }}
            >
              <time dateTime={post.publishedAt}>
                {formatDate(post.publishedAt)}
              </time>
              <span aria-hidden="true">·</span>
              <span>{post.readingTime}</span>
            </div>
          </div>
        </header>

        <figure
          style={{
            margin: "0 0 36px",
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid #e4e2dc",
            backgroundColor: "#ffffff",
            aspectRatio: `${post.coverImage.width} / ${post.coverImage.height}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverImage.url}
            alt={post.coverImage.alt}
            width={post.coverImage.width}
            height={post.coverImage.height}
            fetchPriority="high"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        </figure>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 22,
            fontSize: 17.5,
            lineHeight: 1.75,
            color: "#1f232c",
          }}
        >
          {post.content.map((paragraph, index) => (
            <p key={index} style={{ margin: 0 }}>
              {paragraph}
            </p>
          ))}
        </div>

        {post.tags && post.tags.length > 0 ? (
          <div
            aria-label="Article tags"
            style={{
              marginTop: 40,
              paddingTop: 24,
              borderTop: "1px solid #e4e2dc",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            {post.tags.map((tag) => (
              <span
                key={tag}
                style={{
                  padding: "5px 12px",
                  borderRadius: 999,
                  backgroundColor: "#ffffff",
                  border: "1px solid #e4e2dc",
                  fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                  fontSize: 11.5,
                  color: "#3f4450",
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : null}

        <div style={{ marginTop: 32 }}>
          <a
            href={normalizedBackHref}
            onClick={handleLinkClick}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "10px 18px",
              borderRadius: 8,
              backgroundColor: "#111318",
              color: "#f8f7f4",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {backLabel}
          </a>
        </div>
      </article>

      {showRelated && relatedPosts.length > 0 ? (
        <aside
          aria-label="Related articles"
          style={{
            maxWidth: 1120,
            margin: "64px auto 0",
            paddingTop: 40,
            borderTop: "1px solid #e4e2dc",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily:
                  '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#111318",
              }}
            >
              Related Articles
            </h2>
            <a
              href={normalizedBackHref}
              onClick={handleLinkClick}
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: "#e04826",
                textDecoration: "none",
              }}
            >
              View all →
            </a>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            {relatedPosts.map((related) => (
              <article
                key={related.id}
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e4e2dc",
                  borderRadius: 12,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                    fontSize: 10.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: "#e04826",
                  }}
                >
                  {related.category}
                </span>
                <h3
                  style={{
                    margin: 0,
                    fontFamily:
                      '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                    fontSize: 17,
                    lineHeight: 1.32,
                    fontWeight: 700,
                  }}
                >
                  <a
                    href={`${normalizedBackHref}/${related.slug}`}
                    onClick={handleLinkClick}
                    style={{
                      color: "#111318",
                      textDecoration: "none",
                    }}
                  >
                    {related.title}
                  </a>
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: "#525866",
                    flex: "1 1 auto",
                  }}
                >
                  {related.excerpt}
                </p>
                <span
                  style={{
                    fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                    fontSize: 11,
                    color: "#6b7280",
                  }}
                >
                  {related.readingTime}
                </span>
              </article>
            ))}
          </div>
        </aside>
      ) : null}
    </section>
  );
}
