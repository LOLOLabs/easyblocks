"use client";

import React from "react";
import {
  renderBox,
  resolveTextValue,
  getSectionPaintStyle,
  type EasyblocksBoxElement,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";
import {
  Check,
  ChevronRight,
  Cpu,
  Globe,
  Layers,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";

const DARK_COLORS = new Set(["#111318", "#1e293b", "#e04826"]);

function extractCompiledString(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value.toLowerCase();
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (key === "$res") continue;
      const candidate = record[key];
      if (typeof candidate === "string") {
        return candidate.toLowerCase();
      }
    }
  }
  return undefined;
}

function detectSurfaceTone(
  root: EasyblocksBoxElement
): "dark" | "accent" | "light" {
  const compiled = (
    root?.props as { __compiled?: { backgroundColor?: unknown } } | undefined
  )?.__compiled;
  const color = extractCompiledString(compiled?.backgroundColor);
  if (color === "#e04826") return "accent";
  if (color && DARK_COLORS.has(color)) return "dark";
  return "light";
}

function PageRootRenderer({
  Root,
  sections,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  sections?: React.ReactNode[];
}) {
  return renderBox(
    Root,
    {
      className: "eb-page-root",
    },
    <div className="eb-page-stack">
      {sections && sections.length > 0 ? (
        sections
      ) : (
        <div className="eb-empty-stage">
          Drag a section from the left Components palette or click + below to
          begin.
        </div>
      )}
    </div>
  );
}

