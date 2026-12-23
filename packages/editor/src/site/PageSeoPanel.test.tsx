/** @jest-environment jsdom */
import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  ExternalData,
  NoCodeComponentEntry,
  PageRecord,
  RedirectRecord,
  SiteSettings,
} from "@lololabs/easyblocks-core";
import { PageSeoPanel } from "./PageSeoPanel";
import { SiteSeoModal } from "./SiteSeoModal";

function createSiteSettings(
  overrides: Partial<SiteSettings> = {}
): SiteSettings {
  return {
    id: "site-1",
    siteName: "Acme Studio",
    siteUrl: "https://acme.example",
    defaultLayoutId: null,
    homePageId: "page-home",
    updatedAt: "2026-01-01T00:00:00.000Z",
    seo: {
      siteName: "Acme Studio",
      siteUrl: "https://acme.example",
      titleTemplate: "%s | Acme Studio",
      defaultDescription: "",
      organization: {
        name: "Acme Studio",
      },
      robotsTxt: {
        allowAll: true,
        disallowPaths: ["/studio", "/api"],
      },
      ...(overrides.seo ?? {}),
    },
    ...overrides,
  };
}

function createPage(overrides: Partial<PageRecord> = {}): PageRecord {
  return {
    id: "page-about",
    title: "About",
    slug: "about",
    path: "/about",
    kind: "static",
    documentId: "doc-about",
    rootComponentId: "root-about",
    status: "published",
    seo: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("PageSeoPanel", () => {
  test("renders readiness banner, Google preview, Checklist plain-English coaching, and calls onFocusPath", () => {
    const onFocusPath = jest.fn();
    const onUpdateSeo = jest.fn();
    const siteSettings = createSiteSettings();
    const page = createPage({
      title: "",
      seo: { title: "", description: "" },
    });
    const entry: NoCodeComponentEntry = {
      _id: "root-about",
      _component: "$RootSections",
      data: [
        {
          _id: "img-1",
          _component: "@easyblocks/image",
          src: "https://acme.example/hero.jpg",
          alt: "",
        },
      ],
    };

    render(
      <PageSeoPanel
        page={page}
        siteSettings={siteSettings}
        entry={entry}
        onUpdateSeo={onUpdateSeo}
        onFocusPath={onFocusPath}
      />
    );

    // Readiness banner & Google preview visible immediately on default tab
    expect(screen.getByTestId("seo-score-badge")).toBeInTheDocument();
    expect(
      screen.getByText(/Let's polish this page for Google/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId("serp-preview")).toBeInTheDocument();
    expect(
      screen.getByText(/How your page looks on Google/i)
    ).toBeInTheDocument();

    // Switch to Checklist tab and verify plain-English coaching + Show on page
    fireEvent.click(screen.getByRole("tab", { name: /Checklist/i }));
    expect(
      screen.getByText(/Add one main headline to your page/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Add a short page summary/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Add a quick description for this image/i)
    ).toBeInTheDocument();

    const showButtons = screen.getAllByRole("button", { name: "Show on page" });
    expect(showButtons.length).toBeGreaterThan(0);
    fireEvent.click(showButtons[0]);
    expect(onFocusPath).toHaveBeenCalledWith("data.0");
  });

  test("Auto-Fill Smart Defaults extracts headline and summary from entry and calls onUpdateSeo", () => {
    const onUpdateSeo = jest.fn();
    const page = createPage({
      title: "",
      seo: { title: "", description: "" },
    });
    const entry: NoCodeComponentEntry = {
      _id: "root-home",
      _component: "$RootSections",
      data: [
        {
          _id: "hero-heading",
          _component: "@easyblocks/text",
          accessibilityRole: "h1",
          text: {
            id: "local.hero1",
            widgetId: "@easyblocks/local-text",
            value: {
              "en-US": "Handcrafted Sourdough Bakery in Austin",
            },
          },
        },
        {
          _id: "hero-copy",
          _component: "@easyblocks/text",
          text: {
            id: "ext.intro",
            widgetId: "custom/cms-text",
          },
        },
      ],
    };
    const externalData: ExternalData = {
      "ext.intro": {
        type: "string",
        value:
          "Visit our cozy neighborhood bakery every morning for warm artisan loaves, flaky croissants, and freshly brewed local coffee.",
      },
    };

    render(
      <PageSeoPanel
        page={page}
        siteSettings={createSiteSettings()}
        entry={entry}
        externalData={externalData}
        locale="en-US"
        onUpdateSeo={onUpdateSeo}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Auto-Fill Smart Defaults/i })
    );

    expect(onUpdateSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Handcrafted Sourdough Bakery in Austin",
        description:
          "Visit our cozy neighborhood bakery every morning for warm artisan loaves, flaky croissants, and freshly brewed local coffee.",
      })
    );
    expect(
      screen.getByText(/Filled from your page content!/i)
    ).toBeInTheDocument();
  });

  test("updates Page Title and calls onUpdateSeo", () => {
    const onUpdateSeo = jest.fn();
    render(
      <PageSeoPanel
        page={createPage({ seo: { title: "Initial Title" } })}
        siteSettings={createSiteSettings()}
        onUpdateSeo={onUpdateSeo}
      />
    );

    const titleInput = screen.getByLabelText("Page Title");
    fireEvent.change(titleInput, {
      target: { value: "About Acme Studio - Visual Page Builder" },
    });

    expect(onUpdateSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "About Acme Studio - Visual Page Builder",
      })
    );
  });

  test("shows friendly dynamic variable chips on dynamic pages and inserts into title", () => {
    const onUpdateSeo = jest.fn();
    const dynamicPage = createPage({
      id: "page-blog-post",
      title: "Blog Post",
      slug: "blog/[slug]",
      path: "/blog/[slug]",
      kind: "dynamic",
      dynamicConfig: {
        collectionId: "posts",
        paramName: "slug",
        rootParamProp: "post",
      },
      seo: {
        title: "",
      },
    });

    render(
      <PageSeoPanel
        page={dynamicPage}
        siteSettings={createSiteSettings()}
        onUpdateSeo={onUpdateSeo}
      />
    );

    const titleChip = screen.getByRole("button", { name: "+ Post Title" });
    expect(titleChip).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "+ Post Summary" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "+ Author" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "+ Site Name" })
    ).toBeInTheDocument();

    fireEvent.click(titleChip);
    expect(onUpdateSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "{{post.title}}",
      })
    );
  });

  test("expands Advanced Settings (Optional) to reveal canonical URL and JSON-LD preview", () => {
    render(
      <PageSeoPanel
        page={createPage()}
        siteSettings={createSiteSettings()}
        onUpdateSeo={jest.fn()}
      />
    );

    expect(screen.queryByTestId("jsonld-preview")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Advanced Settings \(Optional\)/i })
    );

    expect(screen.getByLabelText("Canonical URL")).toBeInTheDocument();
    expect(screen.getByTestId("jsonld-preview")).toBeInTheDocument();
  });
});

