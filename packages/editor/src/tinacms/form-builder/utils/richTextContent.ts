import {
  Locale,
  NoCodeComponentEntry,
  getFallbackForLocale,
} from "@lololabs/easyblocks-core";
import {
  buildRichTextBlockElementComponentConfig,
  buildRichTextLineElementComponentConfig,
  buildRichTextPartComponentConfig,
} from "@lololabs/easyblocks-core/_internals";
import { deepClone, dotNotationGet } from "@lololabs/easyblocks-utils";

interface RichTextPartShape {
  _id: string;
  _component: string;
  value: string;
  color: Record<string, any>;
  font: Record<string, any>;
  TextWrapper: [NoCodeComponentEntry] | [];
}

interface RichTextLineShape {
  _id: string;
  _component: string;
  elements: RichTextPartShape[];
}

interface RichTextBlockShape {
  _id: string;
  _component: string;
  type: "paragraph" | "bulleted-list" | "numbered-list";
  elements: RichTextLineShape[];
}

interface RichTextConfigShape {
  _id?: string;
  _component?: string;
  elements?: Record<string, RichTextBlockShape[]>;
  mainFont?: Record<string, any>;
  mainColor?: Record<string, any>;
}

const DEFAULT_COLOR: Record<string, any> = {
  value: "#000000",
  widgetId: "@easyblocks/color",
};

const DEFAULT_FONT: Record<string, any> = {
  value: {
    fontFamily: "sans-serif",
    fontSize: "16px",
  },
};

function getActiveElements(
  richTextConfig: RichTextConfigShape | undefined,
  locale: string,
  locales: Locale[]
): RichTextBlockShape[] {
  const elementsMap = richTextConfig?.elements;
  if (!elementsMap) {
    return [];
  }

  return (
    elementsMap[locale] ??
    getFallbackForLocale(elementsMap, locale, locales) ??
    []
  );
}

/**
 * Flattens a `@easyblocks/rich-text` config into plain text (lines joined by `\n`).
 */
export function extractRichTextPlainText(
  richTextConfig: RichTextConfigShape | undefined,
  locale: string,
  locales: Locale[]
): string {
  const blocks = getActiveElements(richTextConfig, locale, locales);
  if (blocks.length === 0) {
    return "";
  }

  const lines: string[] = [];
  blocks.forEach((block) => {
    (block.elements ?? []).forEach((line) => {
      const lineText = (line.elements ?? [])
        .map((part) => part.value ?? "")
        .join("");
      lines.push(lineText);
    });
  });

  return lines.join("\n");
}

/**
 * Returns true if any line has multiple styled parts or any part has a `TextWrapper` (e.g. link).
 */
export function hasRichTextInlineFormatting(
  richTextConfig: RichTextConfigShape | undefined,
  locale: string,
  locales: Locale[]
): boolean {
  const blocks = getActiveElements(richTextConfig, locale, locales);

  return blocks.some((block) =>
    (block.elements ?? []).some((line) => {
      const parts = line.elements ?? [];
      if (parts.length > 1) {
        return true;
      }
      return parts.some((part) => (part.TextWrapper?.length ?? 0) > 0);
    })
  );
}

/**
 * Updates `@easyblocks/rich-text` block elements for the active locale from a plain-text string,
 * preserving existing block/line/part IDs, block types, fonts, and colors wherever possible.
 */
