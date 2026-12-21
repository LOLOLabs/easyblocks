import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const externalDataSectionDefinition: NoCodeComponentDefinition = {
  id: "ExternalDataSection",
  label: "External Data Showcase",
  type: "section",
  schema: [
    {
      prop: "heading",
      label: "Heading",
      type: "string",
      defaultValue: "External Data Sources",
    },
    {
      prop: "subheading",
      label: "Subheading",
      type: "string",
      defaultValue:
        "Select live records from the product catalog. Only { id, widgetId } references are saved in the page JSON — full product data is fetched dynamically.",
    },
    {
      prop: "pickerNote",
      label: "Mode Badge",
      type: "string",
      defaultValue: "ExternalDataPicker (Table)",
    },
    {
      prop: "backgroundColor",
      label: "Background",
      type: "color",
      defaultValue: { tokenId: "beige_01" },
    },
    {
      prop: "featuredProduct",
      label: "Featured Product",
      type: "product",
      optional: true,
      description:
        "Switch between 'Catalog Table (Search & Filter)' and 'Product' (SimplePicker) in the dropdown above.",
    },
    {
      prop: "curatedItems",
      label: "Curated Products (Array)",
      type: "array",
      description:
        "Combines inline `array` fields with live `external` product references inside each item.",
      min: 0,
      max: 8,
      addItemLabel: "Add product",
      getItemSummary: (item, index) =>
        item.customBadge || `Product #${index + 1}`,
      defaultItemProps: (index) => ({
        product: { id: null, widgetId: "product-table" },
        customBadge: `Pick #${index + 1}`,
        showPrice: true,
      }),
      arrayFields: [
        {
          prop: "product",
          label: "Product",
          type: "product",
          optional: true,
        },
        {
          prop: "customBadge",
          label: "Badge",
          type: "string",
        },
        {
          prop: "showPrice",
          label: "Show Price",
          type: "boolean",
          defaultValue: true,
        },
      ],
    },
  ],
};
