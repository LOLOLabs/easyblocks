import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const siteFooterDefinition: NoCodeComponentDefinition = {
  id: "SiteFooter",
  label: "Site Footer",
  type: ["footer", "section"],
  schema: [
    {
      prop: "brandName",
      label: "Brand Name",
      type: "string",
      tab: "content",
      defaultValue: "Easyblocks Editorial",
    },
    {
      prop: "tagline",
      label: "Tagline",
      type: "string",
      tab: "content",
      defaultValue:
        "Composable visual publishing with clean semantic HTML, dynamic routes, and automatic SEO metadata.",
    },
    {
      prop: "links",
      label: "Footer Links",
      type: "array",
      tab: "content",
      min: 0,
      max: 10,
      addItemLabel: "Add link",
      getItemSummary: (item, index) => item.label || `Link ${index + 1}`,
      defaultItemProps: (index) => ({
        label: `Link ${index + 1}`,
        href: "/site",
      }),
      arrayFields: [
        { prop: "label", label: "Label", type: "string" },
        { prop: "href", label: "URL", type: "string" },
      ],
    },
    {
      prop: "copyright",
      label: "Copyright",
      type: "string",
      tab: "content",
      defaultValue: "© 2026 Easyblocks SDK Showcase. All rights reserved.",
    },
  ],
};
