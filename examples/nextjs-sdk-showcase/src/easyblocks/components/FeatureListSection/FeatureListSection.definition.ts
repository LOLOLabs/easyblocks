import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const featureListSectionDefinition: NoCodeComponentDefinition = {
  id: "FeatureListSection",
  label: "Feature List (Inline Array)",
  type: "section",
  schema: [
    {
      prop: "heading",
      label: "Heading",
      type: "string",
      tab: "content",
      defaultValue: "Inline Array Items",
    },
    {
      prop: "subheading",
      label: "Subheading",
      type: "string",
      tab: "content",
      defaultValue:
        "Every card below is stored directly in this page's JSON entry using the built-in `array` field — no external CMS or API required.",
    },
    {
      prop: "layout",
      label: "Layout",
      type: "select",
      tab: "design",
      defaultValue: "grid",
      params: {
        options: [
          { value: "grid", label: "Card Grid" },
          { value: "list", label: "Stacked List" },
        ],
      },
    },
    {
      prop: "columns",
      label: "Grid Columns",
      type: "select",
      tab: "design",
      defaultValue: "3",
      params: {
        options: [
          { value: "2", label: "2 Columns" },
          { value: "3", label: "3 Columns" },
        ],
      },
    },
    {
      prop: "backgroundColor",
      label: "Background",
      type: "color",
      tab: "design",
      defaultValue: { tokenId: "grey_01" },
    },
    {
      prop: "padding",
      label: "Vertical Padding",
      type: "space",
      tab: "design",
      defaultValue: { tokenId: "48" },
    },
    {
      prop: "items",
      label: "Items",
      type: "array",
      tab: "content",
      description:
        "Add, reorder, duplicate, or remove typed items saved directly inside this component's JSON.",
      min: 1,
      max: 12,
      addItemLabel: "Add item",
      getItemSummary: (item, index) => item.title || `Item ${index + 1}`,
      defaultItemProps: (index) => ({
        title: `New item ${index + 1}`,
        description:
          "Edit this text, number, toggle, color, or link directly in the right sidebar.",
        badge: "Custom",
        metric: (index + 1) * 10,
        category: "Feature",
        highlighted: false,
        accentColor: { tokenId: "grey_05" },
        linkUrl: "https://github.com/LOLOLabs",
      }),
      arrayFields: [
        { prop: "title", label: "Title", type: "string" },
        { prop: "description", label: "Description", type: "string" },
        { prop: "badge", label: "Badge", type: "string" },
        { prop: "metric", label: "Metric", type: "number" },
        {
          prop: "category",
          label: "Category",
          type: "select",
          defaultValue: "Feature",
          params: {
            options: ["Feature", "Pricing", "FAQ", "Metric"],
          },
        },
        {
          prop: "highlighted",
          label: "Highlighted",
          type: "boolean",
          defaultValue: false,
        },
        {
          prop: "accentColor",
          label: "Accent Color",
          type: "color",
          defaultValue: { tokenId: "grey_05" },
        },
        {
          prop: "linkUrl",
          label: "Link URL",
          type: "url",
        },
      ],
    },
  ],
};
