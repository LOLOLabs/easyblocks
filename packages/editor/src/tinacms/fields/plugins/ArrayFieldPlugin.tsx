import {
  ArrayItemSchemaProp,
  ArraySchemaProp,
  LocalTextReference,
} from "@lololabs/easyblocks-core";
import {
  InternalField,
  createNormalizedArrayItem,
  findComponentDefinitionById,
  getTinaField,
  isSchemaPropArray,
} from "@lololabs/easyblocks-core/_internals";
import { Colors, Fonts, Icons } from "@lololabs/easyblocks-design-system";
import { deepClone, toArray, uniqueId } from "@lololabs/easyblocks-utils";
import React, { useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { useEditorContext } from "../../../EditorContext";
import { FieldBuilder, FieldRenderProps } from "../../form-builder";
import { isMixedFieldValue } from "../components/isMixedFieldValue";
import { FieldMetaWrapper } from "./wrapFieldWithMeta";
import { resolveOwnerComponentPath } from "../../../utils/resolveOwnerComponentPath";

type ArrayFieldProps = FieldRenderProps<any, any> & {
  field: InternalField & {
    schemaProp: ArraySchemaProp;
  };
};

function getItemSummaryText(
  schemaProp: ArraySchemaProp,
  item: Record<string, any> | undefined,
  index: number,
  locale: string
): string {
  if (typeof schemaProp.getItemSummary === "function" && item) {
    try {
      const summary = schemaProp.getItemSummary(item, index);
      if (typeof summary === "string" && summary.trim().length > 0) {
        return summary;
      }
    } catch {
      // Fall back to automatic label extraction
    }
  }

  if (item && typeof item === "object") {
    for (const subProp of schemaProp.arrayFields) {
      const val = item[subProp.prop];
      if (subProp.type === "string" && typeof val === "string" && val.trim()) {
        return val.trim();
      }
      if (
        subProp.type === "text" &&
        val &&
        typeof val === "object" &&
        "value" in val &&
        val.value &&
        typeof val.value === "object"
      ) {
        const localized =
          val.value[locale] ?? Object.values(val.value).find(Boolean);
        if (typeof localized === "string" && localized.trim()) {
          return localized.trim();
        }
      }
    }
  }

  return `Item ${index + 1}`;
}

function refreshClonedItemTextIds(
  item: Record<string, any>,
  arrayFields: Array<ArrayItemSchemaProp>
) {
  arrayFields.forEach((subProp) => {
    const val = item[subProp.prop];
    if (
      subProp.type === "text" &&
      val &&
      typeof val === "object" &&
      typeof (val as LocalTextReference).id === "string" &&
      (val as LocalTextReference).id.startsWith("local.")
    ) {
      val.id = `local.${uniqueId()}`;
    } else if (isSchemaPropArray(subProp) && Array.isArray(val)) {
      val.forEach((nested) => {
        if (nested && typeof nested === "object") {
          refreshClonedItemTextIds(nested, subProp.arrayFields);
        }
      });
    }
  });
}

function ArrayField(props: ArrayFieldProps) {
  const { tinaForm, field, input } = props;
  const editorContext = useEditorContext();
  const schemaProp = field.schemaProp;

  const isMixed = isMixedFieldValue(input.value);
  const items: Array<Record<string, any>> = Array.isArray(input.value)
    ? input.value
    : [];

  const rowKeysRef = useRef<string[]>([]);
  if (rowKeysRef.current.length !== items.length) {
    if (rowKeysRef.current.length < items.length) {
      while (rowKeysRef.current.length < items.length) {
        rowKeysRef.current.push(uniqueId());
      }
    } else {
      rowKeysRef.current = rowKeysRef.current.slice(0, items.length);
    }
  }

  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () => new Set()
  );

  const fieldNames = toArray(field.name);
  const arrayFieldPath = fieldNames[0];

  const ownerDefinition = useMemo(() => {
    const { ownerComponent } = resolveOwnerComponentPath(
      editorContext.form.values,
      arrayFieldPath
    );
    if (!ownerComponent?._component) {
      return undefined;
    }
    return findComponentDefinitionById(
      ownerComponent._component,
      editorContext
    );
  }, [editorContext, arrayFieldPath]);

  const min = schemaProp.min ?? 0;
  const max = schemaProp.max;
  const canAdd = max === undefined || items.length < max;
  const canRemove = items.length > min;

  const toggleExpanded = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleAddItem = () => {
    if (!canAdd) {
      return;
    }

    const newItem = createNormalizedArrayItem(
      schemaProp,
      items.length,
      editorContext
    );
    const newKey = uniqueId();
    rowKeysRef.current = [...rowKeysRef.current, newKey];
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      next.add(newKey);
      return next;
    });
    input.onChange([...items, newItem]);
  };

  const handleMoveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) {
      return;
    }

    const nextItems = [...items];
    const [moved] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, moved);

    const nextKeys = [...rowKeysRef.current];
    const [movedKey] = nextKeys.splice(fromIndex, 1);
    nextKeys.splice(toIndex, 0, movedKey);
    rowKeysRef.current = nextKeys;

    input.onChange(nextItems);
  };

  const handleDuplicateItem = (index: number) => {
    if (!canAdd) {
      return;
    }

    const cloned = deepClone(items[index]);
    if (cloned && typeof cloned === "object") {
      refreshClonedItemTextIds(cloned, schemaProp.arrayFields);
    }
    const newKey = uniqueId();

    const nextItems = [...items];
    nextItems.splice(index + 1, 0, cloned);

    const nextKeys = [...rowKeysRef.current];
    nextKeys.splice(index + 1, 0, newKey);
    rowKeysRef.current = nextKeys;

    setExpandedKeys((prev) => {
      const next = new Set(prev);
      next.add(newKey);
      return next;
    });

    input.onChange(nextItems);
  };

  const handleRemoveItem = (index: number) => {
    if (!canRemove) {
      return;
    }

    const removedKey = rowKeysRef.current[index];
    rowKeysRef.current = rowKeysRef.current.filter((_, i) => i !== index);
    if (removedKey) {
      setExpandedKeys((prev) => {
        if (!prev.has(removedKey)) {
          return prev;
        }
        const next = new Set(prev);
        next.delete(removedKey);
        return next;
      });
    }

    input.onChange(items.filter((_, i) => i !== index));
  };

  return (
    <FieldMetaWrapper {...props} form={tinaForm} layout="column">
      <ArrayRoot>
        {isMixed ? (
          <MixedNote>Mixed</MixedNote>
        ) : (
          <>
            <HeaderRow>
              <CountBadge>
                {max !== undefined
                  ? `${items.length} / ${max}`
                  : `${items.length} ${items.length === 1 ? "item" : "items"}`}
              </CountBadge>
              <AddButton
                type="button"
                disabled={!canAdd}
                onClick={handleAddItem}
              >
                <Icons.Add size={12} />
                <span>{schemaProp.addItemLabel ?? "Add item"}</span>
              </AddButton>
            </HeaderRow>

            {items.length === 0 ? (
              <EmptyBox>
                No items yet. Click &ldquo;
                {schemaProp.addItemLabel ?? "Add item"}
                &rdquo; to add one.
              </EmptyBox>
            ) : (
              <ItemsList>
                {items.map((item, index) => {
                  const rowKey = rowKeysRef.current[index] ?? String(index);
                  const isExpanded = expandedKeys.has(rowKey);
                  const summary = getItemSummaryText(
                    schemaProp,
                    item,
                    index,
                    editorContext.contextParams.locale
                  );

                  return (
                    <ItemCard key={rowKey}>
                      <ItemHeader onClick={() => toggleExpanded(rowKey)}>
                        <ChevronWrap $expanded={isExpanded}>
                          <Icons.ChevronRight size={14} />
                        </ChevronWrap>
                        <ItemTitle title={summary}>
                          {index + 1}. {summary}
                        </ItemTitle>
                        <ItemActions onClick={(e) => e.stopPropagation()}>
                          <ActionBtn
                            type="button"
                            title="Move up"
                            aria-label="Move item up"
                            disabled={index === 0}
                            onClick={() => handleMoveItem(index, index - 1)}
                          >
                            ↑
                          </ActionBtn>
                          <ActionBtn
                            type="button"
                            title="Move down"
                            aria-label="Move item down"
                            disabled={index === items.length - 1}
                            onClick={() => handleMoveItem(index, index + 1)}
                          >
                            ↓
                          </ActionBtn>
                          <ActionBtn
                            type="button"
                            title="Duplicate item"
                            aria-label="Duplicate item"
                            disabled={!canAdd}
                            onClick={() => handleDuplicateItem(index)}
                          >
                            ⧉
                          </ActionBtn>
                          <ActionBtn
                            type="button"
                            title="Remove item"
                            aria-label="Remove item"
                            disabled={!canRemove}
                            onClick={() => handleRemoveItem(index)}
                          >
                            ×
                          </ActionBtn>
                        </ItemActions>
                      </ItemHeader>

                      {isExpanded && (
                        <ItemBody>
                          {schemaProp.arrayFields.map((subProp) => {
                            const subValue =
                              item && typeof item === "object"
                                ? item[subProp.prop]
                                : undefined;

                            const rawSubField = getTinaField(
                              {
                                ...subProp,
                                group: undefined,
                                layout:
                                  subProp.layout ??
                                  (subProp.type === "text" ||
                                  subProp.type === "array" ||
                                  editorContext.types[subProp.type]?.type ===
                                    "external"
                                    ? "column"
                                    : "row"),
                              },
                              editorContext,
                              subValue
                            );

                            const subField: InternalField = {
                              ...rawSubField,
                              name: `${arrayFieldPath}.${index}.${subProp.prop}`,
                              group: undefined,
                              schemaProp: {
                                ...subProp,
                                definition: ownerDefinition,
                              } as any,
                            };

                            return (
                              <SubFieldWrap key={`${rowKey}_${subProp.prop}`}>
                                <FieldBuilder
                                  form={tinaForm}
                                  field={subField}
                                  isLabelHidden={subProp.isLabelHidden}
                                />
                              </SubFieldWrap>
                            );
                          })}
                        </ItemBody>
                      )}
                    </ItemCard>
                  );
                })}
              </ItemsList>
            )}
          </>
        )}
      </ArrayRoot>
    </FieldMetaWrapper>
  );
}

