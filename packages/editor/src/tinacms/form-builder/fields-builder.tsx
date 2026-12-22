import { InternalField } from "@lololabs/easyblocks-core/_internals";
import {
  Colors,
  Fonts,
  Icons,
  Typography,
} from "@lololabs/easyblocks-design-system";
import { toArray } from "@lololabs/easyblocks-utils";
import React, { useContext, useMemo, useState, memo } from "react";
import styled, { css } from "styled-components";
import { useEditorContext } from "../../EditorContext";
import { Form } from "../../form";
import {
  ArrayFieldPlugin,
  BlockFieldPlugin,
  ExternalFieldPlugin,
  FieldMetaWrapper,
  IdentityFieldPlugin,
  NumberFieldPlugin,
  RadioGroupFieldPlugin,
  ResponsiveFieldPlugin,
  SVGPickerFieldPlugin,
  SelectFieldPlugin,
  SliderFieldPlugin,
  TextFieldPlugin,
  ToggleFieldPlugin,
  TokenFieldPlugin,
} from "../fields";
import { PanelContext } from "../fields/plugins/BlockFieldPlugin";
import { LocalFieldPlugin } from "../fields/plugins/LocalFIeld";
import { PositionFieldPlugin } from "../fields/plugins/PositionFieldPlugin";
import { RichTextContentField } from "./components/RichTextContentField";
import { FieldPlugin } from "./field-plugin";
import { classifyFieldTab } from "./utils/classifyFieldTab";
import { collectNestedContent } from "./utils/collectNestedContent";
import { createFieldController } from "./utils/createFieldController";
import { FieldTab, GroupDefinition } from "@lololabs/easyblocks-core";

export interface FieldBuilderProps {
  form: Form;
  field: InternalField;
  noWrap?: boolean;
  isLabelHidden?: boolean;
}

function shouldFieldBeDisplayed(field: InternalField): boolean {
  if (field.component === null) return false;

  if (Array.isArray(field.name)) {
    return true;
  }

  if (field.hidden) {
    return false;
  }

  return true;
}

const FIELD_COMPONENTS: Map<string, FieldPlugin> = [
  TextFieldPlugin,
  NumberFieldPlugin,
  ToggleFieldPlugin,
  SelectFieldPlugin,
  RadioGroupFieldPlugin,
  PositionFieldPlugin,
  BlockFieldPlugin,
  SliderFieldPlugin,
  SVGPickerFieldPlugin,
  ResponsiveFieldPlugin,
  ExternalFieldPlugin,
  TokenFieldPlugin,
  IdentityFieldPlugin,
  LocalFieldPlugin,
  ArrayFieldPlugin,
].reduce((map, plugin) => {
  return map.set(plugin.name, plugin);
}, new Map<string, FieldPlugin>());

export function FieldBuilder({
  form,
  field,
  noWrap,
  isLabelHidden,
}: FieldBuilderProps) {
  const editorContext = useEditorContext();

  if (!shouldFieldBeDisplayed(field)) {
    return null;
  }

  const fieldComponent = FIELD_COMPONENTS.get(field.component as string);

  const { onChange, getValue } = createFieldController({
    field,
    editorContext,
    format: field.format ?? fieldComponent?.format,
    parse: field.parse ?? fieldComponent?.parse,
  });

  if (fieldComponent) {
    return (
      <fieldComponent.Component
        // Let's talk about this code
        // This branch of code is created to display single input and label that handles multiple inputs under the hood
        // To make this work, we had to skip usage of `Field` from `Final Form` because it requires a single field object with single name
        // Moreover, since we don't use `Field` anymore we have to pretend that it still exists to make fields works as it was there.
        // In the future, this code should become a part of new component (ex. FieldWrapper)
        // and new controller should be introduced (ex. fieldWrapperController) to have single source of truth about behaviour of responsive field.
        input={{
          value: getValue(),
          onChange,
        }}
        // MetaFieldWrapper accesses `error` property of this object, it's needed to prevent runtime error
        meta={{}}
        tinaForm={form}
        form={form.finalForm}
        field={field}
        noWrap={noWrap}
        isLabelHidden={isLabelHidden}
      />
    );
  }

  if (typeof field.component !== "string" && field.component !== null) {
    console.log("not a string");

    return (
      <field.component
        input={{
          value: getValue(),
          onChange,
        }}
        meta={{}}
        tinaForm={form}
        form={form.finalForm}
        field={field}
        noWrap={noWrap}
        isLabelHidden={isLabelHidden}
      />
    );
  }

  return (
    <FieldMetaWrapper
      input={{
        value: getValue(),
        onChange,
      }}
      field={field}
      layout="column"
    >
      <Typography>Unrecognized field type</Typography>
    </FieldMetaWrapper>
  );
}

