import type { Metadata } from "next";
import Link from "next/link";
import {
  EasyblocksSitePage,
  buildSitePage,
  type Config,
} from "@lololabs/easyblocks-core";
import { postsCollection } from "@/data/posts";
import { easyblocksComponents } from "@/easyblocks/components";
import { easyblocksConfig } from "@/easyblocks/easyblocks.config";
import { createMyCustomFetch } from "@/easyblocks/myCustomFetch";
import { getServerSiteBackend } from "@/easyblocks/siteStore";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: {
    index: false,
    follow: true,
  },
};

const DEFAULT_LOCALE =
  easyblocksConfig.locales?.find((locale) => locale.isDefault)?.code ?? "en-US";

export default async function SiteNotFound() {
  const serverBackend = await getServerSiteBackend();
  const serverConfig: Config = {
    ...easyblocksConfig,
    backend: serverBackend,
    collections: {
      ...(easyblocksConfig.collections ?? {}),
      posts: postsCollection,
    },
  };

  const result = await buildSitePage({
    pathname: "/__system_404__",
    config: serverConfig,
    locale: DEFAULT_LOCALE,
    basePath: "/site",
    fetchExternalData: createMyCustomFetch(),
  });

  const fallback = (
    <main
      style={{
        minHeight: "70vh",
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
        404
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
        Page not found
      </h1>
      <p
        style={{
          margin: "12px 0 28px",
          maxWidth: 480,
          fontSize: 15,
          lineHeight: 1.6,
          color: "#525866",
        }}
      >
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/site"
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "10px 20px",
          borderRadius: 8,
          backgroundColor: "#111318",
          color: "#f9f8f3",
          fontSize: 14,
          fontWeight: 600,
          textDecoration: "none",
        }}
      >
        Back to Home
      </Link>
    </main>
  );

  return (
    <EasyblocksSitePage
      renderablePage={result.renderablePage}
      pageExternalData={result.pageExternalData}
      renderableLayout={result.renderableLayout}
      layoutExternalData={result.layoutExternalData}
      components={easyblocksComponents}
      jsonLd={result.jsonLd}
      fallback={fallback}
    />
  );
}
