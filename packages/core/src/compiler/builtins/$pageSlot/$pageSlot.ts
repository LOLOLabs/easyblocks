import type { NoCodeComponentDefinition } from "../../../types";

export type PageSlotTag = "main" | "section" | "article" | "div";

export interface PageSlotValues {
  tag?: PageSlotTag;
}

const pageSlotEditableComponent: NoCodeComponentDefinition<PageSlotValues> = {
  id: "@easyblocks/page-slot",
  label: "Page Content Slot",
  type: "section",
  schema: [
    {
      prop: "tag",
      label: "Semantic HTML Tag",
      type: "select",
      defaultValue: "main",
      params: {
        options: [
          { value: "main", label: "Main (<main>)" },
          { value: "section", label: "Section (<section>)" },
          { value: "article", label: "Article (<article>)" },
          { value: "div", label: "Container (<div>)" },
        ],
      },
    },
  ],
  styles: () => ({
    styled: {
      Root: {
        width: "100%",
        minHeight: "120px",
      },
    },
  }),
};

export { pageSlotEditableComponent };
