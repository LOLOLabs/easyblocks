import { createIndexedDBBackend } from "../IndexedDBBackend";
import type { Config, ExternalData, RequestedExternalData } from "../types";
import {
  buildSitePage,
  createDefaultSiteSettings,
  resolveLayoutForPath,
} from "./buildSitePage";
import type {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
} from "./types";

const mockPosts: DynamicCollectionItem[] = [
  {
    id: "post-1",
    slug: "hello-world",
    label: "Hello World",
    updatedAt: "2026-01-10T00:00:00.000Z",
    published: true,
    data: {
      title: { type: "text", value: "Hello World" },
      excerpt: { type: "text", value: "Our very first post." },
    },
    seo: {
      type: "article",
      publishedTime: "2026-01-01T00:00:00.000Z",
      modifiedTime: "2026-01-10T00:00:00.000Z",
      author: "Jane Doe",
    },
  },
];

const postsCollection: DynamicCollectionDefinition = {
  id: "posts",
  label: "Posts",
  paramName: "slug",
  rootParamProp: "post",
  listItems: async () => mockPosts,
  getItemBySlug: async (slug) =>
    mockPosts.find((item) => item.slug === slug) ?? null,
  getItemById: async (id) => mockPosts.find((item) => item.id === id) ?? null,
};

async function createTestFixture() {
  const backend = createIndexedDBBackend({
    dbName: `build_site_page_test_${Math.random().toString(36).slice(2)}`,
  });

  const layoutDoc = await backend.documents.create({
    entry: {
      _id: "layout-root",
      _component: "SiteLayout",
      navLabel: {
        id: "nav-main",
        widgetId: "remote-label",
      },
    },
  });

  const homeDoc = await backend.documents.create({
    entry: {
      _id: "home-root",
      _component: "StandardPage",
      headline: {
        id: "home-headline",
        widgetId: "remote-label",
      },
    },
  });

  const landingDoc = await backend.documents.create({
    entry: {
      _id: "landing-root",
      _component: "StandardPage",
      headline: {
        id: null,
        widgetId: "remote-label",
      },
    },
  });

  const postDoc = await backend.documents.create({
    entry: {
      _id: "post-root",
      _component: "PostDetailPage",
      title: {
        id: "$.post",
        key: "title",
        widgetId: "@easyblocks/local-text",
      },
      extra: {
        id: "post-extra",
        widgetId: "remote-label",
      },
    },
  });

  const notFoundDoc = await backend.documents.create({
    entry: {
      _id: "not-found-root",
      _component: "StandardPage",
      headline: {
        id: null,
        widgetId: "remote-label",
      },
    },
  });

  const defaultLayout = await backend.layouts.create({
    id: "layout-default",
    name: "Default Layout",
    documentId: layoutDoc.id,
    rootComponentId: "SiteLayout",
    isDefault: true,
    slots: ["children"],
  });

  await backend.siteSettings.save(
    createDefaultSiteSettings({
      siteName: "Acme Blog",
      siteUrl: "https://acme.example",
      defaultLayoutId: defaultLayout.id,
      seo: {
        siteName: "Acme Blog",
        siteUrl: "https://acme.example",
        titleTemplate: "%s | Acme Blog",
        defaultDescription: "Acme insights",
      },
    })
  );

  const homePage = await backend.pages.create({
    id: "page-home",
    title: "Home",
    slug: "",
    path: "/",
    kind: "static",
    documentId: homeDoc.id,
    rootComponentId: "StandardPage",
    status: "published",
    seo: {
      title: "Welcome",
      description: "Acme home page",
    },
  });

  await backend.pages.create({
    id: "page-landing",
    title: "Landing",
    slug: "landing",
    path: "/landing",
    kind: "static",
    documentId: landingDoc.id,
    rootComponentId: "StandardPage",
    layoutId: null,
    status: "published",
    seo: {
      title: "Landing",
    },
  });

  const blogIndexPage = await backend.pages.create({
    id: "page-blog",
    title: "Blog",
    slug: "posts",
    path: "/posts",
    kind: "static",
    documentId: homeDoc.id,
    rootComponentId: "StandardPage",
    parentPageId: homePage.id,
    status: "published",
    seo: {
      title: "Blog",
    },
  });

  await backend.pages.create({
    id: "page-post-detail",
    title: "Post Detail",
    slug: "[slug]",
    path: "/posts/[slug]",
    kind: "dynamic",
    documentId: postDoc.id,
    rootComponentId: "PostDetailPage",
    parentPageId: blogIndexPage.id,
    status: "published",
    dynamicConfig: {
      collectionId: "posts",
      paramName: "slug",
      rootParamProp: "post",
      seoTemplates: {
        title: "{{post.title}}",
        description: "{{post.excerpt}}",
      },
    },
    seo: {
      structuredData: {
        preset: "BlogPosting",
      },
    },
  });

  await backend.pages.create({
    id: "page-404",
    title: "Not Found",
    slug: "404",
    path: "/404",
    kind: "system",
    systemPageType: "404",
    documentId: notFoundDoc.id,
    rootComponentId: "StandardPage",
    status: "published",
    seo: {
      title: "404 Not Found",
    },
  });

  await backend.redirects.create({
    id: "redir-old",
    fromPath: "/old-home",
    toPath: "/",
    statusCode: 301,
    enabled: true,
  });

  const config: Config = {
    backend,
    locales: [{ code: "en", isDefault: true }],
    collections: {
      posts: postsCollection,
    },
    components: [
      {
        id: "SiteLayout",
        schema: [
          {
            type: "remote-label",
            prop: "navLabel",
          },
        ],
      },
      {
        id: "StandardPage",
        schema: [
          {
            type: "remote-label",
            prop: "headline",
          },
        ],
      },
      {
        id: "PostDetailPage",
        schema: [
          {
            type: "text",
            prop: "title",
          },
          {
            type: "remote-label",
            prop: "extra",
          },
        ],
      },
    ],
    types: {
      "remote-label": {
        type: "external",
        widgets: [
          {
            id: "remote-label",
            component: () => null,
          },
        ],
      },
    },
  };

  return { backend, config, defaultLayout };
}

