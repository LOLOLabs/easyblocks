import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import {
  EasyblocksSitePage,
  buildSitePage,
  toNextMetadata,
  type Config,
} from "@lololabs/easyblocks-core";
import { postsCollection } from "@/data/posts";
import { easyblocksComponents } from "@/easyblocks/components";
import { easyblocksConfig } from "@/easyblocks/easyblocks.config";
import { createMyCustomFetch } from "@/easyblocks/myCustomFetch";
import { getServerSiteBackend } from "@/easyblocks/siteStore";

export const dynamic = "force-dynamic";

interface SitePageProps {
  params: Promise<{ slug?: string[] }>;
}

const DEFAULT_LOCALE =
  easyblocksConfig.locales?.find((locale) => locale.isDefault)?.code ?? "en-US";

function resolvePathname(slug?: string[]): string {
  if (!slug || slug.length === 0) {
    return "/";
  }
  return `/${slug.join("/")}`;
}

function resolveRedirectTarget(toPath: string): string {
  if (
    toPath.startsWith("/site") ||
    toPath.startsWith("http://") ||
    toPath.startsWith("https://")
  ) {
    return toPath;
  }
  return `/site${toPath.startsWith("/") ? toPath : `/${toPath}`}`;
}

async function getServerConfig(): Promise<Config> {
  const serverBackend = await getServerSiteBackend();
  return {
    ...easyblocksConfig,
    backend: serverBackend,
    collections: {
      ...(easyblocksConfig.collections ?? {}),
      posts: postsCollection,
    },
  };
}

export async function generateMetadata({
  params,
}: SitePageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const pathname = resolvePathname(resolvedParams.slug);
  const serverConfig = await getServerConfig();
  const fetchExternalData = createMyCustomFetch();

  const result = await buildSitePage({
    pathname,
    config: serverConfig,
    locale: DEFAULT_LOCALE,
    basePath: "/site",
    fetchExternalData,
  });

  return toNextMetadata(result.seo) as Metadata;
}

export default async function SiteCatchAllPage({ params }: SitePageProps) {
  const resolvedParams = await params;
  const pathname = resolvePathname(resolvedParams.slug);
  const serverConfig = await getServerConfig();
  const fetchExternalData = createMyCustomFetch();

  const result = await buildSitePage({
    pathname,
    config: serverConfig,
    locale: DEFAULT_LOCALE,
    basePath: "/site",
    fetchExternalData,
  });

  if (result.redirect) {
    const target = resolveRedirectTarget(result.redirect.toPath);
    if (
      result.redirect.statusCode === 301 ||
      result.redirect.statusCode === 308
    ) {
      permanentRedirect(target);
    }
    redirect(target);
  }

  if (result.statusCode === 404) {
    notFound();
  }

  return (
    <EasyblocksSitePage
      renderablePage={result.renderablePage}
      pageExternalData={result.pageExternalData}
      renderableLayout={result.renderableLayout}
      layoutExternalData={result.layoutExternalData}
      components={easyblocksComponents}
      jsonLd={result.jsonLd}
    />
  );
}
