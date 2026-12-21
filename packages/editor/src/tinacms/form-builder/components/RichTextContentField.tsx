import { traverseComponents } from "@lololabs/easyblocks-core/_internals";
import { Colors, Fonts } from "@lololabs/easyblocks-design-system";
import { dotNotationGet } from "@lololabs/easyblocks-utils";
import React from "react";
import styled from "styled-components";
import { useEditorContext } from "../../../EditorContext";
import {
  buildUpdatedRichTextElements,
  extractRichTextPlainText,
  hasRichTextInlineFormatting,
} from "../utils/richTextContent";

export interface RichTextContentFieldProps {
  richTextPath: string;
  label: string;
  onSelectOnCanvas?: () => void;
}

export function RichTextContentField({
  richTextPath,
  label,
  onSelectOnCanvas,
}: RichTextContentFieldProps) {
  const editorContext = useEditorContext();
  const richTextConfig = dotNotationGet(
    editorContext.form.values,
    richTextPath
  );

  if (
    !richTextConfig ||
    richTextConfig._component !== "@easyblocks/rich-text"
  ) {
    return null;
  }

  const locale = editorContext.contextParams.locale;
  const locales = editorContext.locales;
  const value = extractRichTextPlainText(richTextConfig, locale, locales);
  const hasInlineFormatting = hasRichTextInlineFormatting(
    richTextConfig,
    locale,
    locales
  );

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextPlainText = event.target.value;
    const nextElements = buildUpdatedRichTextElements(
      richTextConfig,
      nextPlainText,
      locale,
      locales
    );

    const cacheKeysToRemove = new Set<string>();
    traverseComponents(richTextConfig, editorContext, ({ componentConfig }) => {
      if (
        componentConfig &&
        componentConfig._component.startsWith("@easyblocks/rich-text")
      ) {
        cacheKeysToRemove.add(componentConfig._id);
      }
    });
    cacheKeysToRemove.forEach((cacheKey) => {
      editorContext.compilationCache.remove(cacheKey);
    });

    editorContext.actions.runChange(() => {
      editorContext.form.change(
        `${richTextPath}.elements.${locale}`,
        nextElements
      );
    });
  };

  return (
    <Wrapper>
      <HeaderRow>
        <Label>{label}</Label>
        {onSelectOnCanvas && (
          <SelectLink type="button" onClick={onSelectOnCanvas}>
            Select
          </SelectLink>
        )}
      </HeaderRow>
      <StyledTextarea
        value={value}
        onChange={handleChange}
        rows={Math.min(6, Math.max(2, value.split("\n").length))}
        placeholder="Enter text..."
      />
      {hasInlineFormatting && (
        <Caption>
          Contains inline styles/links — use Select to edit inline on canvas.
        </Caption>
      )}
    </Wrapper>
  );
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 16px 8px 16px;
  box-sizing: border-box;
  width: 100%;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 20px;
`;

const Label = styled.label`
  ${Fonts.body};
  color: #000;
  white-space: normal;
  word-break: break-word;
`;

const SelectLink = styled.button`
  all: unset;
  ${Fonts.body};
  color: ${Colors.black40};
  cursor: pointer;
  flex-shrink: 0;

  &:hover {
    color: #000;
    text-decoration: underline;
  }
`;

const StyledTextarea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  min-height: 58px;
  padding: 6px;
  border: none;
  border-radius: 2px;
  box-shadow: 0 0 0 1px ${Colors.black10};
  ${Fonts.body};
  color: #000;
  background: #fff;
  resize: vertical;
  transition: box-shadow 0.1s;

  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px ${Colors.focus};
  }
`;

const Caption = styled.div`
  ${Fonts.body};
  font-size: 11px;
  color: ${Colors.black40};
  margin-top: 2px;
  white-space: normal;
`;
