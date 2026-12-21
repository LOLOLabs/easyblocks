import { createFormMock } from "@lololabs/easyblocks-core/_internals";
import { collectNestedContent } from "./collectNestedContent";

function createMockContext(
  formValues: any,
  compiledComponentConfig: any,
  definitions: Record<string, any>
): any {
  return {
    form: createFormMock(formValues),
    compiledComponentConfig,
    types: {
      "@easyblocks/image": { type: "external", widgets: [] },
      product: { type: "external", widgets: [] },
    },
    definitions: {
      components: Object.values(definitions),
    },
    components: definitions,
    internalComponents: {},
    templates: [],
    externalData: {},
    contextParams: { locale: "en" },
    locales: [{ code: "en", label: "English" }],
    breakpointIndex: "xs",
    devices: [{ id: "xs", w: 375 }],
    rootComponent: definitions.Root,
  };
}

const mockDefinitions: Record<string, any> = {
  Root: {
    id: "Root",
    schema: [
      { prop: "data", type: "component-collection", accepts: ["section"] },
    ],
  },
  BannerSection: {
    id: "BannerSection",
    label: "Banner Section",
    schema: [
      {
        prop: "headerMode",
        type: "select",
        params: { options: ["none", "1-stack"] },
      },
      { prop: "HeaderStack", type: "component", accepts: ["Stack"] },
      {
        prop: "coverPosition",
        type: "select",
        params: { options: ["hide", "background"] },
      },
      { prop: "CoverCard", type: "component", accepts: ["CoverCard"] },
      { prop: "Stack", type: "component", accepts: ["Stack"] },
    ],
  },
  CoverCard: {
    id: "CoverCard",
    label: "Banner Cover",
    schema: [{ prop: "Background", type: "component", accepts: ["Image"] }],
  },
  Image: {
    id: "Image",
    label: "Image",
    schema: [{ prop: "image", label: "Source", type: "@easyblocks/image" }],
  },
  Stack: {
    id: "Stack",
    label: "Stack",
    schema: [
      { prop: "Items", type: "component-collection", accepts: ["item"] },
    ],
  },
  ButtonGroup: {
    id: "ButtonGroup",
    label: "Button Group",
    schema: [
      { prop: "Buttons", type: "component-collection", accepts: ["Button"] },
    ],
  },
  Button: {
    id: "Button",
    label: "Button",
    schema: [
      {
        prop: "variant",
        type: "select",
        group: "Label and Icon",
        params: { options: ["label", "icon"] },
      },
      { prop: "label", label: "Label", type: "text", group: "Label and Icon" },
      {
        prop: "Action",
        label: "Action",
        type: "component",
        group: "Action",
        accepts: ["Link"],
      },
    ],
  },
  TwoCards: {
    id: "TwoCards",
    label: "Two Cards",
    schema: [
      { prop: "Card1", type: "component", accepts: ["ProductCard"] },
      { prop: "Card2", type: "component", accepts: ["ProductCard"] },
      { prop: "LeftArrow", type: "component", accepts: ["Button"] },
    ],
  },
  ProductCard: {
    id: "ProductCard",
    label: "Product Card",
    schema: [{ prop: "product", label: "Product", type: "product" }],
  },
  "@easyblocks/rich-text": {
    id: "@easyblocks/rich-text",
    label: "Text",
    schema: [
      { prop: "elements", type: "component-collection-localised", accepts: [] },
    ],
  },
};

function field(name: string, prop: string, type: string, group?: string) {
  return {
    name,
    prop,
    label: prop,
    component: "text",
    group,
    schemaProp: { prop, type },
  };
}

