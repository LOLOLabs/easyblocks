import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const siteHeaderDefinition: NoCodeComponentDefinition = {
  id: "SiteHeader",
  label: "Site Header",
  type: ["header", "section"],
  schema: [
    {
      prop: "brandName",
      label: "Brand Name",
      type: "string",
      tab: "content",
      defaultValue: "Easyblocks Editorial",
    },
    {
      prop: "brandHref",
      label: "Brand Link",
      type: "string",
      tab: "content",
      defaultValue: "/site",
    },
    {
      prop: "links",
      label: "Navigation Links",
      type: "array",
      tab: "content",
      min: 0,
      max: 8,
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
      prop: "ctaLabel",
      label: "CTA Label",
      type: "string",
      tab: "content",
      defaultValue: "Open Studio",
    },
    {
      prop: "ctaHref",
      label: "CTA Link",
      type: "string",
      tab: "content",
      defaultValue: "/",
    },
    {
      prop: "sticky",
      label: "Sticky Header",
      type: "boolean",
      tab: "design",
      defaultValue: true,
    },
  ],
};
