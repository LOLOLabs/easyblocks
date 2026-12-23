import React from "react";
import {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
  LayoutRecord,
  PageRecord,
  SiteSettings,
  createDefaultSiteSettings,
  createIndexedDBBackend,
} from "@lololabs/easyblocks-core";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom";
import { DynamicPreviewBar } from "./DynamicPreviewBar";
import { SitePagesPanel } from "./SitePagesPanel";

const mockPosts: DynamicCollectionItem[] = [
  {
    id: "post-1",
    slug: "building-fast-sites",
    label: "Building Fast Sites",
    published: true,
    data: {},
  },
  {
    id: "post-2",
    slug: "seo-best-practices",
    label: "SEO Best Practices",
    published: false,
    data: {},
  },
];

const postsCollection: DynamicCollectionDefinition = {
  id: "posts",
  label: "Blog Posts",
  paramName: "slug",
  rootParamProp: "post",
  listItems: async () => mockPosts,
  getItemBySlug: async (slug) => mockPosts.find((p) => p.slug === slug) ?? null,
  getItemById: async (id) => mockPosts.find((p) => p.id === id) ?? null,
};

async function setupSiteFixture() {
  const backend = createIndexedDBBackend({
    dbName: `site_pages_panel_test_${Math.random().toString(36).slice(2)}`,
  });

  const layoutDoc = await backend.documents.create({
    entry: { _id: "layout_root", _component: "SiteLayout", sections: [] },
  });
  const homeDoc = await backend.documents.create({
    entry: { _id: "home_root", _component: "$RootSections", data: [] },
  });
  const aboutDoc = await backend.documents.create({
    entry: { _id: "about_root", _component: "$RootSections", data: [] },
  });
  const postsIndexDoc = await backend.documents.create({
    entry: { _id: "posts_root", _component: "$RootSections", data: [] },
  });
  const postDoc = await backend.documents.create({
    entry: { _id: "post_root", _component: "$RootSections", data: [] },
  });
  const notFoundDoc = await backend.documents.create({
    entry: { _id: "404_root", _component: "$RootSections", data: [] },
  });
  const errorDoc = await backend.documents.create({
    entry: { _id: "500_root", _component: "$RootSections", data: [] },
  });

  const defaultLayout: LayoutRecord = await backend.layouts.create({
    name: "Default Layout",
    description: "Header & footer",
    documentId: layoutDoc.id,
    rootComponentId: "SiteLayout",
    scopePath: "/",
    isDefault: true,
    slots: ["main"],
  });

  const homePage: PageRecord = await backend.pages.create({
    title: "Home",
    slug: "/",
    path: "/",
    kind: "static",
    documentId: homeDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
  });

  const aboutPage: PageRecord = await backend.pages.create({
    title: "About",
    slug: "about",
    path: "/about",
    kind: "static",
    parentPageId: homePage.id,
    documentId: aboutDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
  });

  const postsIndexPage: PageRecord = await backend.pages.create({
    title: "Blog",
    slug: "posts",
    path: "/posts",
    kind: "static",
    documentId: postsIndexDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
  });

  const postTemplatePage: PageRecord = await backend.pages.create({
    title: "Blog Post",
    slug: "[slug]",
    path: "/posts/[slug]",
    kind: "dynamic",
    documentId: postDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
    dynamicConfig: {
      collectionId: "posts",
      paramName: "slug",
      rootParamProp: "post",
    },
  });

  const page404: PageRecord = await backend.pages.create({
    title: "Page Not Found",
    slug: "404",
    path: "/404",
    kind: "system",
    systemPageType: "404",
    documentId: notFoundDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
  });

  const page500: PageRecord = await backend.pages.create({
    title: "Server Error",
    slug: "500",
    path: "/500",
    kind: "system",
    systemPageType: "500",
    documentId: errorDoc.id,
    rootComponentId: "$RootSections",
    status: "published",
    seo: {},
  });

  const siteSettings: SiteSettings = await backend.siteSettings.save(
    createDefaultSiteSettings({
      siteName: "Acme Site",
      defaultLayoutId: defaultLayout.id,
      homePageId: homePage.id,
    })
  );

  return {
    backend,
    layouts: [defaultLayout],
    pages: [
      homePage,
      aboutPage,
      postsIndexPage,
      postTemplatePage,
      page404,
      page500,
    ],
    siteSettings,
    homePage,
    aboutPage,
    postsIndexPage,
    postTemplatePage,
    page404,
    page500,
    defaultLayout,
  };
}

