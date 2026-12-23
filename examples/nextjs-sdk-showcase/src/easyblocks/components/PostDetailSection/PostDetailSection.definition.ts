import type { NoCodeComponentDefinition } from "@lololabs/easyblocks-core";

export const postDetailSectionDefinition: NoCodeComponentDefinition = {
  id: "PostDetailSection",
  label: "Post Detail Section",
  type: "section",
  schema: [
    {
      prop: "post",
      label: "Post",
      type: "post",
      tab: "content",
      optional: true,
      description:
        "Bind to the dynamic route parameter ($.post) or pick a specific blog post.",
    },
    {
      prop: "backLabel",
      label: "Back Link Label",
      type: "string",
      tab: "content",
      defaultValue: "← Back to all articles",
    },
    {
      prop: "backHref",
      label: "Back Link URL",
      type: "string",
      tab: "content",
      defaultValue: "/site/posts",
    },
    {
      prop: "showRelated",
      label: "Show Related Articles",
      type: "boolean",
      tab: "design",
      defaultValue: true,
    },
  ],
};
