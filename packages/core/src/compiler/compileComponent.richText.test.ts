import { NoCodeComponentEntry } from "../types";
import { CompilationCache } from "./CompilationCache";
import { buildRichTextNoCodeEntry } from "./builtins/$richText/builders";
import { compileInternal } from "./compileInternal";
import { createCompilationContext } from "./createCompilationContext";
import { normalize } from "./normalize";
import { EditorContextType } from "./types";

test("compiles un-normalized @easyblocks/rich-text inside inserted section without throwing on missing align field", () => {
  const compilationContext = createCompilationContext(
    {
      locales: [{ code: "en-US", isDefault: true }],
      tokens: {
        colors: [{ id: "obsidian", value: "#111318" }],
        fonts: [
          {
            id: "body",
            value: { fontFamily: "sans-serif", fontSize: "16px" },
          },
        ],
      },
      components: [
        {
          id: "Page",
          schema: [
            {
              prop: "sections",
              type: "component-collection",
              accepts: ["section"],
            },
          ],
        },
        {
          id: "RichContentSection",
          type: "section",
          schema: [
            {
              prop: "content",
              type: "component",
              accepts: ["@easyblocks/rich-text"],
              required: true,
            },
          ],
        },
      ],
      backend: {} as any,
    },
    { locale: "en-US" },
    "Page"
  );

  // Mirrors buildRichTextNoCodeEntry output in palette/template seeds (omits align)
  const unnormalizedRoot: NoCodeComponentEntry = {
    _id: "page_1",
    _component: "Page",
    sections: [
      {
        _id: "section_0",
        _component: "RichContentSection",
        content: [
          buildRichTextNoCodeEntry({
            text: "Hello world",
            locale: "en-US",
            color: "obsidian",
            font: "body",
          }),
        ],
      },
    ],
  };

  expect(
    (unnormalizedRoot.sections[0].content[0] as Record<string, unknown>).align
  ).toBeUndefined();

  const editorContext: EditorContextType = {
    ...compilationContext,
    isEditing: true,
    breakpointIndex: compilationContext.mainBreakpointIndex,
    disableShortcuts: false,
    focussedField: [],
    setFocussedField: () => {},
    form: {
      values: unnormalizedRoot,
      change: () => {},
    },
    actions: {
      notify: () => {},
      openComponentPicker: async () => undefined,
      insertItem: () => {},
      runChange: () => {},
      duplicateItems: () => {},
      moveItems: () => {},
      removeItems: () => {},
      replaceItems: () => {},
      pasteItems: () => {},
      logSelectedItems: () => {},
    },
  };

  const result = compileInternal(
    unnormalizedRoot,
    editorContext,
    new CompilationCache()
  );

  const findCompiledByComponent = (node: any, componentId: string): any => {
    if (!node || typeof node !== "object") return undefined;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findCompiledByComponent(item, componentId);
        if (found) return found;
      }
      return undefined;
    }
    if (node._component === componentId && node.__editing) {
      return node;
    }
    return findCompiledByComponent(Object.values(node), componentId);
  };

  const compiledPart = findCompiledByComponent(
    result.compiled,
    "@easyblocks/rich-text-part"
  );

  expect(compiledPart?._component).toBe("@easyblocks/rich-text-part");
  expect(compiledPart?.__editing?.fields).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        portal: "field",
        source: "sections.0.content.0",
        fieldName: "align",
      }),
    ])
  );
});

test("normalizes and compiles blank default RichContentSection from section picker without throwing", () => {
  const compilationContext = createCompilationContext(
    {
      locales: [{ code: "en-US", isDefault: true }],
      tokens: {
        colors: [{ id: "obsidian", value: "#111318" }],
        fonts: [
          {
            id: "body",
            value: { fontFamily: "sans-serif", fontSize: "16px" },
          },
        ],
      },
      components: [
        {
          id: "Page",
          schema: [
            {
              prop: "sections",
              type: "component-collection",
              accepts: ["section"],
            },
          ],
        },
        {
          id: "RichContentSection",
          type: "section",
          schema: [
            {
              prop: "content",
              type: "component",
              accepts: ["@easyblocks/rich-text"],
              required: true,
            },
          ],
        },
      ],
      backend: {} as any,
    },
    { locale: "en-US" },
    "Page"
  );

  const blankRoot: NoCodeComponentEntry = {
    _id: "page_blank",
    _component: "Page",
    sections: [
      normalize(
        {
          _id: "section_blank",
          _component: "RichContentSection",
        },
        compilationContext
      ),
    ],
  };

  const editorContext: EditorContextType = {
    ...compilationContext,
    isEditing: true,
    breakpointIndex: compilationContext.mainBreakpointIndex,
    disableShortcuts: false,
    focussedField: [],
    setFocussedField: () => {},
    form: {
      values: blankRoot,
      change: () => {},
    },
    actions: {
      notify: () => {},
      openComponentPicker: async () => undefined,
      insertItem: () => {},
      runChange: () => {},
      duplicateItems: () => {},
      moveItems: () => {},
      removeItems: () => {},
      replaceItems: () => {},
      pasteItems: () => {},
      logSelectedItems: () => {},
    },
  };

  const result = compileInternal(
    blankRoot,
    editorContext,
    new CompilationCache()
  );

  const richTextConfig = (blankRoot.sections[0] as any)?.content?.[0];
  expect(richTextConfig?._component).toBe("@easyblocks/rich-text");
  expect(richTextConfig?.elements).toBeDefined();
  expect(result.compiled._component).toBe("Page");
});