describe("collectNestedContent", () => {
  test("returns directRichTextPath for @easyblocks/rich-text and its parts", () => {
    const formValues = {
      _component: "Root",
      data: [
        {
          _component: "BannerSection",
          Stack: [
            {
              _component: "Stack",
              Items: [
                {
                  _id: "rt1",
                  _component: "@easyblocks/rich-text",
                  elements: {
                    en: [
                      {
                        _id: "b1",
                        _component: "@easyblocks/rich-text-block-element",
                        elements: [
                          {
                            _id: "l1",
                            _component: "@easyblocks/rich-text-line-element",
                            elements: [
                              {
                                _id: "p1",
                                _component: "@easyblocks/rich-text-part",
                                value: "Hello",
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    const ctx = createMockContext(formValues, {}, mockDefinitions);

    expect(
      collectNestedContent("data.0.Stack.0.Items.0", formValues, ctx)
    ).toEqual({
      directRichTextPath: "data.0.Stack.0.Items.0",
      nestedSections: [],
    });

    expect(
      collectNestedContent(
        "data.0.Stack.0.Items.0.elements.en.0.elements.0.elements.0",
        formValues,
        ctx
      )
    ).toEqual({
      directRichTextPath: "data.0.Stack.0.Items.0",
      nestedSections: [],
    });
  });

  test("does not crawl all sections for Page Root", () => {
    const formValues = {
      _component: "Root",
      data: [{ _component: "BannerSection", Stack: [] }],
    };
    const ctx = createMockContext(formValues, {}, mockDefinitions);

    expect(collectNestedContent("", formValues, ctx)).toEqual({
      directRichTextPath: null,
      nestedSections: [],
    });
  });

  test("collects BannerSection nested image, rich-text heading/body, and button while skipping hidden HeaderStack", () => {
    const formValues = {
      _component: "Root",
      data: [
        {
          _component: "BannerSection",
          headerMode: "none",
          coverPosition: "background",
          HeaderStack: [
            {
              _component: "Stack",
              Items: [
                {
                  _id: "rt-hidden",
                  _component: "@easyblocks/rich-text",
                  accessibilityRole: "h3",
                  elements: { en: [] },
                },
              ],
            },
          ],
          CoverCard: [
            {
              _component: "CoverCard",
              Background: [{ _component: "Image", image: { id: "img-1" } }],
            },
          ],
          Stack: [
            {
              _component: "Stack",
              Items: [
                {
                  _id: "rt-heading",
                  _component: "@easyblocks/rich-text",
                  accessibilityRole: "h2",
                  elements: { en: [] },
                },
                {
                  _id: "rt-body",
                  _component: "@easyblocks/rich-text",
                  accessibilityRole: "div",
                  elements: { en: [] },
                },
                {
                  _component: "ButtonGroup",
                  Buttons: [
                    {
                      _component: "Button",
                      label: "Shop now",
                      Action: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const compiled = {
      components: {
        data: [
          {
            values: { headerMode: "none", coverPosition: "background" },
            components: {
              HeaderStack: [
                { __editing: { selectable: true, fields: [] }, components: {} },
              ],
              CoverCard: [
                {
                  __editing: { selectable: true, fields: [] },
                  components: {
                    Background: [
                      {
                        __editing: {
                          selectable: false,
                          fields: [
                            field(
                              "data.0.CoverCard.0.Background.0.image",
                              "image",
                              "@easyblocks/image"
                            ),
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
              Stack: [
                {
                  __editing: { selectable: false, fields: [] },
                  components: {
                    Items: [
                      { __editing: { selectable: true, fields: [] } },
                      { __editing: { selectable: true, fields: [] } },
                      {
                        __editing: { selectable: true, fields: [] },
                        components: {
                          Buttons: [
                            {
                              __editing: {
                                selectable: true,
                                fields: [
                                  field(
                                    "data.0.Stack.0.Items.2.Buttons.0.variant",
                                    "variant",
                                    "select",
                                    "Label and Icon"
                                  ),
                                  field(
                                    "data.0.Stack.0.Items.2.Buttons.0.label",
                                    "label",
                                    "text",
                                    "Label and Icon"
                                  ),
                                  field(
                                    "data.0.Stack.0.Items.2.Buttons.0.Action",
                                    "Action",
                                    "component",
                                    "Action"
                                  ),
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    };

    const ctx = createMockContext(formValues, compiled, mockDefinitions);
    const result = collectNestedContent("data.0", formValues, ctx);

    expect(result.directRichTextPath).toBeNull();
    expect(
      result.nestedSections.map((s) => ({
        kind: s.kind,
        title: s.title,
        focusPath: s.focusPath,
      }))
    ).toEqual([
      {
        kind: "fields",
        title: "Image",
        // Image is selectable: false, so focusPath falls back to CoverCard
        focusPath: "data.0.CoverCard.0",
      },
      {
        kind: "rich-text",
        title: "Heading",
        focusPath: "data.0.Stack.0.Items.0",
      },
      {
        kind: "rich-text",
        title: "Text",
        focusPath: "data.0.Stack.0.Items.1",
      },
      {
        kind: "fields",
        title: "Button",
        focusPath: "data.0.Stack.0.Items.2.Buttons.0",
      },
    ]);

    const buttonSection = result.nestedSections[3];
    expect(buttonSection.kind).toBe("fields");
    if (buttonSection.kind === "fields") {
      expect(buttonSection.fields.map((f) => f.schemaProp.prop)).toEqual([
        "label",
        "Action",
      ]);
    }
  });

  test("numbers Card 1 / Card 2 and skips chrome slots like LeftArrow", () => {
    const formValues = {
      _component: "Root",
      data: [
        {
          _component: "TwoCards",
          Card1: [{ _component: "ProductCard", product: { id: "p1" } }],
          Card2: [{ _component: "ProductCard", product: { id: "p2" } }],
          LeftArrow: [{ _component: "Button", label: "Prev" }],
        },
      ],
    };

    const compiled = {
      components: {
        data: [
          {
            values: {},
            components: {
              Card1: [
                {
                  __editing: {
                    selectable: true,
                    fields: [
                      field("data.0.Card1.0.product", "product", "product"),
                    ],
                  },
                },
              ],
              Card2: [
                {
                  __editing: {
                    selectable: true,
                    fields: [
                      field("data.0.Card2.0.product", "product", "product"),
                    ],
                  },
                },
              ],
              LeftArrow: [
                {
                  __editing: {
                    selectable: true,
                    fields: [
                      field("data.0.LeftArrow.0.label", "label", "text"),
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    };

    const ctx = createMockContext(formValues, compiled, mockDefinitions);
    const result = collectNestedContent("data.0", formValues, ctx);

    expect(result.nestedSections.map((s) => s.title)).toEqual([
      "Card 1 · Product Card",
      "Card 2 · Product Card",
    ]);
  });
});
