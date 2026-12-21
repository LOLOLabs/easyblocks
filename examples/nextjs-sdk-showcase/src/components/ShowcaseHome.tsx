"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Layers,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  COMPARISON_CATEGORIES,
  SDK_CODE_SNIPPETS,
  SDK_IMPROVEMENTS,
  type ComparisonCategory,
} from "@/data/comparison";
import { SiteNav } from "./SiteNav";

const ARCHITECTURE_STEPS = [
  {
    step: "01 / HOST STUDIO",
    title: "EasyblocksEditor",
    detail:
      "Container-sized Studio shell with heightMode='container', documentRevision reloads, O(1) dirty check, and idle/flushSave persistence.",
    api: "@lololabs/easyblocks-editor",
  },
  {
    step: "02 / ZERO-COPY BRIDGE",
    title: "rAF Shared Bridge",
    detail:
      "Coalesces updates once per animation frame over same-origin window.parent.__easyblocksCanvasBridge with automatic postMessage fallback.",
    api: "__easyblocksCanvasBridge",
  },
  {
    step: "03 / CANVAS IFRAME",
    title: "EasyblocksCanvasRuntime",
    detail:
      "Isolated 34.7 KB canvas bundle with selective CanvasRuntimeStore and WeakMap Stitches CSS cache—zero editor UI or final-form.",
    api: "@lololabs/easyblocks-canvas",
  },
  {
    step: "04 / RENDER & STORAGE",
    title: "Core + IndexedDB",
    detail:
      "SSR-safe IndexedDBBackend stores pages locally; buildDocument() and <Easyblocks /> render ForwardRef boxes with paint containment.",
    api: "@lololabs/easyblocks-core",
  },
];