describe("SitePagesPanel (Next.js App Router Tree)", () => {
  test("renders unified app/ tree with layout, page, not-found, error, and nested [slug] folder", async () => {
    const fixture = await setupSiteFixture();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={jest.fn()}
        onSelectLayout={jest.fn()}
        onOpenSiteSeo={jest.fn()}
        onOpenPageSeo={jest.fn()}
        onPagesChanged={jest.fn()}
      />
    );

    expect(
      screen.getByRole("heading", { name: "App Router" })
    ).toBeInTheDocument();

    const appFolder = screen.getByTestId("folder-node-/");
    expect(within(appFolder).getByText("Default Layout")).toBeInTheDocument();
    expect(within(appFolder).getByText("Home")).toBeInTheDocument();
    expect(within(appFolder).getByText("404 Page")).toBeInTheDocument();
    expect(within(appFolder).getByText("Error Page")).toBeInTheDocument();

    const aboutFolder = within(appFolder).getByTestId("folder-node-/about");
    expect(within(aboutFolder).getByText("About")).toBeInTheDocument();

    const postsFolder = within(appFolder).getByTestId("folder-node-/posts");
    expect(within(postsFolder).getByText("Blog")).toBeInTheDocument();

    // Expand [slug] subfolder inside /posts
    const slugFolder = within(postsFolder).getByTestId(
      "folder-node-/posts/[slug]"
    );
    const slugToggle = within(slugFolder).getByRole("button", {
      name: "[slug]",
    });
    fireEvent.click(slugToggle);
    expect(within(slugFolder).getByText("Blog Post")).toBeInTheDocument();
    expect(within(slugFolder).getByText("Blog Posts")).toBeInTheDocument();

    // Collapse /posts folder hides children
    const postsToggle = within(postsFolder).getByRole("button", {
      name: "posts",
    });
    fireEvent.click(postsToggle);
    expect(within(postsFolder).queryByText("Blog")).not.toBeInTheDocument();
  });

  test("folder + quick menu creates a scoped nested layout inside /posts", async () => {
    const fixture = await setupSiteFixture();
    const onSelectLayout = jest.fn();
    const onPagesChanged = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={jest.fn()}
        onSelectLayout={onSelectLayout}
        onPagesChanged={onPagesChanged}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add file in /posts" }));
    const menu = screen.getByTestId("quick-menu-/posts");
    fireEvent.click(within(menu).getByRole("button", { name: /layout/i }));

    await waitFor(() => {
      expect(onPagesChanged).toHaveBeenCalledTimes(1);
      expect(onSelectLayout).toHaveBeenCalledWith(
        expect.objectContaining({
          scopePath: "/posts",
          name: "posts Layout",
        })
      );
    });

    const allLayouts = await fixture.backend.layouts.list();
    expect(allLayouts.some((l) => l.scopePath === "/posts")).toBe(true);
  });

  test("folder + quick menu creates a scoped not-found (404) page inside /posts", async () => {
    const fixture = await setupSiteFixture();
    const onSelectPage = jest.fn();
    const onPagesChanged = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={onSelectPage}
        onSelectLayout={jest.fn()}
        onPagesChanged={onPagesChanged}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add file in /posts" }));
    const menu = screen.getByTestId("quick-menu-/posts");
    fireEvent.click(within(menu).getByRole("button", { name: /not-found/i }));

    await waitFor(() => {
      expect(onPagesChanged).toHaveBeenCalledTimes(1);
      expect(onSelectPage).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "system",
          systemPageType: "404",
          path: "/posts/not-found",
        })
      );
    });
  });

  test("New Folder creates a new route folder with starter page", async () => {
    const fixture = await setupSiteFixture();
    const onSelectPage = jest.fn();
    const onPagesChanged = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={onSelectPage}
        onSelectLayout={jest.fn()}
        onPagesChanged={onPagesChanged}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "New Folder" }));
    const form = screen.getByRole("form", { name: "New Folder Form" });

    fireEvent.change(within(form).getByLabelText("Folder Name"), {
      target: { value: "Services" },
    });
    fireEvent.click(
      within(form).getByRole("button", { name: "Create Folder" })
    );

    await waitFor(() => {
      expect(onPagesChanged).toHaveBeenCalledTimes(1);
      expect(onSelectPage).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Services",
          slug: "services",
          path: "/services",
        })
      );
    });
  });

  test("shows SEO score dots, layout inheritance info, and selection callbacks", async () => {
    const fixture = await setupSiteFixture();
    const onSelectPage = jest.fn();
    const onSelectLayout = jest.fn();
    const onOpenPageSeo = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        seoScoreByPageId={{
          [fixture.homePage.id]: 92,
          [fixture.aboutPage.id]: 64,
        }}
        onSelectPage={onSelectPage}
        onSelectLayout={onSelectLayout}
        onOpenPageSeo={onOpenPageSeo}
        onPagesChanged={jest.fn()}
      />
    );

    fireEvent.click(screen.getByText("About"));
    expect(onSelectPage).toHaveBeenCalledWith(fixture.aboutPage);

    fireEvent.click(screen.getByText("Default Layout"));
    expect(onSelectLayout).toHaveBeenCalledWith(fixture.defaultLayout);

    expect(
      screen.getByTestId(`seo-score-dot-${fixture.homePage.id}`)
    ).toHaveAttribute("title", "Google readiness: 92/100");
    expect(
      screen.getByTestId(`seo-score-dot-${fixture.aboutPage.id}`)
    ).toHaveAttribute("title", "Google readiness: 64/100");

    fireEvent.click(
      screen.getByRole("button", { name: "SEO settings for About" })
    );
    expect(onOpenPageSeo).toHaveBeenCalledWith(fixture.aboutPage);

    // Drawer displays inherited layout info
    fireEvent.click(
      screen.getByRole("button", { name: "Page settings for About" })
    );
    const drawer = screen.getByTestId(`page-drawer-${fixture.aboutPage.id}`);
    expect(drawer).toHaveTextContent("Inherits app/layout (Default Layout)");
  });

  test("search filters nested routes and auto-expands matching folders", async () => {
    const fixture = await setupSiteFixture();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={jest.fn()}
        onSelectLayout={jest.fn()}
        onPagesChanged={jest.fn()}
      />
    );

    const search = screen.getByRole("searchbox", { name: "Search pages" });
    fireEvent.change(search, { target: { value: "blog post" } });

    expect(screen.getByText("Blog Post")).toBeInTheDocument();
    expect(screen.queryByText("About")).not.toBeInTheDocument();
  });

  test("changing a Live static page URL creates a 301 redirect when auto-forward is checked", async () => {
    const fixture = await setupSiteFixture();
    const onPagesChanged = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={jest.fn()}
        onSelectLayout={jest.fn()}
        onPagesChanged={onPagesChanged}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Page settings for About" })
    );
    const drawer = screen.getByTestId(`page-drawer-${fixture.aboutPage.id}`);

    fireEvent.change(within(drawer).getByLabelText("Web address for About"), {
      target: { value: "about-us" },
    });

    const redirectCheckbox = within(drawer).getByRole("checkbox");
    expect(redirectCheckbox).toBeChecked();
    expect(drawer).toHaveTextContent(
      "Forward visitors from /about to /about-us automatically"
    );

    fireEvent.click(within(drawer).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onPagesChanged).toHaveBeenCalledTimes(1);
    });

    const updatedPage = await fixture.backend.pages.get({
      id: fixture.aboutPage.id,
    });
    expect(updatedPage?.path).toBe("/about-us");

    const redirects = await fixture.backend.redirects.list();
    expect(redirects).toEqual([
      expect.objectContaining({
        fromPath: "/about",
        toPath: "/about-us",
        statusCode: 301,
        enabled: true,
      }),
    ]);
  });

  test("disables delete for root Home page, root 404, and root default layout", async () => {
    const fixture = await setupSiteFixture();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={jest.fn()}
        onSelectLayout={jest.fn()}
        onPagesChanged={jest.fn()}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Page settings for Home" })
    );
    expect(
      within(
        screen.getByTestId(`page-drawer-${fixture.homePage.id}`)
      ).getByRole("button", { name: "Delete" })
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Page settings for 404 Page" })
    );
    expect(
      within(screen.getByTestId(`page-drawer-${fixture.page404.id}`)).getByRole(
        "button",
        { name: "Delete" }
      )
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Layout settings for Default Layout",
      })
    );
    expect(
      within(
        screen.getByTestId(`layout-drawer-${fixture.defaultLayout.id}`)
      ).getByRole("button", { name: "Delete" })
    ).toBeDisabled();
  });

  test("validates invalid slug with friendly message in Add Page form", async () => {
    const fixture = await setupSiteFixture();
    const onSelectPage = jest.fn();

    render(
      <SitePagesPanel
        backend={fixture.backend}
        pages={fixture.pages}
        layouts={fixture.layouts}
        siteSettings={fixture.siteSettings}
        collections={{ posts: postsCollection }}
        onSelectPage={onSelectPage}
        onSelectLayout={jest.fn()}
        onPagesChanged={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add Page" }));
    const form = screen.getByRole("form", { name: "Add Page Form" });
    fireEvent.change(within(form).getByLabelText("Page Name"), {
      target: { value: "Contact Us" },
    });
    fireEvent.change(within(form).getByLabelText("Web Address (URL)"), {
      target: { value: "Invalid Slug!" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Create Page" }));

    expect(await within(form).findByRole("alert")).toHaveTextContent(
      /Use lowercase letters, numbers, and hyphens only/i
    );
    expect(onSelectPage).not.toHaveBeenCalled();
  });
});

describe("DynamicPreviewBar", () => {
  test("displays template context copy, loads items, filters, switches selection, and resolves URL", async () => {
    const fixture = await setupSiteFixture();
    const onSelectItem = jest.fn();

    const { rerender } = render(
      <DynamicPreviewBar
        page={fixture.postTemplatePage}
        collection={postsCollection}
        selectedItemId={null}
        onSelectItem={onSelectItem}
        basePath="/site"
      />
    );

    expect(screen.getByText("Template")).toBeInTheDocument();
    expect(screen.getByText("Previewing Blog Posts with:")).toBeInTheDocument();
    expect(
      screen.getByText("Changes here update every page in this group")
    ).toBeInTheDocument();

    const select = screen.getByLabelText("Preview item");
    await waitFor(() => {
      expect(
        within(select).getByRole("option", { name: "Building Fast Sites" })
      ).toBeInTheDocument();
    });

    fireEvent.change(select, { target: { value: "post-1" } });
    expect(onSelectItem).toHaveBeenCalledWith(mockPosts[0]);

    rerender(
      <DynamicPreviewBar
        page={fixture.postTemplatePage}
        collection={postsCollection}
        selectedItemId="post-1"
        onSelectItem={onSelectItem}
        basePath="/site"
      />
    );

    expect(screen.getByTestId("dynamic-preview-path")).toHaveTextContent(
      "/site/posts/building-fast-sites"
    );

    fireEvent.change(screen.getByLabelText("Filter preview items"), {
      target: { value: "seo" },
    });
    expect(
      within(select).getByRole("option", { name: "SEO Best Practices" })
    ).toBeInTheDocument();

    rerender(
      <DynamicPreviewBar
        page={fixture.postTemplatePage}
        collection={postsCollection}
        selectedItemId="post-2"
        onSelectItem={onSelectItem}
        basePath="/site"
      />
    );
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByTestId("dynamic-preview-path")).toHaveTextContent(
      "/site/posts/seo-best-practices"
    );
  });
});
