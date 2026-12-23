"use client";

import React, { useState } from "react";
import {
  getSectionPaintStyle,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";
import { getAllPosts } from "@/data/posts";

export interface PostListSectionProps extends NoCodeComponentProps {
  heading?: string;
  subheading?: string;
  headingLevel?: "h1" | "h2";
  categoryFilter?: string;
  columns?: "2" | "3";
  basePath?: string;
  limit?: number;
}

function formatDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function PostListSection({
  heading = "Latest Articles",
  subheading,
  headingLevel = "h1",
  categoryFilter,
  columns = "3",
  basePath = "/site/posts",
  limit = 6,
  __easyblocks,
}: PostListSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const allPublished = getAllPosts();
  const categories = Array.from(
    new Set(allPublished.map((post) => post.category))
  );

  const propCategory =
    categoryFilter && categoryFilter.trim().length > 0
      ? categoryFilter.trim()
      : null;
  const activeCategory =
    selectedCategory === "__ALL__" ? null : selectedCategory ?? propCategory;

  const resolvedLimit =
    typeof limit === "number" && limit > 0 ? Math.floor(limit) : 6;
  const posts = getAllPosts({
    category: activeCategory ?? undefined,
    limit: resolvedLimit,
  });

  const normalizedBasePath = (basePath || "/site/posts").replace(/\/+$/, "");
  const isTwoCol = columns === "2";
  const HeadingTag = headingLevel === "h2" ? "h2" : "h1";

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (__easyblocks?.isEditing) {
      e.preventDefault();
    }
  };

  return (
    <section
      style={{
        ...getSectionPaintStyle(__easyblocks, 520),
        backgroundColor: "#f8f7f4",
        color: "#111318",
        padding: "clamp(40px, 6vw, 72px) clamp(20px, 5vw, 48px)",
        width: "100%",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 20,
            marginBottom: 32,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontFamily: '"test-soehne-mono", ui-monospace, monospace',
                fontSize: 11,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#e04826",
                marginBottom: 12,
              }}
            >
              <span>Editorial Archive</span>
              <span>·</span>
              <span>{posts.length} Articles</span>
            </div>

            <HeadingTag
              style={{
                margin: 0,
                fontFamily:
                  '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                fontSize:
                  HeadingTag === "h1"
                    ? "clamp(32px, 4.5vw, 48px)"
                    : "clamp(26px, 3.2vw, 36px)",
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
                fontWeight: 800,
                color: "#111318",
              }}
            >
              {heading}
            </HeadingTag>

            {subheading ? (
              <p
                style={{
                  margin: "14px 0 0",
                  fontSize: 16,
                  lineHeight: 1.6,
                  color: "#525866",
                }}
              >
                {subheading}
              </p>
            ) : null}
          </div>

          {categories.length > 1 ? (
            <div
              role="group"
              aria-label="Filter articles by category"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                alignItems: "center",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedCategory("__ALL__")}
                style={{
                  padding: "7px 14px",
                  borderRadius: 999,
                  border:
                    activeCategory === null
                      ? "1px solid #111318"
                      : "1px solid #e4e2dc",
                  backgroundColor:
                    activeCategory === null ? "#111318" : "#ffffff",
                  color: activeCategory === null ? "#ffffff" : "#3f4450",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                All
              </button>
              {categories.map((category) => {
                const isActive =
                  activeCategory?.toLowerCase() === category.toLowerCase();
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 999,
                      border: isActive
                        ? "1px solid #e04826"
                        : "1px solid #e4e2dc",
                      backgroundColor: isActive ? "#e04826" : "#ffffff",
                      color: isActive ? "#ffffff" : "#3f4450",
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {posts.length === 0 ? (
          <div
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #e4e2dc",
              borderRadius: 14,
              padding: "48px 24px",
              textAlign: "center",
              color: "#525866",
            }}
          >
            <p style={{ margin: 0, fontSize: 15 }}>
              No published articles matched the selected category.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(auto-fill, minmax(${
                isTwoCol ? "340px" : "290px"
              }, 1fr))`,
              gap: 24,
            }}
          >
            {posts.map((post) => {
              const postHref = `${normalizedBasePath}/${post.slug}`;
              return (
                <article
                  key={post.id}
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e4e2dc",
                    borderRadius: 14,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <a
                    href={postHref}
                    onClick={handleLinkClick}
                    style={{
                      display: "block",
                      textDecoration: "none",
                      backgroundColor: "#f2f0ea",
                      aspectRatio: `${post.coverImage.width} / ${post.coverImage.height}`,
                      overflow: "hidden",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.coverImage.url}
                      alt={post.coverImage.alt}
                      width={post.coverImage.width}
                      height={post.coverImage.height}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  </a>

                  <div
                    style={{
                      padding: "22px 22px 20px",
                      display: "flex",
                      flexDirection: "column",
                      flex: "1 1 auto",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        marginBottom: 12,
                      }}
                    >
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 999,
                          backgroundColor: "#fdf1ee",
                          color: "#e04826",
                          fontFamily:
                            '"test-soehne-mono", ui-monospace, monospace',
                          fontSize: 10.5,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        {post.category}
                      </span>
                      <time
                        dateTime={post.publishedAt}
                        style={{
                          fontFamily:
                            '"test-soehne-mono", ui-monospace, monospace',
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        {formatDate(post.publishedAt)}
                      </time>
                    </div>

                    <h3
                      style={{
                        margin: 0,
                        fontFamily:
                          '"test-national-2", Inter, -apple-system, BlinkMacSystemFont, sans-serif',
                        fontSize: 20,
                        lineHeight: 1.28,
                        letterSpacing: "-0.015em",
                        fontWeight: 700,
                      }}
                    >
                      <a
                        href={postHref}
                        onClick={handleLinkClick}
                        style={{
                          color: "#111318",
                          textDecoration: "none",
                        }}
                      >
                        {post.title}
                      </a>
                    </h3>

                    <p
                      style={{
                        margin: "10px 0 0",
                        fontSize: 14.5,
                        lineHeight: 1.6,
                        color: "#525866",
                        flex: "1 1 auto",
                      }}
                    >
                      {post.excerpt}
                    </p>

                    <div
                      style={{
                        marginTop: 20,
                        paddingTop: 14,
                        borderTop: "1px solid #efede7",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        fontSize: 12.5,
                        color: "#525866",
                      }}
                    >
                      <span style={{ fontWeight: 600, color: "#111318" }}>
                        {post.author.name}
                      </span>
                      <span
                        style={{
                          fontFamily:
                            '"test-soehne-mono", ui-monospace, monospace',
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        {post.readingTime}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
