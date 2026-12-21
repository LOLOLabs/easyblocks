import { EasyblocksBackend } from "../EasyblocksBackend";
import { ArraySchemaProp, Config, NoCodeComponentEntry } from "../types";
import { CompilationCache } from "./CompilationCache";
import { compileInternal } from "./compileInternal";
import { createCompilationContext } from "./createCompilationContext";
import { createNormalizedArrayItem, getSchemaDefinition } from "./definitions";
import { duplicateConfig } from "./duplicateConfig";
import { normalize } from "./normalize";
import { findExternalsInternal } from "./public/findResources";

function createTestConfig(
  components: Config["components"],
  types?: Config["types"]
): Config {
  return {
    backend: new EasyblocksBackend({ accessToken: "" }),
    locales: [
      { code: "en-US", isDefault: true },
      { code: "de-DE", fallback: "en-US" },
    ],
    tokens: {
      colors: [
        { id: "dark", label: "Dark", value: "#252525", isDefault: true },
        { id: "accent", label: "Accent", value: "#e04826" },
      ],
      space: [{ id: "16", label: "16", value: "16px", isDefault: true }],
    },
    types: {
      product: {
        type: "external",
        widgets: [{ id: "product", label: "Product" }],
      },
      url: {
        type: "inline",
        widget: { id: "url", label: "URL" },
        defaultValue: "https://example.com",
      },
      ...types,
    },
    components,
  };
}

