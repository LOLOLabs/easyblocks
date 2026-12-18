import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const SHOWCASE_COMPONENT_DEFINITIONS: NoCodeComponentDefinition[] = [
  {
    id: "PageRoot",
    label: "Page Root",
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
    ],
    schema: [
      {
        prop: "backgroundColor",
        label: "Canvas Background",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "sections",
        label: "Page Sections",
        type: "component-collection",
        accepts: ["section"],
        picker: "large",
        group: "Content",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          minHeight: "100%",
        },
      },
    }),
  },
  {
    id: "NavbarHeader",
    label: "Navbar Header",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
    ],
    schema: [
      { prop: "brand", label: "Brand Name", type: "text", group: "Content" },
      { prop: "link1", label: "Link 1", type: "text", group: "Content" },
      { prop: "link2", label: "Link 2", type: "text", group: "Content" },
      { prop: "link3", label: "Link 3", type: "text", group: "Content" },
      { prop: "link4", label: "Link 4", type: "text", group: "Content" },
      {
        prop: "ctaLabel",
        label: "Button Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
        },
      },
    }),
  },
  {
    id: "HeroBanner",
    label: "Editorial Hero",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "eyebrow", label: "Eyebrow", type: "text", group: "Content" },
      { prop: "headline", label: "Headline", type: "text", group: "Content" },
      {
        prop: "subheadline",
        label: "Subheadline",
        type: "text",
        group: "Content",
      },
      {
        prop: "ctaLabel",
        label: "Primary CTA",
        type: "text",
        group: "Content",
      },
      {
        prop: "secondaryLabel",
        label: "Secondary CTA",
        type: "text",
        group: "Content",
      },
      {
        prop: "align",
        label: "Alignment",
        type: "radio-group",
        responsive: true,
        defaultValue: "left",
        params: {
          options: [
            {
              value: "left",
              label: "Left",
              icon: "AlignLeft",
              hideLabel: true,
            },
            {
              value: "center",
              label: "Center",
              icon: "AlignCenter",
              hideLabel: true,
            },
            {
              value: "right",
              label: "Right",
              icon: "AlignRight",
              hideLabel: true,
            },
          ],
        },
        group: "Layout",
      },
      {
        prop: "contentPosition",
        label: "Content Position",
        type: "position",
        defaultValue: "center-left",
        group: "Layout",
      },
      {
        prop: "minHeight",
        label: "Min Height (px)",
        type: "number",
        defaultValue: 420,
        params: {
          min: 220,
          max: 800,
        },
        group: "Layout",
      },
      {
        prop: "showSecondaryCta",
        label: "Show Secondary CTA",
        type: "boolean",
        responsive: true,
        defaultValue: true,
        group: "Layout",
      },
      {
        prop: "headlineFont",
        label: "Headline Font",
        type: "font",
        defaultValue: { tokenId: "display" },
        group: "Appearance",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => {
      const [vPos, hPos] = String(
        values.contentPosition || "center-left"
      ).split("-");
      const justifyContent =
        vPos === "top"
          ? "flex-start"
          : vPos === "bottom"
          ? "flex-end"
          : "center";
      const alignItems =
        hPos === "center"
          ? "center"
          : hPos === "right"
          ? "flex-end"
          : "flex-start";
      const textAlign =
        values.align === "center" || values.align === "right"
          ? values.align
          : "left";
      const minHeightPx = Math.max(200, Number(values.minHeight) || 420);

      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Content: {
            display: "flex",
            flexDirection: "column",
            minHeight: `${minHeightPx}px`,
            justifyContent,
            alignItems,
            textAlign,
          },
          Headline: {
            ...(values.headlineFont ?? {}),
          },
          Actions: {
            justifyContent:
              values.align === "center"
                ? "center"
                : values.align === "right"
                ? "flex-end"
                : "flex-start",
          },
          SecondaryCta: {
            display: values.showSecondaryCta === false ? "none" : "inline-flex",
          },
        },
      };
    },
  },
  {
    id: "SplitFeature",
    label: "Split Media Feature",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      {
        prop: "layout",
        label: "Media Position",
        type: "radio-group",
        responsive: true,
        defaultValue: "media-right",
        params: {
          options: [
            { value: "media-left", label: "Left" },
            { value: "media-right", label: "Right" },
          ],
        },
        group: "Layout",
      },
      { prop: "eyebrow", label: "Eyebrow", type: "text", group: "Content" },
      { prop: "heading", label: "Heading", type: "text", group: "Content" },
      { prop: "body", label: "Description", type: "text", group: "Content" },
      { prop: "bullet1", label: "Highlight 1", type: "text", group: "Content" },
      { prop: "bullet2", label: "Highlight 2", type: "text", group: "Content" },
      { prop: "bullet3", label: "Highlight 3", type: "text", group: "Content" },
      { prop: "ctaLabel", label: "CTA Label", type: "text", group: "Content" },
      {
        prop: "caption",
        label: "Visual Caption",
        type: "text",
        group: "Content",
      },
      {
        prop: "imageUrl",
        label: "Custom Image URL",
        type: "string",
        group: "Appearance",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          paddingTop: values.padding,
          paddingBottom: values.padding,
        },
        Copy: {
          order: values.layout === "media-left" ? 2 : 0,
        },
      },
    }),
  },
  {
    id: "MetricsStrip",
    label: "Metrics KPI Strip",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      {
        prop: "sectionTitle",
        label: "Strip Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric1Value",
        label: "Metric 1 Value",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric1Label",
        label: "Metric 1 Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric2Value",
        label: "Metric 2 Value",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric2Label",
        label: "Metric 2 Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric3Value",
        label: "Metric 3 Value",
        type: "text",
        group: "Content",
      },
      {
        prop: "metric3Label",
        label: "Metric 3 Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "columns",
        label: "Columns",
        type: "radio-group",
        responsive: true,
        defaultValue: "3",
        params: {
          options: ["1", "2", "3"],
        },
        group: "Layout",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => {
      const colCount = Math.min(3, Math.max(1, Number(values.columns) || 3));
      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Grid: {
            display: "grid",
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            gap: "16px",
          },
        },
      };
    },
  },
  {
    id: "FeatureGrid",
    label: "Feature Grid (Nested DnD)",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      {
        prop: "heading",
        label: "Section Heading",
        type: "text",
        group: "Content",
      },
      {
        prop: "intro",
        label: "Section Intro",
        type: "text",
        group: "Content",
      },
      {
        prop: "cards",
        label: "Feature Cards",
        type: "component-collection",
        accepts: ["card"],
        picker: "large",
        group: "Content",
      },
      {
        prop: "columns",
        label: "Columns",
        type: "radio-group",
        responsive: true,
        defaultValue: "3",
        params: {
          options: ["1", "2", "3"],
        },
        group: "Layout",
      },
      {
        prop: "cardGap",
        label: "Grid Gap",
        type: "space",
        defaultValue: { tokenId: "16" },
        group: "Layout",
      },
      {
        prop: "headingFont",
        label: "Heading Font",
        type: "font",
        defaultValue: { tokenId: "heading" },
        group: "Appearance",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    editing: () => ({
      components: {
        cards: {
          direction: "horizontal",
        },
      },
    }),
    styles: ({ values }) => {
      const colCount = Math.min(3, Math.max(1, Number(values.columns) || 3));
      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Heading: {
            ...(values.headingFont ?? {}),
          },
          Grid: {
            display: "grid",
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            gap: values.cardGap,
          },
        },
      };
    },
  },
  {
    id: "FeatureCard",
    label: "Feature Card",
    type: "card",
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
    ],
    schema: [
      { prop: "badge", label: "Step / Tag", type: "text", group: "Content" },
      { prop: "title", label: "Title", type: "text", group: "Content" },
      { prop: "body", label: "Body", type: "text", group: "Content" },
      {
        prop: "icon",
        label: "Icon",
        type: "select",
        defaultValue: "zap",
        params: {
          options: [
            { value: "zap", label: "Zap (Speed)" },
            { value: "layers", label: "Layers (Composition)" },
            { value: "cpu", label: "CPU (Runtime)" },
            { value: "shield", label: "Shield (Safety)" },
            { value: "sparkles", label: "Sparkles (Theme)" },
            { value: "globe", label: "Globe (Locales)" },
          ],
        },
        group: "Appearance",
      },
      {
        prop: "highlight",
        label: "Accent Border",
        type: "boolean",
        responsive: true,
        defaultValue: false,
        group: "Appearance",
      },
      {
        prop: "borderRadius",
        label: "Corner Radius (px)",
        type: "number",
        defaultValue: 8,
        params: {
          min: 0,
          max: 32,
        },
        group: "Appearance",
      },
    ],
    styles: ({ values }) => {
      const parsedRadius = Number(values.borderRadius);
      const radiusPx =
        values.borderRadius === "" ||
        values.borderRadius === null ||
        values.borderRadius === undefined ||
        !Number.isFinite(parsedRadius)
          ? 8
          : Math.max(0, parsedRadius);
      return {
        styled: {
          Root: {
            height: "100%",
            borderRadius: `${radiusPx}px`,
            ...(values.highlight
              ? {
                  borderColor: "#e04826",
                  boxShadow: "0 8px 24px rgba(224, 72, 38, 0.1)",
                }
              : {}),
          },
        },
      };
    },
  },
  {
    id: "PricingSection",
    label: "Pricing Grid (Nested DnD)",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "eyebrow", label: "Eyebrow", type: "text", group: "Content" },
      { prop: "heading", label: "Heading", type: "text", group: "Content" },
      { prop: "intro", label: "Subtitle", type: "text", group: "Content" },
      {
        prop: "tiers",
        label: "Pricing Tiers",
        type: "component-collection",
        accepts: ["pricingCard"],
        picker: "large",
        group: "Content",
      },
      {
        prop: "columns",
        label: "Columns",
        type: "radio-group",
        responsive: true,
        defaultValue: "3",
        params: {
          options: ["1", "2", "3"],
        },
        group: "Layout",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    editing: () => ({
      components: {
        tiers: {
          direction: "horizontal",
        },
      },
    }),
    styles: ({ values }) => {
      const colCount = Math.min(3, Math.max(1, Number(values.columns) || 3));
      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Grid: {
            display: "grid",
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            gap: "16px",
          },
        },
      };
    },
  },
  {
    id: "PricingTierCard",
    label: "Pricing Tier Card",
    type: "pricingCard",
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
    ],
    schema: [
      { prop: "name", label: "Tier Name", type: "text", group: "Content" },
      { prop: "price", label: "Price", type: "text", group: "Content" },
      {
        prop: "period",
        label: "Billing Unit",
        type: "text",
        group: "Content",
      },
      { prop: "summary", label: "Summary", type: "text", group: "Content" },
      { prop: "feature1", label: "Feature 1", type: "text", group: "Content" },
      { prop: "feature2", label: "Feature 2", type: "text", group: "Content" },
      { prop: "feature3", label: "Feature 3", type: "text", group: "Content" },
      { prop: "ctaLabel", label: "CTA Label", type: "text", group: "Content" },
      {
        prop: "featured",
        label: "Featured Card",
        type: "boolean",
        defaultValue: false,
        group: "Appearance",
      },
    ],
    styles: () => ({
      styled: {
        Root: {
          height: "100%",
        },
      },
    }),
  },
  {
    id: "TestimonialSection",
    label: "Customer Quote",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      {
        prop: "badge",
        label: "Case Study Label",
        type: "text",
        group: "Content",
      },
      { prop: "quote", label: "Quote", type: "text", group: "Content" },
      {
        prop: "authorName",
        label: "Author Name",
        type: "text",
        group: "Content",
      },
      {
        prop: "authorRole",
        label: "Author Role",
        type: "text",
        group: "Content",
      },
      { prop: "company", label: "Company", type: "text", group: "Content" },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          paddingTop: values.padding,
          paddingBottom: values.padding,
        },
      },
    }),
  },
  {
    id: "FaqAccordion",
    label: "FAQ List (Nested DnD)",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "heading", label: "Heading", type: "text", group: "Content" },
      { prop: "intro", label: "Intro", type: "text", group: "Content" },
      {
        prop: "items",
        label: "FAQ Items",
        type: "component-collection",
        accepts: ["faqItem"],
        picker: "large",
        group: "Content",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          paddingTop: values.padding,
          paddingBottom: values.padding,
        },
      },
    }),
  },
  {
    id: "FaqItem",
    label: "FAQ Item",
    type: "faqItem",
    groups: [{ key: "Content", label: "Content", collapsable: true }],
    schema: [
      { prop: "question", label: "Question", type: "text", group: "Content" },
      { prop: "answer", label: "Answer", type: "text", group: "Content" },
    ],
    styles: () => ({
      styled: {
        Root: {},
      },
    }),
  },
  {
    id: "RichContentSection",
    label: "Rich Text Article (Inline)",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "eyebrow", label: "Eyebrow", type: "text", group: "Content" },
      {
        prop: "content",
        label: "Rich Text",
        type: "component",
        accepts: ["@easyblocks/rich-text"],
        required: true,
        group: "Content",
      },
      {
        prop: "maxWidth",
        label: "Max Width (px)",
        type: "number",
        defaultValue: 720,
        params: {
          min: 480,
          max: 1200,
        },
        group: "Layout",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => {
      const widthPx = Math.max(400, Number(values.maxWidth) || 720);
      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Inner: {
            maxWidth: `${widthPx}px`,
          },
        },
      };
    },
  },
  {
    id: "CalloutBanner",
    label: "Launch Callout",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "badge", label: "Tagline Badge", type: "text", group: "Content" },
      { prop: "heading", label: "Heading", type: "text", group: "Content" },
      {
        prop: "body",
        label: "Supporting Copy",
        type: "text",
        group: "Content",
      },
      {
        prop: "buttonLabel",
        label: "Button Label",
        type: "text",
        group: "Content",
      },
      {
        prop: "align",
        label: "Alignment",
        type: "radio-group",
        responsive: true,
        defaultValue: "left",
        params: {
          options: [
            {
              value: "left",
              label: "Left",
              icon: "AlignLeft",
              hideLabel: true,
            },
            {
              value: "center",
              label: "Center",
              icon: "AlignCenter",
              hideLabel: true,
            },
            {
              value: "right",
              label: "Right",
              icon: "AlignRight",
              hideLabel: true,
            },
          ],
        },
        group: "Layout",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => {
      const align =
        values.align === "center" || values.align === "right"
          ? values.align
          : "left";

      return {
        styled: {
          Root: {
            backgroundColor: values.backgroundColor,
            paddingTop: values.padding,
            paddingBottom: values.padding,
          },
          Box: {
            display: "flex",
            alignItems: "center",
            justifyContent: align === "center" ? "center" : "space-between",
            flexDirection:
              align === "center"
                ? "column"
                : align === "right"
                ? "row-reverse"
                : "row",
            textAlign: align,
          },
          Copy: {
            maxWidth: "62ch",
          },
        },
      };
    },
  },
  {
    id: "DividerSpacer",
    label: "Blueprint Divider",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Layout", label: "Layout", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "label", label: "Divider Label", type: "text", group: "Content" },
      {
        prop: "lineStyle",
        label: "Rule Style",
        type: "radio-group",
        responsive: true,
        defaultValue: "dashed",
        params: {
          options: [
            { value: "dashed", label: "Dashed" },
            { value: "solid", label: "Solid" },
            { value: "none", label: "None" },
          ],
        },
        group: "Layout",
      },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          paddingTop: values.padding,
          paddingBottom: values.padding,
        },
        Rule: {
          borderTopStyle: values.lineStyle === "solid" ? "solid" : "dashed",
          display: values.lineStyle === "none" ? "none" : "block",
        },
      },
    }),
  },
  {
    id: "FooterSection",
    label: "Site Footer",
    type: "section",
    allowSave: true,
    groups: [
      { key: "Content", label: "Content", collapsable: true },
      { key: "Appearance", label: "Appearance", collapsable: true },
      { key: "Spacing", label: "Spacing", collapsable: true, collapsed: true },
    ],
    schema: [
      { prop: "brand", label: "Brand Name", type: "text", group: "Content" },
      { prop: "tagline", label: "Tagline", type: "text", group: "Content" },
      { prop: "link1", label: "Link 1", type: "text", group: "Content" },
      { prop: "link2", label: "Link 2", type: "text", group: "Content" },
      { prop: "link3", label: "Link 3", type: "text", group: "Content" },
      { prop: "copyright", label: "Copyright", type: "text", group: "Content" },
      {
        prop: "backgroundColor",
        label: "Surface Color",
        type: "color",
        group: "Appearance",
      },
      {
        prop: "padding",
        label: "Vertical Padding",
        type: "space",
        group: "Spacing",
      },
    ],
    styles: ({ values }) => ({
      styled: {
        Root: {
          backgroundColor: values.backgroundColor,
          paddingTop: values.padding,
          paddingBottom: values.padding,
        },
      },
    }),
  },
];