export function buildUpdatedRichTextElements(
  richTextConfig: RichTextConfigShape | undefined,
  nextPlainText: string,
  locale: string,
  locales: Locale[]
): RichTextBlockShape[] {
  const existingBlocks = deepClone(
    getActiveElements(richTextConfig, locale, locales)
  );
  const nextLines = nextPlainText.split("\n");

  const firstPart = existingBlocks
    .flatMap((block) => block.elements ?? [])
    .flatMap((line) => line.elements ?? [])[0];

  const templateFont =
    firstPart?.font ?? richTextConfig?.mainFont ?? DEFAULT_FONT;
  const templateColor =
    firstPart?.color ?? richTextConfig?.mainColor ?? DEFAULT_COLOR;

  // Fast path: preserve exact single-block / single-line / single-part structure in place.
  if (
    nextLines.length === 1 &&
    existingBlocks.length === 1 &&
    existingBlocks[0].elements?.length === 1 &&
    existingBlocks[0].elements[0].elements?.length === 1
  ) {
    existingBlocks[0].elements[0].elements[0].value = nextLines[0];
    return existingBlocks;
  }

  // Flatten existing lines with their parent block type/id so we can reuse metadata across lines.
  const flatExistingLines: Array<{
    block: RichTextBlockShape;
    line: RichTextLineShape;
    isFirstLineInBlock: boolean;
  }> = [];

  existingBlocks.forEach((block) => {
    (block.elements ?? []).forEach((line, lineIndex) => {
      flatExistingLines.push({
        block,
        line,
        isFirstLineInBlock: lineIndex === 0,
      });
    });
  });

  // If the line count matches, update each existing line in place while keeping block structure intact.
  if (
    flatExistingLines.length === nextLines.length &&
    existingBlocks.length > 0
  ) {
    let cursor = 0;
    existingBlocks.forEach((block) => {
      block.elements = (block.elements ?? []).map((line) => {
        const lineText = nextLines[cursor++];
        const parts = line.elements ?? [];
        const basePart = parts[0];
        const nextPart = basePart
          ? { ...basePart, value: lineText }
          : buildRichTextPartComponentConfig({
              color: deepClone(templateColor),
              font: deepClone(templateFont),
              value: lineText,
              TextWrapper: [],
            });
        return {
          ...line,
          elements: [nextPart],
        };
      });
    });
    return existingBlocks;
  }

  // Otherwise map lines into blocks, keeping the first block's type/id when available.
  if (existingBlocks.length === 1) {
    const templateBlock = existingBlocks[0];
    const updatedLines = nextLines.map((lineText, idx) => {
      const existingLine = templateBlock.elements?.[idx];
      const basePart = existingLine?.elements?.[0];
      const part = basePart
        ? { ...basePart, value: lineText }
        : buildRichTextPartComponentConfig({
            color: deepClone(templateColor),
            font: deepClone(templateFont),
            value: lineText,
            TextWrapper: [],
          });

      if (existingLine) {
        return { ...existingLine, elements: [part] };
      }

      return buildRichTextLineElementComponentConfig({
        elements: [part],
      });
    });

    return [
      {
        ...templateBlock,
        elements: updatedLines,
      },
    ];
  }

  // Multi-block or empty initial config: build one paragraph block per line (reusing IDs when present).
  return nextLines.map((lineText, idx) => {
    const matched = flatExistingLines[idx];
    const basePart = matched?.line.elements?.[0];
    const part = basePart
      ? { ...basePart, value: lineText }
      : buildRichTextPartComponentConfig({
          color: deepClone(templateColor),
          font: deepClone(templateFont),
          value: lineText,
          TextWrapper: [],
        });

    const line = matched
      ? { ...matched.line, elements: [part] }
      : buildRichTextLineElementComponentConfig({ elements: [part] });

    if (matched) {
      return {
        ...matched.block,
        elements: [line],
      };
    }

    return buildRichTextBlockElementComponentConfig("paragraph", [line]);
  });
}

/**
 * Walks up dot-notation path segments to find the nearest `@easyblocks/rich-text` component path.
 */
export function findAncestorRichTextPath(
  path: string,
  formValues: any
): string | null {
  if (!path) {
    return null;
  }

  const segments = path.split(".");
  for (let i = segments.length; i >= 1; i--) {
    const candidatePath = segments.slice(0, i).join(".");
    const candidate = dotNotationGet(formValues, candidatePath);
    if (candidate?._component === "@easyblocks/rich-text") {
      return candidatePath;
    }
  }

  return null;
}
