import { Locale } from "@lololabs/easyblocks-core";
import {
  buildUpdatedRichTextElements,
  extractRichTextPlainText,
  findAncestorRichTextPath,
  hasRichTextInlineFormatting,
} from "./richTextContent";

const locales: Locale[] = [
  { code: "en", label: "English" },
  { code: "fr", label: "French", fallback: "en" },
];

function makeRichText(blocks: any[]) {
  return {
    _id: "rt-1",
    _component: "@easyblocks/rich-text",
    mainFont: { tokenId: "$body", value: { fontSize: "16px" } },
    mainColor: { tokenId: "$dark", value: "#000000" },
    elements: {
      en: blocks,
    },
  };
}

describe("richTextContent", () => {
  test("extracts plain text across multiple blocks and lines", () => {
    const config = makeRichText([
      {
        _id: "b1",
        _component: "@easyblocks/rich-text-block-element",
        type: "paragraph",
        elements: [
          {
            _id: "l1",
            _component: "@easyblocks/rich-text-line-element",
            elements: [
              {
                _id: "p1",
                _component: "@easyblocks/rich-text-part",
                value: "Hello ",
                font: { tokenId: "$h1" },
                color: { tokenId: "$dark" },
                TextWrapper: [],
              },
              {
                _id: "p2",
                _component: "@easyblocks/rich-text-part",
                value: "World",
                font: { tokenId: "$h1" },
                color: { tokenId: "$accent" },
                TextWrapper: [],
              },
            ],
          },
        ],
      },
      {
        _id: "b2",
        _component: "@easyblocks/rich-text-block-element",
        type: "bulleted-list",
        elements: [
          {
            _id: "l2",
            _component: "@easyblocks/rich-text-line-element",
            elements: [
              {
                _id: "p3",
                _component: "@easyblocks/rich-text-part",
                value: "Item 1",
                font: { tokenId: "$body" },
                color: { tokenId: "$dark" },
                TextWrapper: [],
              },
            ],
          },
        ],
      },
    ]);

    expect(extractRichTextPlainText(config, "en", locales)).toBe(
      "Hello World\nItem 1"
    );
    // Falls back to "en" for "fr"
    expect(extractRichTextPlainText(config, "fr", locales)).toBe(
      "Hello World\nItem 1"
    );
    expect(hasRichTextInlineFormatting(config, "en", locales)).toBe(true);
  });

  test("preserves IDs and styles when updating single-part text", () => {
    const config = makeRichText([
      {
        _id: "b1",
        _component: "@easyblocks/rich-text-block-element",
        type: "paragraph",
        elements: [
          {
            _id: "l1",
            _component: "@easyblocks/rich-text-line-element",
            elements: [
              {
                _id: "p1",
                _component: "@easyblocks/rich-text-part",
                value: "Old title",
                font: { tokenId: "$h2" },
                color: { tokenId: "$dark" },
                TextWrapper: [],
              },
            ],
          },
        ],
      },
    ]);

    expect(hasRichTextInlineFormatting(config, "en", locales)).toBe(false);

    const updated = buildUpdatedRichTextElements(
      config,
      "New title",
      "en",
      locales
    );

    expect(updated).toHaveLength(1);
    expect(updated[0]._id).toBe("b1");
    expect(updated[0].elements[0]._id).toBe("l1");
    expect(updated[0].elements[0].elements[0]._id).toBe("p1");
    expect(updated[0].elements[0].elements[0].value).toBe("New title");
    expect(updated[0].elements[0].elements[0].font).toEqual({ tokenId: "$h2" });
  });

  test("supports adding new lines and clearing to empty string without emptying blocks", () => {
    const config = makeRichText([
      {
        _id: "b1",
        _component: "@easyblocks/rich-text-block-element",
        type: "paragraph",
        elements: [
          {
            _id: "l1",
            _component: "@easyblocks/rich-text-line-element",
            elements: [
              {
                _id: "p1",
                _component: "@easyblocks/rich-text-part",
                value: "Line 1",
                font: { tokenId: "$body" },
                color: { tokenId: "$dark" },
                TextWrapper: [],
              },
            ],
          },
        ],
      },
    ]);

    const multiLine = buildUpdatedRichTextElements(
      config,
      "Line 1\nLine 2",
      "en",
      locales
    );
    expect(multiLine).toHaveLength(1);
    expect(multiLine[0].elements).toHaveLength(2);
    expect(multiLine[0].elements[0].elements[0].value).toBe("Line 1");
    expect(multiLine[0].elements[1].elements[0].value).toBe("Line 2");
    expect(multiLine[0].elements[1].elements[0].font).toEqual({
      tokenId: "$body",
    });

    const cleared = buildUpdatedRichTextElements(config, "", "en", locales);
    expect(cleared).toHaveLength(1);
    expect(cleared[0].elements[0].elements[0].value).toBe("");
  });

  test("detects TextWrapper as inline formatting", () => {
    const config = makeRichText([
      {
        _id: "b1",
        _component: "@easyblocks/rich-text-block-element",
        type: "paragraph",
        elements: [
          {
            _id: "l1",
            _component: "@easyblocks/rich-text-line-element",
            elements: [
              {
                _id: "p1",
                _component: "@easyblocks/rich-text-part",
                value: "Link text",
                font: { tokenId: "$body" },
                color: { tokenId: "$dark" },
                TextWrapper: [
                  { _id: "tw1", _component: "@easyblocks/text-wrapper" },
                ],
              },
            ],
          },
        ],
      },
    ]);

    expect(hasRichTextInlineFormatting(config, "en", locales)).toBe(true);
  });

  test("findAncestorRichTextPath finds direct and nested rich-text paths", () => {
    const formValues = {
      data: [
        {
          _component: "BannerSection",
          Stack: [
            {
              _component: "Stack",
              Items: [
                {
                  _id: "rt1",
                  _component: "@easyblocks/rich-text",
                  elements: {
                    en: [
                      {
                        _id: "b1",
                        _component: "@easyblocks/rich-text-block-element",
                        elements: [
                          {
                            _id: "l1",
                            _component: "@easyblocks/rich-text-line-element",
                            elements: [
                              {
                                _id: "p1",
                                _component: "@easyblocks/rich-text-part",
                                value: "Hi",
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    expect(findAncestorRichTextPath("data.0.Stack.0.Items.0", formValues)).toBe(
      "data.0.Stack.0.Items.0"
    );
    expect(
      findAncestorRichTextPath(
        "data.0.Stack.0.Items.0.elements.en.0.elements.0.elements.0",
        formValues
      )
    ).toBe("data.0.Stack.0.Items.0");
    expect(findAncestorRichTextPath("data.0", formValues)).toBeNull();
  });
});