export interface FieldsBuilderProps {
  form: Form;
  fields: InternalField[];
  componentPath?: string;
  formValues?: any;
}

export const FieldsBuilder = memo(
  ({ form, fields, componentPath, formValues }: FieldsBuilderProps) => {
    const editorContext = useEditorContext();
    const panelContext = useContext(PanelContext);
    const [activeTab, setActiveTab] = useState<FieldTab>("content");
    const effectiveFormValues = formValues ?? form.values;

    const { contentFields, designFields, identityField } = useMemo(() => {
      const contentFields: InternalField[] = [];
      const designFields: InternalField[] = [];
      let identityField: InternalField | undefined;

      fields.forEach((field) => {
        if (!shouldFieldBeDisplayed(field)) {
          return;
        }

        if (field.component === "identity") {
          identityField = field;
          return;
        }

        if (classifyFieldTab(field, editorContext.types) === "design") {
          designFields.push(field);
        } else {
          contentFields.push(field);
        }
      });

      return { contentFields, designFields, identityField };
    }, [fields, editorContext.types]);

    const { directRichTextPath, nestedSections } = useMemo(
      () =>
        collectNestedContent(componentPath, effectiveFormValues, editorContext),
      [componentPath, effectiveFormValues, editorContext]
    );

    const hasContent =
      contentFields.length > 0 ||
      directRichTextPath !== null ||
      nestedSections.length > 0;
    const hasDesign = designFields.length > 0;

    const effectiveTab: FieldTab =
      activeTab === "content" && !hasContent && hasDesign
        ? "design"
        : activeTab === "design" && !hasDesign && hasContent
        ? "content"
        : activeTab;

    const activeFields =
      effectiveTab === "design" ? designFields : contentFields;

    const { grouped, ungrouped, groupsDefinitions } = useMemo(() => {
      const grouped = new Map<string, InternalField[]>();
      const ungrouped: InternalField[] = [];
      const groupsDefinitions = new Map<string, GroupDefinition>();

      activeFields.forEach((field) => {
        if (field.group) {
          let list = grouped.get(field.group);

          if (list === undefined) {
            list = [];
            grouped.set(field.group, list);
          }

          list.push(field);

          const groupDefinition = (
            field.schemaProp as any
          ).definition?.groups?.find((group: any) => group.key === field.group);

          if (groupDefinition && !groupsDefinitions.has(field.group)) {
            groupsDefinitions.set(field.group, groupDefinition);
          }
        } else {
          ungrouped.push(field);
        }
      });

      return { grouped, ungrouped, groupsDefinitions };
    }, [activeFields]);

    const horizontalLine = (
      <div
        css={css`
          height: 1px;
          margin-top: -1px;
          background-color: ${Colors.black10};
        `}
      />
    );

    // If nested panel is opened within the sidebar, we need to force rerender fields, but keep the panel open for better UX
    // to do that we also add breakpointIndex to the key of the each nested field
    const breakpointIndex = panelContext
      ? editorContext.breakpointIndex
      : undefined;

    const showTabs = hasContent || hasDesign;

    return (
      <FieldsGroup>
        {identityField !== undefined && (
          <React.Fragment>
            <FieldBuilder field={identityField} form={form} />

            {horizontalLine}
          </React.Fragment>
        )}

        {showTabs && (
          <SidebarTabBar role="tablist" aria-label="Properties sections">
            <SidebarTabButton
              type="button"
              role="tab"
              aria-selected={effectiveTab === "content"}
              $active={effectiveTab === "content"}
              disabled={!hasContent}
              onClick={() => setActiveTab("content")}
            >
              Content
            </SidebarTabButton>
            <SidebarTabButton
              type="button"
              role="tab"
              aria-selected={effectiveTab === "design"}
              $active={effectiveTab === "design"}
              disabled={!hasDesign}
              onClick={() => setActiveTab("design")}
            >
              Design
            </SidebarTabButton>
          </SidebarTabBar>
        )}

        {effectiveTab === "content" && directRichTextPath && (
          <React.Fragment>
            <div
              css={css`
                padding-top: 8px;
              `}
            >
              <RichTextContentField
                richTextPath={directRichTextPath}
                label="Text"
              />
            </div>
            {horizontalLine}
          </React.Fragment>
        )}

        {Array.from(grouped.entries()).map(([groupName, groupFields]) => {
          const groupProps = groupsDefinitions.get(groupName);
          const DetailTag = groupProps?.collapsable ? "details" : "div";

          return (
            <div key={`${effectiveTab}_${groupName}`}>
              <DetailTag open={!groupProps?.collapsed}>
                <summary>
                  <FieldsGroupLabel>
                    {groupProps?.label || groupName}

                    {groupProps?.collapsable && <Icons.ChevronDown size={16} />}
                  </FieldsGroupLabel>
                </summary>

                {groupFields.map((field, index, groupList) => (
                  <div
                    key={generateFieldKey(
                      field,
                      breakpointIndex ?? String(index)
                    )}
                    css={css`
                      margin-bottom: ${index === groupList.length - 1
                        ? "8px"
                        : 0};
                    `}
                  >
                    <FieldBuilder
                      field={field}
                      form={form}
                      isLabelHidden={field.schemaProp.isLabelHidden}
                    />
                  </div>
                ))}
              </DetailTag>

              {horizontalLine}
            </div>
          );
        })}

        {ungrouped.map((field, index, list) => (
          <div
            key={generateFieldKey(field, breakpointIndex)}
            css={css`
              margin-bottom: ${index === list.length - 1 ? "8px" : 0};
            `}
          >
            <FieldBuilder
              field={field}
              form={form}
              isLabelHidden={field.schemaProp.isLabelHidden}
            />
          </div>
        ))}

        {ungrouped.length > 0 && horizontalLine}

        {effectiveTab === "content" &&
          nestedSections.map((section) => {
            if (section.kind === "rich-text") {
              return (
                <div key={section.key}>
                  <div
                    css={css`
                      padding-top: 8px;
                    `}
                  >
                    <RichTextContentField
                      richTextPath={section.richTextPath}
                      label={section.title}
                      onSelectOnCanvas={
                        section.focusPath
                          ? () =>
                              editorContext.setFocussedField([
                                section.focusPath!,
                              ])
                          : undefined
                      }
                    />
                  </div>
                  {horizontalLine}
                </div>
              );
            }

            return (
              <div key={section.key}>
                <FieldsGroupLabel>
                  <span>{section.title}</span>
                  {section.focusPath && (
                    <SelectChildButton
                      type="button"
                      onClick={() =>
                        editorContext.setFocussedField([section.focusPath!])
                      }
                    >
                      Select
                    </SelectChildButton>
                  )}
                </FieldsGroupLabel>

                {section.fields.map((field, index, list) => (
                  <div
                    key={generateFieldKey(
                      field,
                      breakpointIndex ?? String(index)
                    )}
                    css={css`
                      margin-bottom: ${index === list.length - 1 ? "8px" : 0};
                    `}
                  >
                    <FieldBuilder
                      field={field}
                      form={form}
                      isLabelHidden={field.schemaProp.isLabelHidden}
                    />
                  </div>
                ))}

                {horizontalLine}
              </div>
            );
          })}
      </FieldsGroup>
    );
  }
);