export function ShowcaseHome() {
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ComparisonCategory
  >("All");
  const [activeTab, setActiveTab] = useState(SDK_CODE_SNIPPETS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleImprovements =
    selectedCategory === "All"
      ? SDK_IMPROVEMENTS
      : SDK_IMPROVEMENTS.filter((item) => item.category === selectedCategory);

  const activeSnippet =
    SDK_CODE_SNIPPETS.find((snippet) => snippet.id === activeTab) ??
    SDK_CODE_SNIPPETS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopiedId(activeSnippet.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="eb-showcase-main">
      <SiteNav />

      <section className="eb-hero-shell">
        <div className="eb-container eb-hero-grid">
          <div>
            <span className="eb-kicker">
              <span className="eb-kicker-dot" />
              Published on npm · React 16.8–19 · Next.js 15 App Router
            </span>

            <h1 className="eb-display-title">
              Original Easyblocks, <em>re-engineered</em> into the LOLOLabs SDK.
            </h1>

            <p className="eb-lead">
              Built directly atop <code>swellstores/easyblocks</code>, LOLOLabs
              Easyblocks SDK splits out a 34.7 KB standalone canvas runtime,
              eliminates cross-frame serialization lag, enables zero-reload page
              switching, ships with a modern Studio theme and SSR-safe IndexedDB
              adapter, and supports React 19 natively.
            </p>

            <div className="eb-cta-row">
              <Link href="/studio" className="eb-cta-primary">
                <span>Launch Live Studio</span>
                <ArrowRight size={16} />
              </Link>
              <Link href="/preview" className="eb-cta-secondary">
                <span>Inspect Production Renderer</span>
              </Link>
              <Link href="/packages" className="eb-cta-secondary">
                <span>Design System & Utils Lab</span>
              </Link>
            </div>
          </div>

          <aside
            className="eb-package-ledger"
            aria-label="Published SDK packages"
          >
            <div className="eb-ledger-head">
              <span>6-PACKAGE SDK MANIFEST</span>
              <span className="eb-ledger-badge">v1.0.0 PUBLIC</span>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">@lololabs/easyblocks-core</span>
                <span className="eb-pkg-size">283.1 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                Compiler, memoized <code>ComponentBuilder</code>,{" "}
                <code>&lt;Easyblocks /&gt;</code>, <code>renderBox</code>,{" "}
                <code>resolveTextValue</code>, <code>getSectionPaintStyle</code>
                , and <code>IndexedDBBackend</code>.
              </p>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">@lololabs/easyblocks-canvas</span>
                <span className="eb-pkg-size">34.7 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                Lightweight iframe runtime (
                <code>&lt;EasyblocksCanvasRuntime /&gt;</code>) with zero editor
                UI, zero <code>styled-components</code>, and WeakMap CSS cache.
              </p>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">@lololabs/easyblocks-editor</span>
                <span className="eb-pkg-size">205.3 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                Studio host with bundled design system, <code>heightMode</code>,{" "}
                <code>documentRevision</code>, <code>flushSave()</code>, and{" "}
                <code>theme=&quot;studio&quot; | &quot;classic&quot;</code>.
              </p>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">
                  @lololabs/easyblocks-design-system
                </span>
                <span className="eb-pkg-size">78.0 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                Original Easyblocks UI primitives (<code>Input</code>,{" "}
                <code>Select</code>, <code>RangeSlider</code>, <code>Tabs</code>
                , <code>Toggle</code>, <code>Colors</code>) powering the
                Properties sidebar &amp; <code>/packages</code>.
              </p>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">@lololabs/easyblocks-utils</span>
                <span className="eb-pkg-size">24.0 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                Pure path &amp; structural utilities (<code>deepClone</code>,{" "}
                <code>deepCompare</code>, <code>dotNotationGet/Set</code>,{" "}
                <code>cleanString</code>, <code>uniqueId</code>).
              </p>
            </div>

            <div className="eb-pkg-item">
              <div className="eb-pkg-top">
                <span className="eb-pkg-name">
                  @lololabs/easyblocks-reduce-css-calc
                </span>
                <span className="eb-pkg-size">36.1 KB .tgz</span>
              </div>
              <p className="eb-pkg-desc">
                CSS <code>calc()</code> evaluator with viewport <code>vw</code>{" "}
                &amp; <code>percent</code> reduction (<code>reduceCSSCalc</code>
                ).
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="eb-section">
        <div className="eb-container">
          <div className="eb-section-head">
            <div>
              <div className="eb-section-label">RUNTIME TOPOLOGY</div>
              <h2 className="eb-section-title">
                How the 6 SDK packages work together
              </h2>
              <p className="eb-section-sub">
                Each package owns a clear boundary—keeping your iframe
                lightweight, your published pages fast, and your Next.js App
                Router bundle clean.
              </p>
            </div>
          </div>

          <div className="eb-pipeline-grid">
            {ARCHITECTURE_STEPS.map((item) => (
              <div key={item.step} className="eb-pipe-card">
                <div className="eb-pipe-step">{item.step}</div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
                <div className="eb-pipe-code">{item.api}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="eb-section" id="comparison">
        <div className="eb-container">
          <div className="eb-section-head">
            <div>
              <div className="eb-section-label">BEFORE VS. AFTER</div>
              <h2 className="eb-section-title">
                What LOLOLabs achieves over Original / @swell/easyblocks
              </h2>
              <p className="eb-section-sub">
                Nine concrete architectural upgrades shipped in v1.0.0—every
                single item can be exercised directly inside the live Studio and
                Preview routes.
              </p>
            </div>

            <div
              className="eb-filter-row"
              role="tablist"
              aria-label="Filter improvements"
            >
              {COMPARISON_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`eb-filter-pill${
                    selectedCategory === category ? " is-active" : ""
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="eb-diff-list">
            {visibleImprovements.map((item) => (
              <article key={item.id} className="eb-diff-card">
                <div className="eb-diff-meta">
                  <span className="eb-diff-cat">{item.category}</span>
                  <span className="eb-diff-metric">{item.metric}</span>
                </div>

                <h3 className="eb-diff-title">{item.title}</h3>

                <div className="eb-diff-boxes">
                  <div className="eb-diff-before">
                    <span className="eb-diff-box-label">
                      {item.beforeLabel}
                    </span>
                    {item.beforeDetail}
                  </div>
                  <div className="eb-diff-after">
                    <span className="eb-diff-box-label">{item.afterLabel}</span>
                    {item.afterDetail}
                  </div>
                </div>

                <div className="eb-diff-foot">
                  <span className="eb-diff-api">{item.sdkApi}</span>
                  <Link href={item.demoRoute} className="eb-diff-link">
                    <span>{item.demoLabel}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="eb-section" style={{ borderBottom: "none" }}>
        <div className="eb-container">
          <div className="eb-section-head">
            <div>
              <div className="eb-section-label">INTEGRATION BLUEPRINT</div>
              <h2 className="eb-section-title">
                Exact SDK APIs wired in this showcase
              </h2>
              <p className="eb-section-sub">
                Switch tabs to inspect the real patterns powering{" "}
                <code>/studio</code>, <code>/canvas</code>, custom ForwardRef
                renderers, and <code>/preview</code>.
              </p>
            </div>
          </div>

          <div className="eb-code-shell">
            <div className="eb-code-tabs">
              <div className="eb-code-tab-group">
                {SDK_CODE_SNIPPETS.map((snippet) => (
                  <button
                    key={snippet.id}
                    type="button"
                    onClick={() => setActiveTab(snippet.id)}
                    className={`eb-code-tab${
                      activeTab === snippet.id ? " is-active" : ""
                    }`}
                  >
                    {snippet.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="eb-copy-btn"
              >
                {copiedId === activeSnippet.id ? (
                  <>
                    <Check size={13} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>

            <div className="eb-code-meta">
              <span>
                <Terminal
                  size={13}
                  style={{ verticalAlign: "-2px", marginRight: 6 }}
                />
                <code>{activeSnippet.filename}</code> — {activeSnippet.summary}
              </span>
              <code>{activeSnippet.packageTag}</code>
            </div>

            <pre className="eb-code-pre">
              <code>{activeSnippet.code}</code>
            </pre>
          </div>

          <div
            style={{
              marginTop: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 16,
              padding: "18px 20px",
              background: "#ffffff",
              border: "1px solid var(--line)",
              borderRadius: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Sparkles size={18} color="#e04826" />
              <div>
                <strong style={{ display: "block", fontSize: 14 }}>
                  Verify live telemetry inside Studio
                </strong>
                <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                  Watch <code>Iframe loads</code> stay at <code>1</code> when
                  switching between Nooma Starter, Sections Showcase, Simple
                  Starter, and Product Page or resetting a page revision.
                </span>
              </div>
            </div>
            <Link href="/studio" className="eb-cta-primary">
              <Layers size={15} />
              <span>Open /studio</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
