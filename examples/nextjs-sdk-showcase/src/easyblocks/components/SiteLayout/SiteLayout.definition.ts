import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const siteLayoutDefinition: NoCodeComponentDefinition = {
  id: "SiteLayout",
  label: "Site Layout",
  schema: [
    {
      prop: "sections",
      label: "Layout Sections",
      type: "component-collection",
      picker: "large",
      accepts: ["header", "footer", "section"],
    },
  ],
};