function generateFieldKey(
  field: InternalField,
  breakpointIndex: string | undefined
) {
  const key = `${toArray(field.name).join("_")}_${field.schemaProp.type}${
    breakpointIndex ? `_${breakpointIndex}` : ""
  }`;
  return key;
}

const SidebarTabBar = styled.div`
  position: sticky;
  top: 0;
  z-index: 5;
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: 100%;
  background: #fff;
  border-bottom: 1px solid ${Colors.black10};
`;

const SidebarTabButton = styled.button<{ $active: boolean }>`
  all: unset;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 12px;
  box-sizing: border-box;
  ${Fonts.body};
  font-weight: ${(p) => (p.$active ? 700 : 400)};
  color: ${(p) => (p.$active ? "#000" : Colors.black40)};
  background: #fff;
  border-bottom: 2px solid ${(p) => (p.$active ? "#000" : "transparent")};
  cursor: pointer;

  &:hover:not(:disabled) {
    color: #000;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const SelectChildButton = styled.button`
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

const FieldsGroupLabel = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  box-sizing: border-box;

  padding: 20px 16px 10px 16px;

  ${Fonts.label};
  color: #000;
`;

const FieldsGroup = styled.div`
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  white-space: normal;
  overflow-x: hidden;
  overflow-y: auto !important;

  summary {
    position: relative;
    &::marker {
      display: none;
      content: "";
    }
  }

  details summary {
    cursor: pointer;
  }

  details[open] summary {
    svg {
      transform: rotate(180deg);
    }
  }
`;