export const ArrayFieldPlugin = {
  name: "array",
  Component: ArrayField,
};

const ArrayRoot = styled.div`
  width: 100%;
  white-space: normal;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
`;

const CountBadge = styled.span`
  ${Fonts.body};
  font-size: 11px;
  color: ${Colors.black40};
  background: ${Colors.black5};
  padding: 2px 6px;
  border-radius: 3px;
`;

const AddButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  border-radius: 4px;
  border: 1px solid ${Colors.black10};
  background: #ffffff;
  color: #111318;
  ${Fonts.label};
  font-size: 11px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${Colors.black5};
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const EmptyBox = styled.div`
  ${Fonts.body};
  font-size: 11px;
  color: ${Colors.black40};
  border: 1px dashed ${Colors.black10};
  border-radius: 4px;
  padding: 10px 8px;
  text-align: center;
  white-space: normal;
`;

const MixedNote = styled.div`
  ${Fonts.body};
  color: ${Colors.black40};
`;

const ItemsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
`;

const ItemCard = styled.div`
  border: 1px solid ${Colors.black10};
  border-radius: 4px;
  background: #fafafa;
  overflow: hidden;
  width: 100%;
`;

const ItemHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 6px 6px 4px;
  background: #ffffff;
  cursor: pointer;
  user-select: none;

  &:hover {
    background: #f5f5f5;
  }
`;

const ChevronWrap = styled.span<{ $expanded: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: transform 120ms ease;
  transform: ${(p) => (p.$expanded ? "rotate(90deg)" : "rotate(0deg)")};
`;

const ItemTitle = styled.span`
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  ${Fonts.label};
  font-size: 11px;
  color: #111318;
`;

const ItemActions = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
`;

const ActionBtn = styled.button`
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  color: ${Colors.black40};
  font-size: 11px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${Colors.black5};
    color: #111318;
    border-color: ${Colors.black10};
  }

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
`;

const ItemBody = styled.div`
  border-top: 1px solid ${Colors.black10};
  background: #ffffff;
  padding: 6px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  white-space: normal;
`;

const SubFieldWrap = styled.div`
  width: 100%;

  /* Tighten horizontal padding inside nested array cards for the 240px sidebar */
  > div {
    padding-left: 10px;
    padding-right: 10px;
  }
`;
