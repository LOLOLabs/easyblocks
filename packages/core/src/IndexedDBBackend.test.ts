import { createIndexedDBBackend } from "./IndexedDBBackend";

describe("IndexedDBBackend (in-memory fallback)", () => {
  test("creates, retrieves, updates with monotonic version, lists, and deletes documents", async () => {
    const backend = createIndexedDBBackend({ dbName: "test_db" });

    const created = await backend.documents.create({
      entry: { _id: "root-1", _component: "Page", body: [] },
    });

    expect(created.id).toMatch(/^doc_/);
    expect(created.version).toBe(1);

    const fetched = await backend.documents.get({ id: created.id });
    expect(fetched).toEqual(created);

    const updated = await backend.documents.update({
      id: created.id,
      version: 1,
      entry: {
        _id: "root-1",
        _component: "Page",
        body: [{ _id: "s1", _component: "Section" }],
      },
    });

    expect(updated.version).toBe(2);
    expect(updated.entry.body).toHaveLength(1);

    const listed = await backend.documents.list();
    expect(listed).toHaveLength(1);

    await backend.documents.delete({ id: created.id });
    await expect(backend.documents.get({ id: created.id })).rejects.toThrow(
      /not found/
    );
  });

  test("creates, retrieves, updates, and deletes templates", async () => {
    const backend = createIndexedDBBackend();

    const tpl = await backend.templates.create({
      label: "Hero Section",
      entry: { _id: "hero-1", _component: "Hero" },
      width: 1200,
      widthAuto: false,
    });

    expect(tpl.id).toMatch(/^tpl_/);
    expect(tpl.isUserDefined).toBe(true);

    const all = await backend.templates.getAll();
    expect(all).toHaveLength(1);

    const updated = await backend.templates.update({
      id: tpl.id,
      label: "Updated Hero",
    });
    expect(updated.label).toBe("Updated Hero");

    const fetched = await backend.templates.get({ id: tpl.id });
    expect(fetched.label).toBe("Updated Hero");

    await backend.templates.delete({ id: tpl.id });
    expect(await backend.templates.getAll()).toHaveLength(0);
  });

  test("performs full CRUD for pages including getByPath, localizedPaths, and getSystemPage", async () => {
    const backend = createIndexedDBBackend({ dbName: "test_pages_db" });

    expect(await backend.pages.get({ id: "missing" })).toBeNull();
    expect(await backend.pages.getByPath({ path: "/about" })).toBeNull();
    expect(await backend.pages.getSystemPage({ type: "404" })).toBeNull();

    const home = await backend.pages.create({
      title: "Home",
      slug: "",
      path: "/",
      kind: "static",
      documentId: "doc_home",
      rootComponentId: "root_home",
      status: "published",
      seo: { title: "Home" },
    });

    expect(home.id).toMatch(/^page_/);
    expect(home.createdAt).toBeTruthy();
    expect(home.updatedAt).toBeTruthy();

    const about = await backend.pages.create({
      title: "About",
      slug: "about",
      path: "/about/",
      kind: "static",
      documentId: "doc_about",
      rootComponentId: "root_about",
      status: "published",
      seo: { title: "About Us" },
      localizedPaths: {
        es: "/nosotros/",
        fr: "a-propos",
      },
    });

    const notFound = await backend.pages.create({
      id: "page_404",
      title: "Not Found",
      slug: "404",
      path: "/404",
      kind: "system",
      systemPageType: "404",
      documentId: "doc_404",
      rootComponentId: "root_404",
      status: "published",
      seo: { title: "404" },
    });

    expect(await backend.pages.list()).toHaveLength(3);
    expect(await backend.pages.get({ id: about.id })).toEqual(about);

    // Path normalization (leading/trailing slashes)
    expect((await backend.pages.getByPath({ path: "" }))?.id).toBe(home.id);
    expect((await backend.pages.getByPath({ path: "/" }))?.id).toBe(home.id);
    expect((await backend.pages.getByPath({ path: "about" }))?.id).toBe(
      about.id
    );
    expect((await backend.pages.getByPath({ path: "/about/" }))?.id).toBe(
      about.id
    );

    // Localized paths
    expect(
      (await backend.pages.getByPath({ path: "/nosotros", locale: "es" }))?.id
    ).toBe(about.id);
    expect(
      (await backend.pages.getByPath({ path: "/a-propos/", locale: "fr" }))?.id
    ).toBe(about.id);
    // Fallback to default path when locale has no override
    expect(
      (await backend.pages.getByPath({ path: "/about", locale: "de" }))?.id
    ).toBe(about.id);

    // System page lookup
    expect((await backend.pages.getSystemPage({ type: "404" }))?.id).toBe(
      notFound.id
    );
    expect(await backend.pages.getSystemPage({ type: "500" })).toBeNull();

    // Update
    const updated = await backend.pages.update({
      ...about,
      title: "About Our Company",
    });
    expect(updated.title).toBe("About Our Company");
    expect(updated.updatedAt).toBeTruthy();

    // Put
    const putRecord = {
      ...updated,
      title: "About (Put)",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const putResult = await backend.pages.put(putRecord);
    expect(putResult).toEqual(putRecord);
    expect((await backend.pages.get({ id: about.id }))?.title).toBe(
      "About (Put)"
    );

    // Delete
    await backend.pages.delete({ id: about.id });
    expect(await backend.pages.get({ id: about.id })).toBeNull();
    expect(await backend.pages.list()).toHaveLength(2);
  });

  test("performs full CRUD for layouts including getDefault", async () => {
    const backend = createIndexedDBBackend({ dbName: "test_layouts_db" });

    expect(await backend.layouts.get({ id: "missing" })).toBeNull();
    expect(await backend.layouts.getDefault()).toBeNull();

    const first = await backend.layouts.create({
      name: "Marketing Layout",
      documentId: "doc_l1",
      rootComponentId: "root_l1",
      slots: ["header", "footer"],
    });
    expect(first.id).toMatch(/^layout_/);
    expect(first.createdAt).toBeTruthy();
    expect(first.updatedAt).toBeTruthy();

    // Falls back to first layout when none marked isDefault
    expect((await backend.layouts.getDefault())?.id).toBe(first.id);

    const explicitDefault = await backend.layouts.create({
      name: "Default Layout",
      documentId: "doc_l2",
      rootComponentId: "root_l2",
      isDefault: true,
      slots: ["main"],
    });

    expect((await backend.layouts.getDefault())?.id).toBe(explicitDefault.id);
    expect(await backend.layouts.list()).toHaveLength(2);
    expect(await backend.layouts.get({ id: first.id })).toEqual(first);

    const updated = await backend.layouts.update({
      ...first,
      name: "Updated Marketing Layout",
    });
    expect(updated.name).toBe("Updated Marketing Layout");

    const putLayout = {
      ...explicitDefault,
      name: "Default (Put)",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    expect(await backend.layouts.put(putLayout)).toEqual(putLayout);

    await backend.layouts.delete({ id: explicitDefault.id });
    expect(await backend.layouts.get({ id: explicitDefault.id })).toBeNull();
    expect((await backend.layouts.getDefault())?.id).toBe(first.id);
  });

  test("gets and saves siteSettings with default id", async () => {
    const backend = createIndexedDBBackend({ dbName: "test_settings_db" });

    expect(await backend.siteSettings.get()).toBeNull();

    const saved = await backend.siteSettings.save({
      id: "",
      siteName: "Example Site",
      siteUrl: "https://example.com",
      defaultLayoutId: "layout_1",
      seo: {
        siteName: "Example Site",
        siteUrl: "https://example.com",
      },
      updatedAt: "",
    });

    expect(saved.id).toBe("default");
    expect(saved.updatedAt).toBeTruthy();
    expect(await backend.siteSettings.get()).toEqual(saved);

    const updated = await backend.siteSettings.save({
      ...saved,
      siteName: "Renamed Site",
    });
    expect(updated.id).toBe("default");
    expect(updated.siteName).toBe("Renamed Site");
    expect((await backend.siteSettings.get())?.siteName).toBe("Renamed Site");
  });

  test("performs full CRUD for redirects", async () => {
    const backend = createIndexedDBBackend({ dbName: "test_redirects_db" });

    expect(await backend.redirects.get({ id: "missing" })).toBeNull();
    expect(await backend.redirects.list()).toEqual([]);

    const created = await backend.redirects.create({
      fromPath: "/old-page",
      toPath: "/new-page",
      statusCode: 301,
      enabled: true,
    });

    expect(created.id).toMatch(/^redir_/);
    expect(created.createdAt).toBeTruthy();
    expect(await backend.redirects.get({ id: created.id })).toEqual(created);
    expect(await backend.redirects.list()).toHaveLength(1);

    const updated = await backend.redirects.update({
      ...created,
      statusCode: 302,
      enabled: false,
    });
    expect(updated.statusCode).toBe(302);
    expect(updated.enabled).toBe(false);

    const putRedirect = {
      ...updated,
      toPath: "/final-page",
    };
    expect(await backend.redirects.put(putRedirect)).toEqual(putRedirect);
    expect((await backend.redirects.get({ id: created.id }))?.toPath).toBe(
      "/final-page"
    );

    await backend.redirects.delete({ id: created.id });
    expect(await backend.redirects.get({ id: created.id })).toBeNull();
    expect(await backend.redirects.list()).toHaveLength(0);
  });
});