function NavbarHeaderRenderer({
  Root,
  brand,
  link1,
  link2,
  link3,
  link4,
  ctaLabel,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  brand?: unknown;
  link1?: unknown;
  link2?: unknown;
  link3?: unknown;
  link4?: unknown;
  ctaLabel?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const brandText = resolveTextValue(brand) || "LOLOLabs";
  const links = [
    resolveTextValue(link1),
    resolveTextValue(link2),
    resolveTextValue(link3),
    resolveTextValue(link4),
  ].filter(Boolean);
  const ctaText = resolveTextValue(ctaLabel) || "Get SDK";

  return renderBox(
    Root,
    {
      as: "header",
      className: `eb-block eb-navbar eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 72),
    },
    <div className="eb-block-inner eb-navbar-inner">
      <div className="eb-navbar-brand">
        <span className="eb-navbar-dot" />
        <span>{brandText}</span>
      </div>
      <nav className="eb-navbar-links" aria-label="Section navigation">
        {links.map((label, idx) => (
          <span key={idx} className="eb-navbar-link">
            {label}
          </span>
        ))}
      </nav>
      <span className="eb-btn-primary eb-btn-compact">{ctaText}</span>
    </div>
  );
}

function HeroBannerRenderer({
  Root,
  Content,
  Headline,
  Actions,
  SecondaryCta,
  eyebrow,
  headline,
  subheadline,
  ctaLabel,
  secondaryLabel,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Content: EasyblocksBoxElement;
  Headline: EasyblocksBoxElement;
  Actions: EasyblocksBoxElement;
  SecondaryCta: EasyblocksBoxElement;
  eyebrow?: unknown;
  headline?: unknown;
  subheadline?: unknown;
  ctaLabel?: unknown;
  secondaryLabel?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const eyebrowText = resolveTextValue(eyebrow) || "LOLOLABS EASYBLOCKS SDK";
  const headlineText =
    resolveTextValue(headline) ||
    "Architectural precision for visual builders.";
  const subheadlineText =
    resolveTextValue(subheadline) ||
    "Compose responsive sections with zero-copy canvas syncing and React 19 native performance.";
  const primaryCta = resolveTextValue(ctaLabel) || "Launch Live Studio";
  const secondaryCta = resolveTextValue(secondaryLabel);

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-hero eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 420),
    },
    renderBox(
      Content,
      {
        className: "eb-block-inner",
      },
      <>
        <div className="eb-hero-eyebrow">{eyebrowText}</div>
        {renderBox(
          Headline,
          { as: "h1", className: "eb-hero-title" },
          headlineText
        )}
        <p className="eb-hero-sub">{subheadlineText}</p>
        {renderBox(
          Actions,
          { className: "eb-hero-actions" },
          <>
            <span className="eb-btn-primary">{primaryCta}</span>
            {secondaryCta
              ? renderBox(
                  SecondaryCta,
                  { as: "span", className: "eb-btn-secondary" },
                  secondaryCta
                )
              : null}
          </>
        )}
      </>
    )
  );
}

function SplitFeatureRenderer({
  Root,
  Copy,
  eyebrow,
  heading,
  body,
  bullet1,
  bullet2,
  bullet3,
  ctaLabel,
  caption,
  imageUrl,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Copy: EasyblocksBoxElement;
  eyebrow?: unknown;
  heading?: unknown;
  body?: unknown;
  bullet1?: unknown;
  bullet2?: unknown;
  bullet3?: unknown;
  ctaLabel?: unknown;
  caption?: unknown;
  imageUrl?: string;
}) {
  const tone = detectSurfaceTone(Root);
  const bullets = [
    resolveTextValue(bullet1),
    resolveTextValue(bullet2),
    resolveTextValue(bullet3),
  ].filter(Boolean);
  const ctaText = resolveTextValue(ctaLabel);
  const captionText =
    resolveTextValue(caption) ||
    "Shared-memory rAF bridge syncing Studio state to the 29.7 KB canvas iframe";

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-split eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 420),
    },
    <div className="eb-block-inner eb-split-grid">
      {renderBox(
        Copy,
        { className: "eb-split-copy" },
        <>
          <div className="eb-strip-kicker">
            {resolveTextValue(eyebrow) || "ZERO-COPY ARCHITECTURE"}
          </div>
          <h2 className="eb-section-heading">
            {resolveTextValue(heading) ||
              "Edit live layouts without reloading the canvas."}
          </h2>
          <p className="eb-section-intro">
            {resolveTextValue(body) ||
              "Coalesced shared-memory updates keep every keystroke, drag, and token adjustment smooth across complex landing pages."}
          </p>

          {bullets.length > 0 ? (
            <ul className="eb-split-bullets">
              {bullets.map((item, idx) => (
                <li key={idx}>
                  <Check size={14} strokeWidth={2.5} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {ctaText ? (
            <div style={{ marginTop: 22 }}>
              <span className="eb-btn-primary">{ctaText}</span>
            </div>
          ) : null}
        </>
      )}

      <div className="eb-split-media">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={resolveTextValue(heading) || "Feature preview"}
          />
        ) : (
          <div className="eb-blueprint-diagram">
            <div className="eb-bp-row">
              <span className="eb-bp-chip">HOST EDITOR</span>
              <span className="eb-bp-line" />
              <span className="eb-bp-chip is-accent">rAF BRIDGE</span>
              <span className="eb-bp-line" />
              <span className="eb-bp-chip">CANVAS 29.7KB</span>
            </div>
            <div className="eb-bp-bars">
              <span style={{ width: "86%" }} />
              <span style={{ width: "64%" }} />
              <span style={{ width: "74%" }} />
            </div>
          </div>
        )}
        <div className="eb-split-caption">{captionText}</div>
      </div>
    </div>
  );
}

function MetricsStripRenderer({
  Root,
  Grid,
  sectionTitle,
  metric1Value,
  metric1Label,
  metric2Value,
  metric2Label,
  metric3Value,
  metric3Label,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Grid: EasyblocksBoxElement;
  sectionTitle?: unknown;
  metric1Value?: unknown;
  metric1Label?: unknown;
  metric2Value?: unknown;
  metric2Label?: unknown;
  metric3Value?: unknown;
  metric3Label?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const label = resolveTextValue(sectionTitle) || "VERIFIED SDK TELEMETRY";
  const items = [
    {
      value: resolveTextValue(metric1Value) || "0 ms",
      label: resolveTextValue(metric1Label) || "Iframe Reload on Page Switch",
    },
    {
      value: resolveTextValue(metric2Value) || "29.7 KB",
      label: resolveTextValue(metric2Label) || "Standalone Canvas Runtime",
    },
    {
      value: resolveTextValue(metric3Value) || "React 19",
      label: resolveTextValue(metric3Label) || "Peer & ESM/CJS Verified",
    },
  ];

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-metrics eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 260),
    },
    <div className="eb-block-inner">
      <div className="eb-strip-kicker">{label}</div>
      {renderBox(
        Grid,
        { className: "eb-metrics-row" },
        items.map((item, idx) => (
          <div key={idx} className="eb-metric-cell">
            <div className="eb-metric-value">{item.value}</div>
            <div className="eb-metric-label">{item.label}</div>
          </div>
        ))
      )}
    </div>
  );
}

function renderCardIcon(icon?: string) {
  switch (icon) {
    case "layers":
      return <Layers size={16} />;
    case "cpu":
      return <Cpu size={16} />;
    case "shield":
      return <Shield size={16} />;
    case "sparkles":
      return <Sparkles size={16} />;
    case "globe":
      return <Globe size={16} />;
    case "zap":
    default:
      return <Zap size={16} />;
  }
}

function FeatureCardRenderer({
  Root,
  badge,
  icon,
  title,
  body,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  badge?: unknown;
  icon?: string;
  title?: unknown;
  body?: unknown;
}) {
  return renderBox(
    Root,
    {
      className: "eb-feature-card",
    },
    <>
      <div className="eb-feature-card-top">
        <span className="eb-feature-icon-badge">{renderCardIcon(icon)}</span>
        <span className="eb-feature-index">
          {resolveTextValue(badge) || "FEATURE"}
        </span>
      </div>
      <h3 className="eb-feature-title">
        {resolveTextValue(title) || "Composable Card"}
      </h3>
      <p className="eb-feature-body">
        {resolveTextValue(body) ||
          "Drag this card horizontally inside the Feature Grid or inspect its fields."}
      </p>
    </>
  );
}

function FeatureGridRenderer({
  Root,
  Heading,
  Grid,
  heading,
  intro,
  cards,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Heading: EasyblocksBoxElement;
  Grid: EasyblocksBoxElement;
  heading?: unknown;
  intro?: unknown;
  cards?: React.ReactNode[];
}) {
  const tone = detectSurfaceTone(Root);
  const headingText =
    resolveTextValue(heading) || "Built for real production constraints";
  const introText = resolveTextValue(intro);

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-features eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 380),
    },
    <div className="eb-block-inner">
      <div className="eb-features-head">
        {renderBox(
          Heading,
          { as: "h2", className: "eb-heading-tokenized" },
          headingText
        )}
        {introText ? <p className="eb-section-intro">{introText}</p> : null}
      </div>
      {renderBox(Grid, { className: "eb-features-grid" }, cards)}
    </div>
  );
}

function PricingTierCardRenderer({
  Root,
  name,
  price,
  period,
  summary,
  feature1,
  feature2,
  feature3,
  ctaLabel,
  featured,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  name?: unknown;
  price?: unknown;
  period?: unknown;
  summary?: unknown;
  feature1?: unknown;
  feature2?: unknown;
  feature3?: unknown;
  ctaLabel?: unknown;
  featured?: boolean;
}) {
  const feats = [
    resolveTextValue(feature1),
    resolveTextValue(feature2),
    resolveTextValue(feature3),
  ].filter(Boolean);

  return renderBox(
    Root,
    {
      className: `eb-pricing-card${featured ? " is-featured" : ""}`,
    },
    <>
      <div className="eb-pricing-name">
        {resolveTextValue(name) || "Core Plan"}
      </div>
      <div className="eb-pricing-price-row">
        <strong className="eb-pricing-price">
          {resolveTextValue(price) || "$0"}
        </strong>
        <span className="eb-pricing-period">
          {resolveTextValue(period) || "/ open-source"}
        </span>
      </div>
      <p className="eb-pricing-summary">
        {resolveTextValue(summary) || "Full visual editing with zero lock-in."}
      </p>
      <ul className="eb-pricing-list">
        {feats.map((item, idx) => (
          <li key={idx}>
            <Check size={14} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <span className="eb-btn-primary eb-pricing-cta">
        {resolveTextValue(ctaLabel) || "Install Package"}
      </span>
    </>
  );
}

function PricingSectionRenderer({
  Root,
  Grid,
  eyebrow,
  heading,
  intro,
  tiers,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Grid: EasyblocksBoxElement;
  eyebrow?: unknown;
  heading?: unknown;
  intro?: unknown;
  tiers?: React.ReactNode[];
}) {
  const tone = detectSurfaceTone(Root);
  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-pricing eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 460),
    },
    <div className="eb-block-inner">
      <div className="eb-features-head">
        <div className="eb-strip-kicker">
          {resolveTextValue(eyebrow) || "MODULAR PACKAGES"}
        </div>
        <h2 className="eb-section-heading">
          {resolveTextValue(heading) || "Pick the runtime footprint you need"}
        </h2>
        <p className="eb-section-intro">
          {resolveTextValue(intro) ||
            "Drag pricing tiers horizontally or add another tier using the selection controls."}
        </p>
      </div>
      {renderBox(Grid, { className: "eb-features-grid" }, tiers)}
    </div>
  );
}

function TestimonialSectionRenderer({
  Root,
  badge,
  quote,
  authorName,
  authorRole,
  company,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  badge?: unknown;
  quote?: unknown;
  authorName?: unknown;
  authorRole?: unknown;
  company?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-testimonial eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 280),
    },
    <div className="eb-block-inner eb-quote-card">
      <div className="eb-strip-kicker">
        {resolveTextValue(badge) || "PRODUCTION STORY"}
      </div>
      <blockquote className="eb-quote-text">
        “
        {resolveTextValue(quote) ||
          "Splitting out the 29.7 KB canvas runtime and adding zero-reload document switching turned Easyblocks into an instant SaaS studio inside our Next.js 15 app."}
        ”
      </blockquote>
      <div className="eb-quote-author">
        <strong>{resolveTextValue(authorName) || "Engineering Team"}</strong>
        <span>
          {resolveTextValue(authorRole) || "Platform Architecture"} ·{" "}
          {resolveTextValue(company) || "LOLOLabs"}
        </span>
      </div>
    </div>
  );
}

function FaqItemRenderer({
  Root,
  question,
  answer,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  question?: unknown;
  answer?: unknown;
}) {
  return renderBox(
    Root,
    {
      className: "eb-faq-item",
    },
    <>
      <div className="eb-faq-q">
        <ChevronRight size={15} />
        <span>
          {resolveTextValue(question) || "How does drag & drop work?"}
        </span>
      </div>
      <p className="eb-faq-a">
        {resolveTextValue(answer) ||
          "Drag components from the left palette or reorder nested items right inside the canvas."}
      </p>
    </>
  );
}

function FaqAccordionRenderer({
  Root,
  heading,
  intro,
  items,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  heading?: unknown;
  intro?: unknown;
  items?: React.ReactNode[];
}) {
  const tone = detectSurfaceTone(Root);
  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-faq eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 360),
    },
    <div className="eb-block-inner eb-faq-wrap">
      <div className="eb-features-head">
        <h2 className="eb-section-heading">
          {resolveTextValue(heading) || "Frequently Asked Questions"}
        </h2>
        <p className="eb-section-intro">
          {resolveTextValue(intro) ||
            "Click any FAQ item inside the canvas to edit or drag to reorder."}
        </p>
      </div>
      <div className="eb-faq-list">{items}</div>
    </div>
  );
}

function RichContentSectionRenderer({
  Root,
  Inner,
  eyebrow,
  content,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Inner: EasyblocksBoxElement;
  eyebrow?: unknown;
  content?: React.ReactNode;
}) {
  const tone = detectSurfaceTone(Root);
  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-richtext eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 240),
    },
    renderBox(
      Inner,
      {
        className: "eb-block-inner",
      },
      <>
        <div className="eb-strip-kicker">
          {resolveTextValue(eyebrow) ||
            "INLINE RICH TEXT (DOUBLE-CLICK TO EDIT)"}
        </div>
        <div className="eb-richtext-body">{content}</div>
      </>
    )
  );
}

function CalloutBannerRenderer({
  Root,
  Box,
  Copy,
  badge,
  heading,
  body,
  buttonLabel,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Box: EasyblocksBoxElement;
  Copy: EasyblocksBoxElement;
  badge?: unknown;
  heading?: unknown;
  body?: unknown;
  buttonLabel?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const badgeText = resolveTextValue(badge) || "READY TO SHIP";
  const headingText =
    resolveTextValue(heading) || "Publish once, render anywhere.";
  const bodyText =
    resolveTextValue(body) ||
    "Edit in Studio, persist via IndexedDBBackend, and render in production with zero editor overhead.";
  const ctaText = resolveTextValue(buttonLabel) || "Inspect Output";

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-callout eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 260),
    },
    renderBox(
      Box,
      { className: "eb-block-inner eb-callout-box" },
      <>
        {renderBox(
          Copy,
          { className: "eb-callout-copy" },
          <>
            <div className="eb-callout-badge">{badgeText}</div>
            <h2 className="eb-callout-heading">{headingText}</h2>
            <p className="eb-callout-body">{bodyText}</p>
          </>
        )}
        <div className="eb-callout-action">
          <span className="eb-btn-primary">{ctaText}</span>
        </div>
      </>
    )
  );
}

function DividerSpacerRenderer({
  Root,
  Rule,
  label,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  Rule: EasyblocksBoxElement;
  label?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const labelText = resolveTextValue(label);

  return renderBox(
    Root,
    {
      as: "section",
      className: `eb-block eb-divider eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 72),
    },
    <div className="eb-block-inner eb-divider-inner">
      {renderBox(Rule, { as: "hr", className: "eb-divider-line" })}
      {labelText ? <span className="eb-divider-tag">{labelText}</span> : null}
    </div>
  );
}