describe("SiteSeoModal", () => {
  test("validates Link Forwarding self-loop error and saves updated site settings", async () => {
    const onClose = jest.fn();
    const onSaveSiteSettings = jest.fn();
    const onCreateRedirect = jest.fn();

    const redirects: RedirectRecord[] = [
      {
        id: "r-1",
        fromPath: "/legacy",
        toPath: "/modern",
        statusCode: 301,
        enabled: true,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    render(
      <SiteSeoModal
        isOpen={true}
        siteSettings={createSiteSettings()}
        redirects={redirects}
        onClose={onClose}
        onSaveSiteSettings={onSaveSiteSettings}
        onCreateRedirect={onCreateRedirect}
      />
    );

    // Switch to Link Forwarding tab and test self-loop validation
    fireEvent.click(screen.getByRole("tab", { name: /Link Forwarding/i }));
    fireEvent.change(screen.getByLabelText("Old web link"), {
      target: { value: "/same-page" },
    });
    fireEvent.change(screen.getByLabelText("New web link"), {
      target: { value: "/same-page" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add forward" }));

    expect(screen.getByRole("alert")).toHaveTextContent(/self-loop/i);
    expect(onCreateRedirect).not.toHaveBeenCalled();

    // Update Site Name on Site Info & Branding tab and save
    fireEvent.click(screen.getByRole("tab", { name: /Site Info & Branding/i }));
    fireEvent.change(screen.getByLabelText("Site Name"), {
      target: { value: "Acme Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    await waitFor(() => {
      expect(onSaveSiteSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          siteName: "Acme Updated",
          seo: expect.objectContaining({
            siteName: "Acme Updated",
          }),
        })
      );
      expect(
        screen.getByRole("button", { name: "Save settings" })
      ).toBeEnabled();
    });
  });
});
