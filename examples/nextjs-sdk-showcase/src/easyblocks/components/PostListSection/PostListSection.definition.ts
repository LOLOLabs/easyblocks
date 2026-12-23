import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const postListSectionDefinition: NoCodeComponentDefinition = {
  id: "PostListSection",
  label: "Post List Section",
  type: "section",
  schema: [
    {
      prop: "heading",
      label: "Heading",
      type: "string",
      tab: "content",
      defaultValue: "Latest Articles",
    },
    {
      prop: "subheading",
      label: "Subheading",
      type: "string",
      tab: "content",
      defaultValue:
        "Practical engineering guides on Core Web Vitals, dynamic routing, structured data, and composable multi-page architecture.",
    },
    {
      prop: "headingLevel",
      label: "Heading Level",
      type: "select",
      tab: "content",
      defaultValue: "h1",
      params: {
        options: [
          { value: "h1", label: "H1 (Page title)" },
          { value: "h2", label: "H2 (Section heading)" },
        ],
      },
    },
    {
      prop: "categoryFilter",
      label: "Category Filter",
      type: "string",
      tab: "content",
      optional: true,
      description:
        "Optional category name (e.g. SEO, Performance, Architecture, Accessibility).",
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
      prop: "basePath",
      label: "Post Base Path",
      type: "string",
      tab: "content",
      defaultValue: "/site/posts",
    },
    {
      prop: "limit",
      label: "Max Posts",
      type: "number",
      tab: "content",
      defaultValue: 6,
    },
  ],
};
