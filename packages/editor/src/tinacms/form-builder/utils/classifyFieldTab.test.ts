import { InternalField } from "@lololabs/easyblocks-core/_internals";
import { classifyFieldTab } from "./classifyFieldTab";

const mockTypes: any = {
  product: { type: "external", widgets: [] },
  "@easyblocks/image": { type: "external", widgets: [] },
  containerWidth: { type: "token", token: "containerWidths", widgets: [] },
  icon: { type: "token", token: "icons", widgets: [] },
  url: {
    type: "inline",
    widget: { id: "url", label: "URL" },
    defaultValue: "",
  },
};

function makeField(overrides: Partial<InternalField>): InternalField {
  return {
    name: "test",
    component: "text",
    schemaProp: { prop: "test", type: "string" } as any,
    ...overrides,
  };
}

describe("classifyFieldTab", () => {
  test("respects explicit tab on field or schemaProp", () => {
    expect(
      classifyFieldTab(
        makeField({
          tab: "content",
          schemaProp: { prop: "backgroundColor", type: "color" } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: {
            prop: "heading",
            type: "string",
            tab: "design",
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");
  });

  test("classifies built-in and custom token types as design (except icon)", () => {
    expect(
      classifyFieldTab(
        makeField({ schemaProp: { prop: "bg", type: "color" } as any }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({ schemaProp: { prop: "pad", type: "space" } as any }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: { prop: "cw", type: "containerWidth" } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({ schemaProp: { prop: "icon", type: "icon" } as any }),
        mockTypes
      )
    ).toBe("content");
  });

  test("keeps pure content types (array, text, external, url, root params) in content", () => {
    expect(
      classifyFieldTab(
        makeField({
          group: "Cover",
          schemaProp: { prop: "items", type: "array", arrayFields: [] } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          group: "Styles",
          schemaProp: { prop: "product", type: "product" } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          group: "Parameters",
          schemaProp: { prop: "product", type: "param__product" } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          group: "Label and Icon",
          schemaProp: { prop: "label", type: "text" } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: { prop: "image", type: "@easyblocks/image" } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: { prop: "url", type: "url" } as any,
        }),
        mockTypes
      )
    ).toBe("content");
  });

  test("routes stray design props and design-grouped component slots into design", () => {
    expect(
      classifyFieldTab(
        makeField({
          group: "Section Header",
          schemaProp: {
            prop: "headerMode",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "Section background",
          schemaProp: {
            prop: "Background__",
            type: "component",
            accepts: ["SolidColor", "Image", "Video"],
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "Cover",
          schemaProp: {
            prop: "CoverCard",
            type: "component",
            accepts: ["CoverCard"],
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "Label and Icon",
          schemaProp: {
            prop: "variant",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "General",
          schemaProp: {
            prop: "itemSize",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "General",
          schemaProp: {
            prop: "verticalAlign",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "Accessibility and SEO",
          schemaProp: {
            prop: "accessibilityRole",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: {
            prop: "relatedProductsMode",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          group: "Text",
          schemaProp: {
            prop: "type",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");
  });

  test("keeps Action, TextWrapper, and non-design fields in content", () => {
    expect(
      classifyFieldTab(
        makeField({
          group: "Action",
          schemaProp: {
            prop: "Action",
            type: "component",
            accepts: ["action"],
          } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          group: "Text Wrapper",
          schemaProp: {
            prop: "TextWrapper",
            type: "component",
            accepts: ["@easyblocks/text-wrapper"],
          } as any,
        }),
        mockTypes
      )
    ).toBe("content");

    expect(
      classifyFieldTab(
        makeField({
          group: "Section margins",
          schemaProp: { prop: "hideTop", type: "boolean" } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: {
            prop: "layout",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: {
            prop: "columns",
            type: "select",
            params: { options: [] },
          } as any,
        }),
        mockTypes
      )
    ).toBe("design");

    expect(
      classifyFieldTab(
        makeField({
          schemaProp: { prop: "heading", type: "string" } as any,
        }),
        mockTypes
      )
    ).toBe("content");
  });
});
