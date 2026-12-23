import {
  getSystemPageFolderPath,
  matchRoutePattern,
  normalizeRoutePath,
  resolveNearestSystemPage,
  resolveSiteRoute,
  validateSlug,
} from "./routeMatcher";
import type {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
  PageRecord,
  RedirectRecord,
} from "./types";

function makePage(
  overrides: Partial<PageRecord> & Pick<PageRecord, "id" | "path">
): PageRecord {
  return {
    title: overrides.id,
    slug: overrides.path,
    kind: "static",
    documentId: `doc-${overrides.id}`,
    rootComponentId: "root",
    status: "published",
    seo: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeCollection(
  id: string,
  items: DynamicCollectionItem[]
): DynamicCollectionDefinition {
  return {
    id,
    label: id,
    paramName: "slug",
    rootParamProp: "slug",
    listItems: async () => items,
    getItemBySlug: async (slug) =>
      items.find((item) => item.slug === slug) ?? null,
    getItemById: async (itemId) =>
      items.find((item) => item.id === itemId) ?? null,
  };
}

describe("normalizeRoutePath", () => {
  test("normalizes root and empty paths", () => {
    expect(normalizeRoutePath("")).toBe("/");
    expect(normalizeRoutePath("   ")).toBe("/");
    expect(normalizeRoutePath("/")).toBe("/");
    expect(normalizeRoutePath("///")).toBe("/");
  });

  test("adds leading slash, removes trailing slash, and collapses duplicates", () => {
    expect(normalizeRoutePath("about")).toBe("/about");
    expect(normalizeRoutePath("/about/")).toBe("/about");
    expect(normalizeRoutePath("//blog///post-one/")).toBe("/blog/post-one");
  });

  test("strips query strings and hashes", () => {
    expect(normalizeRoutePath("/Products/Shoes?sort=asc#top")).toBe(
      "/products/shoes"
    );
    expect(normalizeRoutePath("/#hero")).toBe("/");
  });

  test("lowercases static segments while preserving dynamic param casing", () => {
    expect(normalizeRoutePath("/Blog/[postSlug]/")).toBe("/blog/[postSlug]");
    expect(normalizeRoutePath("/Docs/[...docPath]?v=2")).toBe(
      "/docs/[...docPath]"
    );
  });
});

describe("validateSlug", () => {
  test("accepts valid static and dynamic slugs", () => {
    expect(validateSlug("/").valid).toBe(true);
    expect(validateSlug("about-us")).toEqual({
      valid: true,
      normalized: "/about-us",
    });
    expect(validateSlug("/blog/2026/my-post")).toEqual({
      valid: true,
      normalized: "/blog/2026/my-post",
    });
    expect(validateSlug("/blog/[postSlug]").valid).toBe(true);
    expect(validateSlug("/docs/[...slugPath]").valid).toBe(true);
  });

  test("rejects empty, spaces, uppercase static, double slashes, and invalid characters", () => {
    expect(validateSlug("").valid).toBe(false);
    expect(validateSlug("   ").valid).toBe(false);
    expect(validateSlug("/my page").valid).toBe(false);
    expect(validateSlug("/About").valid).toBe(false);
    expect(validateSlug("/blog//post").valid).toBe(false);
    expect(validateSlug("/blog/my_post").valid).toBe(false);
    expect(validateSlug("/blog/post!").valid).toBe(false);
    expect(validateSlug("/blog/-post").valid).toBe(false);
    expect(validateSlug("/blog/post-").valid).toBe(false);
    expect(validateSlug("/blog/post--two").valid).toBe(false);
    expect(validateSlug("/blog?a=1").valid).toBe(false);
    expect(validateSlug("/docs/[...slug]/extra").valid).toBe(false);
  });
});

describe("matchRoutePattern", () => {
  test("matches static routes", () => {
    expect(matchRoutePattern("/", "/")).toEqual({
      matched: true,
      params: {},
      score: 0,
    });
    expect(matchRoutePattern("/about/team", "/About/Team/")).toEqual({
      matched: true,
      params: {},
      score: 200,
    });
    expect(matchRoutePattern("/about", "/about/team").matched).toBe(false);
  });

  test("matches single dynamic param routes", () => {
    const result = matchRoutePattern("/blog/[slug]", "/blog/hello-world");
    expect(result.matched).toBe(true);
    expect(result.params).toEqual({ slug: "hello-world" });
    expect(matchRoutePattern("/blog/[slug]", "/blog").matched).toBe(false);
    expect(matchRoutePattern("/blog/[slug]", "/blog/a/b").matched).toBe(false);
  });

  test("matches catch-all routes and scores specificity properly", () => {
    const catchAll = matchRoutePattern("/docs/[...slug]", "/docs/guides/start");
    expect(catchAll.matched).toBe(true);
    expect(catchAll.params).toEqual({ slug: ["guides", "start"] });
    expect(matchRoutePattern("/docs/[...slug]", "/docs").matched).toBe(false);

    const exactScore = matchRoutePattern(
      "/blog/featured",
      "/blog/featured"
    ).score;
    const dynamicScore = matchRoutePattern(
      "/blog/[slug]",
      "/blog/featured"
    ).score;
    const catchAllScore = matchRoutePattern(
      "/blog/[...slug]",
      "/blog/featured"
    ).score;
    const rootCatchAllScore = matchRoutePattern(
      "/[...slug]",
      "/blog/featured"
    ).score;

    expect(exactScore).toBeGreaterThan(dynamicScore);
    expect(dynamicScore).toBeGreaterThan(catchAllScore);
    expect(catchAllScore).toBeGreaterThan(rootCatchAllScore);
  });
});

describe("resolveSiteRoute", () => {
  const home = makePage({ id: "home", path: "/" });
  const about = makePage({
    id: "about",
    path: "/about",
    localizedPaths: { fr: "/a-propos" },
  });
  const nestedStatic = makePage({ id: "team", path: "/about/team" });
  const draftPage = makePage({
    id: "draft",
    path: "/secret-preview",
    status: "draft",
  });
  const blogPost = makePage({
    id: "blog-post",
    path: "/blog/[slug]",
    kind: "dynamic",
    dynamicConfig: {
      collectionId: "posts",
      paramName: "slug",
      rootParamProp: "slug",
    },
  });
  const blogFeatured = makePage({
    id: "blog-featured",
    path: "/blog/featured",
  });
  const docsCatchAll = makePage({
    id: "docs-catch-all",
    path: "/docs/[...slug]",
    kind: "dynamic",
    dynamicConfig: {
      collectionId: "docs",
      paramName: "slug",
      rootParamProp: "slug",
    },
  });
  const genericCatchAll = makePage({
    id: "generic-catch-all",
    path: "/[...slug]",
    kind: "dynamic",
    dynamicConfig: {
      collectionId: "posts",
      paramName: "slug",
      rootParamProp: "slug",
    },
  });
  const missingCollectionPage = makePage({
    id: "missing-col",
    path: "/events/[slug]",
    kind: "dynamic",
    dynamicConfig: {
      collectionId: "non-existent",
      paramName: "slug",
      rootParamProp: "slug",
    },
  });
  const system404 = makePage({
    id: "not-found",
    path: "/404",
    kind: "system",
    systemPageType: "404",
  });

  const postsCollection = makeCollection("posts", [
    {
      id: "p1",
      slug: "hello-world",
      label: "Hello World",
      published: true,
      data: {},
    },
    {
      id: "p2",
      slug: "draft-post",
      label: "Draft Post",
      published: false,
      data: {},
    },
  ]);

  const docsCollection = makeCollection("docs", [
    {
      id: "d1",
      slug: "guides/getting-started",
      label: "Getting Started",
      published: true,
      data: {},
    },
  ]);

  const redirects: RedirectRecord[] = [
    {
      id: "r1",
      fromPath: "/old-about",
      toPath: "/about",
      statusCode: 301,
      enabled: true,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "r2",
      fromPath: "/disabled-redirect",
      toPath: "/about",
      statusCode: 302,
      enabled: false,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ];

  const allPages = [
    genericCatchAll,
    home,
    about,
    nestedStatic,
    draftPage,
    blogPost,
    blogFeatured,
    docsCatchAll,
    missingCollectionPage,
    system404,
  ];

  const collections = {
    posts: postsCollection,
    docs: docsCollection,
  };

  test("resolves static and nested static routes", async () => {
    const res1 = await resolveSiteRoute({ pathname: "/", pages: allPages });
    expect(res1).toMatchObject({ type: "page", statusCode: 200, page: home });

    const res2 = await resolveSiteRoute({
      pathname: "/About/Team/",
      pages: allPages,
    });
    expect(res2).toMatchObject({
      type: "page",
      statusCode: 200,
      page: nestedStatic,
      matchedPath: "/about/team",
    });
  });

  test("resolves localized static routes", async () => {
    const res = await resolveSiteRoute({
      pathname: "/a-propos",
      pages: allPages,
      locale: "fr",
    });
    expect(res).toMatchObject({ type: "page", statusCode: 200, page: about });

    const resWrongLocale = await resolveSiteRoute({
      pathname: "/a-propos",
      pages: allPages,
      locale: "en",
    });
    expect(resWrongLocale).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });
  });

  test("resolves enabled redirects and ignores disabled redirects", async () => {
    const resEnabled = await resolveSiteRoute({
      pathname: "/old-about/",
      pages: allPages,
      redirects,
    });
    expect(resEnabled).toEqual({
      type: "redirect",
      statusCode: 301,
      redirect: redirects[0],
    });

    const resDisabled = await resolveSiteRoute({
      pathname: "/disabled-redirect",
      pages: allPages,
      redirects,
    });
    expect(resDisabled).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });
  });

  test("filters draft pages unless includeDrafts is true", async () => {
    const prodRes = await resolveSiteRoute({
      pathname: "/secret-preview",
      pages: allPages,
    });
    expect(prodRes).toMatchObject({ type: "not-found", statusCode: 404 });

    const draftRes = await resolveSiteRoute({
      pathname: "/secret-preview",
      pages: allPages,
      includeDrafts: true,
    });
    expect(draftRes).toMatchObject({
      type: "page",
      statusCode: 200,
      page: draftPage,
    });
  });

  test("prefers static match over dynamic match", async () => {
    const res = await resolveSiteRoute({
      pathname: "/blog/featured",
      pages: allPages,
      collections,
    });
    expect(res).toMatchObject({
      type: "page",
      statusCode: 200,
      page: blogFeatured,
      params: {},
    });
  });

  test("resolves [slug] and [...slug] dynamic routes with specificity ordering", async () => {
    const postRes = await resolveSiteRoute({
      pathname: "/blog/hello-world",
      pages: allPages,
      collections,
    });
    expect(postRes).toMatchObject({
      type: "page",
      statusCode: 200,
      page: blogPost,
      params: { slug: "hello-world" },
      dynamicItem: expect.objectContaining({ id: "p1" }),
    });

    const docRes = await resolveSiteRoute({
      pathname: "/docs/guides/getting-started",
      pages: allPages,
      collections,
    });
    expect(docRes).toMatchObject({
      type: "page",
      statusCode: 200,
      page: docsCatchAll,
      params: { slug: ["guides", "getting-started"] },
      dynamicItem: expect.objectContaining({ id: "d1" }),
    });
  });

  test("returns 404 for missing dynamic item, unpublished item, or missing collection", async () => {
    const missingItem = await resolveSiteRoute({
      pathname: "/blog/does-not-exist",
      pages: allPages,
      collections,
    });
    expect(missingItem).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });

    const unpublishedItem = await resolveSiteRoute({
      pathname: "/blog/draft-post",
      pages: allPages,
      collections,
    });
    expect(unpublishedItem).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });

    const unpublishedIncluded = await resolveSiteRoute({
      pathname: "/blog/draft-post",
      pages: allPages,
      collections,
      includeDrafts: true,
    });
    expect(unpublishedIncluded).toMatchObject({
      type: "page",
      statusCode: 200,
      page: blogPost,
      dynamicItem: expect.objectContaining({ id: "p2" }),
    });

    const missingCol = await resolveSiteRoute({
      pathname: "/events/summer-conf",
      pages: allPages,
      collections,
    });
    expect(missingCol).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });
  });

  test("resolveNearestSystemPage and resolveSiteRoute prefer scoped subfolder not-found pages", async () => {
    const postsNotFound = makePage({
      id: "posts-404",
      path: "/posts/not-found",
      kind: "system",
      systemPageType: "404",
    });
    const scopedPages = [...allPages, postsNotFound];

    expect(getSystemPageFolderPath(system404)).toBe("/");
    expect(getSystemPageFolderPath(postsNotFound)).toBe("/posts");
    expect(
      resolveNearestSystemPage(scopedPages, "/posts/missing/deep", "404")?.id
    ).toBe("posts-404");
    expect(resolveNearestSystemPage(scopedPages, "/unknown", "404")?.id).toBe(
      system404.id
    );

    const resPosts = await resolveSiteRoute({
      pathname: "/posts/does-not-exist",
      pages: scopedPages,
      collections,
    });
    expect(resPosts).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: postsNotFound,
    });

    const resRoot = await resolveSiteRoute({
      pathname: "/completely-unknown",
      pages: scopedPages,
      collections,
    });
    expect(resRoot).toMatchObject({
      type: "not-found",
      statusCode: 404,
      page: system404,
    });
  });
});
