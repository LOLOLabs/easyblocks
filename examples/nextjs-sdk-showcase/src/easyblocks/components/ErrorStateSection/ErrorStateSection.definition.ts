import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const errorStateSectionDefinition: NoCodeComponentDefinition = {
  id: "ErrorStateSection",
  label: "Error State Section",
  type: "section",
  schema: [
    {
      prop: "statusCode",
      label: "Status Code",
      type: "string",
      tab: "content",
      defaultValue: "404",
    },
    {
      prop: "heading",
      label: "Heading",
      type: "string",
      tab: "content",
      defaultValue: "Page not found",
    },
    {
      prop: "message",
      label: "Message",
      type: "string",
      tab: "content",
      defaultValue:
        "The page you are looking for might have been moved, renamed, or is temporarily unavailable.",
    },
    {
      prop: "primaryCtaLabel",
      label: "Primary CTA Label",
      type: "string",
      tab: "content",
      defaultValue: "Back to Home",
    },
    {
      prop: "primaryCtaHref",
      label: "Primary CTA URL",
      type: "string",
      tab: "content",
      defaultValue: "/site",
    },
    {
      prop: "secondaryCtaLabel",
      label: "Secondary CTA Label",
      type: "string",
      tab: "content",
      optional: true,
    },
    {
      prop: "secondaryCtaHref",
      label: "Secondary CTA URL",
      type: "string",
      tab: "content",
      optional: true,
    },
  ],
};