describe("buildSitePage", () => {
  test("resolves redirect with 301 and skips document compilation", async () => {
    const { config } = await createTestFixture();

    const result = await buildSitePage({
      pathname: "/old-home",
      config,
      locale: "en",
    });

    expect(result.statusCode).toBe(301);
    expect(result.redirect).toMatchObject({
      fromPath: "/old-home",
      toPath: "/",
      statusCode: 301,
    });
    expect(result.renderablePage).toBeNull();
    expect(result.renderableLayout).toBeNull();
    expect(result.seo.robots.index).toBe(false);
    expect(result.jsonLd).toEqual([]);
  });

  test("compiles static page and default layout with isolated external data", async () => {
    const { config, defaultLayout } = await createTestFixture();
    const fetchCalls: Array<{
      resources: RequestedExternalData;
      isLayout: boolean;
    }> = [];

    const result = await buildSitePage({
      pathname: "/",
      config,
      locale: "en",
      fetchExternalData: async (resources, context) => {
        fetchCalls.push({ resources, isLayout: context.isLayout });
        const out: ExternalData = {};
        for (const key of Object.keys(resources)) {
          out[key] = {
            value: context.isLayout ? "Layout Nav" : "Home Headline",
          };
        }
        return out;
      },
    });

    expect(result.statusCode).toBe(200);
    expect(result.redirect).toBeNull();
    expect(result.layout?.id).toBe(defaultLayout.id);
    expect(result.renderablePage).not.toBeNull();
    expect(result.renderableLayout).not.toBeNull();

    expect(Object.keys(result.requestedPageExternalData)).toEqual([
      "home-root.headline",
    ]);
    expect(Object.keys(result.requestedLayoutExternalData)).toEqual([
      "layout-root.navLabel",
    ]);

    expect(result.pageExternalData).toEqual({
      "home-root.headline": { value: "Home Headline" },
    });
    expect(result.layoutExternalData).toEqual({
      "layout-root.navLabel": { value: "Layout Nav" },
    });

    expect(fetchCalls).toHaveLength(2);
    expect(fetchCalls[0].isLayout).toBe(false);
    expect(fetchCalls[1].isLayout).toBe(true);
  });

  test("returns renderableLayout: null when page explicitly sets layoutId: null", async () => {
    const { config } = await createTestFixture();

    const result = await buildSitePage({
      pathname: "/landing",
      config,
      locale: "en",
    });

    expect(result.statusCode).toBe(200);
    expect(result.page?.id).toBe("page-landing");
    expect(result.layout).toBeNull();
    expect(result.renderableLayout).toBeNull();
    expect(result.renderablePage).not.toBeNull();
  });

  test("resolves dynamic page, injects $.post without clobbering, interpolates SEO, and emits BreadcrumbList + BlogPosting JSON-LD", async () => {
    const { config } = await createTestFixture();

    const result = await buildSitePage({
      pathname: "/posts/hello-world",
      config,
      locale: "en",
      fetchExternalData: async (resources) => {
        const out: ExternalData = {};
        for (const key of Object.keys(resources)) {
          out[key] = { value: `fetched:${key}` };
        }
        // Attempt to clobber $.post to verify buildSitePage protects it
        out["$.post"] = { value: "clobbered" };
        return out;
      },
    });

    expect(result.statusCode).toBe(200);
    expect(result.dynamicItem?.id).toBe("post-1");
    expect(result.pageExternalData["$.post"]).toEqual({
      type: "object",
      value: mockPosts[0].data,
    });
    expect(result.pageExternalData["post-root.extra"]).toEqual({
      value: "fetched:post-root.extra",
    });
    expect(result.seo.title).toBe("Hello World | Acme Blog");
    expect(result.seo.description).toBe("Our very first post.");

    const types = result.jsonLd.map((node) => node["@type"]);
    expect(types).toContain("BreadcrumbList");
    expect(types).toContain("BlogPosting");

    const breadcrumb = result.jsonLd.find(
      (node) => node["@type"] === "BreadcrumbList"
    ) as { itemListElement?: Array<{ name: string; item: string }> };
    expect(breadcrumb?.itemListElement).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Home",
          item: "https://acme.example/",
        }),
        expect.objectContaining({
          name: "Blog",
          item: "https://acme.example/posts",
        }),
        expect.objectContaining({
          name: "Hello World",
          item: "https://acme.example/posts/hello-world",
        }),
      ])
    );
  });

  test("returns 404 with system 404 page and noindex when route is missing", async () => {
    const { config } = await createTestFixture();

    const result = await buildSitePage({
      pathname: "/does-not-exist",
      config,
      locale: "en",
    });

    expect(result.statusCode).toBe(404);
    expect(result.page?.id).toBe("page-404");
    expect(result.renderablePage).not.toBeNull();
    expect(result.seo.robots.index).toBe(false);
  });

  test("inherits nearest folder-scoped layout (Next.js App Router semantics)", async () => {
    const { backend, config, defaultLayout } = await createTestFixture();

    await backend.layouts.put({
      ...defaultLayout,
      scopePath: "/",
    });

    const postsLayoutDoc = await backend.documents.create({
      entry: {
        _id: "posts-layout-root",
        _component: "SiteLayout",
        navLabel: "Blog Nav",
      },
    });
    const postsLayout = await backend.layouts.create({
      name: "Posts Layout",
      documentId: postsLayoutDoc.id,
      rootComponentId: "SiteLayout",
      scopePath: "/posts",
      isDefault: false,
      slots: ["main"],
    });

    const layouts = await backend.layouts.list();
    const pages = await backend.pages.list();
    const homePage = pages.find((p) => p.id === "page-home");
    const postsIndex = pages.find((p) => p.id === "page-blog");
    const postDetail = pages.find((p) => p.id === "page-post-detail");
    const landingPage = pages.find((p) => p.id === "page-landing");
    const siteSettings = await backend.siteSettings.get();

    expect(homePage).toBeDefined();
    expect(postsIndex).toBeDefined();
    expect(postDetail).toBeDefined();

    expect(
      resolveLayoutForPath({
        page: postsIndex,
        layouts,
        siteSettings,
      })?.id
    ).toBe(postsLayout.id);
    expect(
      resolveLayoutForPath({
        page: postDetail,
        layouts,
        siteSettings,
      })?.id
    ).toBe(postsLayout.id);
    expect(
      resolveLayoutForPath({
        page: homePage,
        layouts,
        siteSettings,
      })?.id
    ).toBe(defaultLayout.id);
    expect(
      resolveLayoutForPath({
        page: landingPage,
        layouts,
        siteSettings,
      })
    ).toBeNull();

    const postResult = await buildSitePage({
      pathname: "/posts/hello-world",
      config,
      locale: "en",
    });
    expect(postResult.layout?.id).toBe(postsLayout.id);
  });
});