function FooterSectionRenderer({
  Root,
  brand,
  tagline,
  link1,
  link2,
  link3,
  copyright,
  __easyblocks,
}: NoCodeComponentProps & {
  Root: EasyblocksBoxElement;
  brand?: unknown;
  tagline?: unknown;
  link1?: unknown;
  link2?: unknown;
  link3?: unknown;
  copyright?: unknown;
}) {
  const tone = detectSurfaceTone(Root);
  const links = [
    resolveTextValue(link1),
    resolveTextValue(link2),
    resolveTextValue(link3),
  ].filter(Boolean);

  return renderBox(
    Root,
    {
      as: "footer",
      className: `eb-block eb-footer eb-tone-${tone}`,
      style: getSectionPaintStyle(__easyblocks, 180),
    },
    <div className="eb-block-inner eb-footer-inner">
      <div className="eb-footer-top">
        <div>
          <div className="eb-footer-brand">
            {resolveTextValue(brand) || "LOLOLabs Easyblocks"}
          </div>
          <p className="eb-footer-tagline">
            {resolveTextValue(tagline) ||
              "Visual builder SDK for React 19 & Next.js 15 App Router."}
          </p>
        </div>
        <div className="eb-footer-links">
          {links.map((label, idx) => (
            <span key={idx}>{label}</span>
          ))}
        </div>
      </div>
      <div className="eb-footer-copy">
        {resolveTextValue(copyright) ||
          "AGPL-3.0-only · Built with @lololabs/easyblocks-core, canvas & editor"}
      </div>
    </div>
  );
}

export const easyblocksComponents: Record<string, React.ComponentType<any>> = {
  PageRoot: PageRootRenderer,
  NavbarHeader: NavbarHeaderRenderer,
  HeroBanner: HeroBannerRenderer,
  SplitFeature: SplitFeatureRenderer,
  MetricsStrip: MetricsStripRenderer,
  FeatureGrid: FeatureGridRenderer,
  FeatureCard: FeatureCardRenderer,
  PricingSection: PricingSectionRenderer,
  PricingTierCard: PricingTierCardRenderer,
  TestimonialSection: TestimonialSectionRenderer,
  FaqAccordion: FaqAccordionRenderer,
  FaqItem: FaqItemRenderer,
  RichContentSection: RichContentSectionRenderer,
  CalloutBanner: CalloutBannerRenderer,
  DividerSpacer: DividerSpacerRenderer,
  FooterSection: FooterSectionRenderer,
};