describe("array schema prop", () => {
  test("validates arrayFields and rejects component types inside arrayFields", () => {
    const invalidConfig = createTestConfig([
      {
        id: "BadComponent",
        schema: [
          {
            prop: "items",
            type: "array",
            arrayFields: [
              {
                prop: "child",
                type: "component",
                accepts: ["Other"],
              } as any,
            ],
          },
        ],
      },
    ]);

    expect(() =>
      createCompilationContext(
        invalidConfig,
        { locale: "en-US" },
        "BadComponent"
      )
    ).toThrow(/cannot contain component sub-field/i);
  });

  test("normalizes defaultValue, min seeding, defaultItemProps function, and string-to-LocalTextReference", () => {
    const itemsSchema: ArraySchemaProp = {
      prop: "items",
      type: "array",
      min: 2,
      defaultItemProps: (index) => ({
        title: `Item ${index + 1}`,
        body: `Localized body ${index + 1}`,
        count: index + 10,
      }),
      arrayFields: [
        { prop: "title", type: "string" },
        { prop: "body", type: "text" },
        { prop: "count", type: "number" },
        { prop: "highlighted", type: "boolean", defaultValue: true },
        { prop: "accent", type: "color", defaultValue: { tokenId: "accent" } },
      ],
    };

    const config = createTestConfig([
      {
        id: "FeatureList",
        schema: [itemsSchema],
      },
    ]);

    const ctx = createCompilationContext(
      config,
      { locale: "en-US" },
      "FeatureList"
    );
    const def = getSchemaDefinition(itemsSchema, ctx);

    const seeded = def.normalize(undefined) as Array<Record<string, any>>;
    expect(seeded).toHaveLength(2);
    expect(seeded[0].title).toBe("Item 1");
    expect(seeded[0].count).toBe(10);
    expect(seeded[0].highlighted).toBe(true);
    expect(seeded[0].accent).toMatchObject({
      $res: true,
      xl: { tokenId: "accent", value: "#e04826" },
    });
    expect(seeded[0].body.id).toMatch(/^local\./);
    expect(seeded[0].body.value).toEqual({ "en-US": "Localized body 1" });
    expect(seeded[1].title).toBe("Item 2");
    expect(seeded[1].count).toBe(11);

    const created = createNormalizedArrayItem(itemsSchema, 4, ctx);
    expect(created.title).toBe("Item 5");
    expect(created.count).toBe(14);
  });

  test("compiles array items with unwrapped local text, scalar tokens, inline types, and nested arrays", () => {
    const config = createTestConfig([
      {
        id: "NestedList",
        schema: [
          {
            prop: "items",
            type: "array",
            arrayFields: [
              { prop: "title", type: "string" },
              { prop: "note", type: "text" },
              { prop: "metric", type: "number" },
              { prop: "active", type: "boolean" },
              { prop: "color", type: "color" },
              { prop: "link", type: "url" },
              {
                prop: "tags",
                type: "array",
                arrayFields: [{ prop: "label", type: "string" }],
              },
            ],
          },
        ],
      },
    ]);

    const ctx = createCompilationContext(
      config,
      { locale: "en-US" },
      "NestedList"
    );
    const raw: NoCodeComponentEntry = {
      _id: "root-1",
      _component: "NestedList",
      items: [
        {
          title: "Fast Setup",
          note: "Works offline",
          metric: 99,
          active: true,
          color: { $res: true, xl: { tokenId: "accent", value: "#e04826" } },
          link: { value: "https://lololabs.dev", widgetId: "url" },
          tags: [{ label: "sdk" }, { label: "array" }],
        },
      ],
    };

    const normalized = normalize(raw, ctx);
    const cache = new CompilationCache();
    const { compiled } = compileInternal(normalized, ctx, cache);

    expect(compiled.props.items).toEqual([
      {
        title: "Fast Setup",
        note: "Works offline",
        metric: 99,
        active: true,
        color: "#e04826",
        link: "https://lololabs.dev",
        tags: [{ label: "sdk" }, { label: "array" }],
      },
    ]);
  });

  test("findExternalsInternal discovers external references inside arrays and nested arrays", () => {
    const config = createTestConfig([
      {
        id: "CuratedSection",
        schema: [
          {
            prop: "curatedItems",
            type: "array",
            arrayFields: [
              { prop: "product", type: "product", optional: true },
              { prop: "customBadge", type: "string" },
              {
                prop: "nested",
                type: "array",
                arrayFields: [
                  { prop: "altProduct", type: "product", optional: true },
                ],
              },
            ],
          },
        ],
      },
    ]);

    const ctx = createCompilationContext(
      config,
      { locale: "en-US" },
      "CuratedSection"
    );
    const raw: NoCodeComponentEntry = {
      _id: "sec-1",
      _component: "CuratedSection",
      curatedItems: [
        {
          product: { id: "prod-1", widgetId: "product" },
          customBadge: "Top",
          nested: [{ altProduct: { id: "prod-2", widgetId: "product" } }],
        },
        {
          product: { id: null, widgetId: "product" },
          customBadge: "Empty",
          nested: [],
        },
      ],
    };

    const normalized = normalize(raw, ctx);
    const externals = findExternalsInternal(normalized, ctx);

    expect(externals).toHaveLength(3);
    expect(externals.map((e) => e.id)).toEqual([
      "sec-1.curatedItems.0.product",
      "sec-1.curatedItems.0.nested.0.altProduct",
      "sec-1.curatedItems.1.product",
    ]);
    expect(externals[0].externalReference.id).toBe("prod-1");
    expect(externals[1].externalReference.id).toBe("prod-2");
    expect(externals[2].externalReference.id).toBeNull();
  });

  test("duplicateConfig refreshes local text ids inside array items", () => {
    const config = createTestConfig([
      {
        id: "TextArraySection",
        schema: [
          {
            prop: "items",
            type: "array",
            arrayFields: [{ prop: "body", type: "text" }],
          },
        ],
      },
    ]);

    const ctx = createCompilationContext(
      config,
      { locale: "en-US" },
      "TextArraySection"
    );
    const original = normalize(
      {
        _id: "orig-1",
        _component: "TextArraySection",
        items: [{ body: "Hello" }],
      },
      ctx
    );

    const duplicated = duplicateConfig(original, ctx);
    expect(duplicated._id).not.toBe(original._id);
    expect(duplicated.items[0].body.id).toMatch(/^local\./);
    expect(duplicated.items[0].body.id).not.toBe(original.items[0].body.id);
  });
});
