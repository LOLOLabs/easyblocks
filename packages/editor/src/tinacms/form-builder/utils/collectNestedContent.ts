import {
  InternalField,
  findComponentDefinitionById,
} from "@lololabs/easyblocks-core/_internals";
import { dotNotationGet } from "@lololabs/easyblocks-utils";
import type { EditorContextType } from "../../../EditorContext";
import { buildTinaFields } from "../../../buildTinaFields";
import { pathToCompiledPath } from "../../../pathToCompiledPath";
import { classifyFieldTab } from "./classifyFieldTab";
import { findAncestorRichTextPath } from "./richTextContent";

export type NestedContentSection =
  | {
      kind: "rich-text";
      key: string;
      title: string;
      richTextPath: string;
      focusPath?: string;
    }
  | {
      kind: "fields";
      key: string;
      title: string;
      componentPath: string;
      fields: InternalField[];
      focusPath?: string;
    };

export interface CollectedContent {
  directRichTextPath: string | null;
  nestedSections: NestedContentSection[];
}

const MAX_NESTED_DEPTH = 6;
const SKIP_SLOTS = new Set(["Action", "TextWrapper"]);
const CHROME_SLOT_PATTERN =
  /^(LeftArrow|RightArrow|PlayButton|PauseButton|MuteButton|UnmuteButton)$/i;
const TRANSPARENT_COMPONENTS = new Set(["Stack", "CoverCard", "ButtonGroup"]);

function tryGetCompiledComponent(
  path: string,
  editorContext: EditorContextType
): any {
  if (!editorContext.compiledComponentConfig) {
    return undefined;
  }

  try {
    const compiledPath = pathToCompiledPath(path, editorContext);
    return compiledPath === ""
      ? editorContext.compiledComponentConfig
      : dotNotationGet(editorContext.compiledComponentConfig, compiledPath);
  } catch {
    return undefined;
  }
}

function isFieldVisibleInContent(field: InternalField): boolean {
  if (field.component === null || field.component === "identity") {
    return false;
  }

  if (Array.isArray(field.name)) {
    return true;
  }

  return !field.hidden;
}

function getSlotPrefix(
  slotName: string,
  itemIndex: number | null,
  total: number
): string | null {
  if (slotName === "Cards" && itemIndex !== null) {
    return `Card ${itemIndex + 1}`;
  }

  const cardMatch = /^Card(\d+)$/.exec(slotName);
  if (cardMatch) {
    return `Card ${cardMatch[1]}`;
  }

  if (slotName === "Buttons" && itemIndex !== null && total > 1) {
    return `Button ${itemIndex + 1}`;
  }

  return null;
}

function isConditionalSlotHidden(
  slotName: string,
  ownerValues: Record<string, any> | undefined
): boolean {
  if (!ownerValues) {
    return false;
  }

  if (slotName === "HeaderStack" && ownerValues.headerMode === "none") {
    return true;
  }

  if (
    slotName === "HeaderSecondaryStack" &&
    ownerValues.headerMode !== "2-stacks"
  ) {
    return true;
  }

  if (slotName === "CoverCard" && ownerValues.coverPosition === "hide") {
    return true;
  }

  return false;
}

function formatSectionTitle(prefixes: string[], baseLabel: string): string {
  if (prefixes.length === 0) {
    return baseLabel;
  }

  const lastPrefix = prefixes[prefixes.length - 1];
  // Avoid redundant "Button 1 · Button"
  if (lastPrefix.toLowerCase().startsWith(baseLabel.toLowerCase())) {
    return prefixes.join(" · ");
  }

  return [...prefixes, baseLabel].join(" · ");
}

function resolveBaseLabel(
  childConfig: any,
  childDefinition: { label?: string; id: string } | undefined,
  slotLabel: string | undefined,
  slotName: string
): string {
  if (childConfig._component === "@easyblocks/rich-text") {
    const role = childConfig.accessibilityRole;
    if (typeof role === "string" && /^h[1-6]$/i.test(role)) {
      return "Heading";
    }
    return "Text";
  }

  if (childConfig._component === "@easyblocks/text") {
    return slotLabel || slotName || "Text";
  }

  return childDefinition?.label ?? childDefinition?.id ?? slotLabel ?? slotName;
}

/**
 * Collects direct rich-text target and nested child component content sections
 * for the selected component so users can edit content directly from the Content tab.
 */
export function collectNestedContent(
  componentPath: string | undefined,
  formValues: any,
  editorContext: EditorContextType
): CollectedContent {
  if (componentPath === undefined) {
    return { directRichTextPath: null, nestedSections: [] };
  }

  const selectedConfig =
    componentPath === ""
      ? formValues
      : dotNotationGet(formValues, componentPath);

  if (!selectedConfig || typeof selectedConfig !== "object") {
    return { directRichTextPath: null, nestedSections: [] };
  }

  if (selectedConfig._component === "@easyblocks/rich-text") {
    return { directRichTextPath: componentPath, nestedSections: [] };
  }

  if (
    typeof selectedConfig._component === "string" &&
    selectedConfig._component.startsWith("@easyblocks/rich-text")
  ) {
    return {
      directRichTextPath: findAncestorRichTextPath(componentPath, formValues),
      nestedSections: [],
    };
  }

  // Page Root only displays direct root content fields (e.g. root params).
  if (componentPath === "") {
    return { directRichTextPath: null, nestedSections: [] };
  }

  const nestedSections: NestedContentSection[] = [];
  const visited = new Set<string>([componentPath]);

  function walk(
    ownerPath: string,
    ownerConfig: any,
    depth: number,
    prefixes: string[],
    selectableAncestors: string[]
  ) {
    if (depth > MAX_NESTED_DEPTH || !ownerConfig?._component) {
      return;
    }

    const ownerDefinition = findComponentDefinitionById(
      ownerConfig._component,
      editorContext
    );
    if (!ownerDefinition) {
      return;
    }

    const compiledOwner = tryGetCompiledComponent(ownerPath, editorContext);
    const ownerValues = compiledOwner?.values ?? ownerConfig;

    for (const schemaProp of ownerDefinition.schema) {
      if (
        schemaProp.type !== "component" &&
        schemaProp.type !== "component-collection"
      ) {
        continue;
      }

      const slotName = schemaProp.prop;
      if (SKIP_SLOTS.has(slotName) || CHROME_SLOT_PATTERN.test(slotName)) {
        continue;
      }

      if (isConditionalSlotHidden(slotName, ownerValues)) {
        continue;
      }

      const slotEntries = ownerConfig[slotName];
      if (!Array.isArray(slotEntries) || slotEntries.length === 0) {
        continue;
      }

      slotEntries.forEach((childConfig: any, index: number) => {
        if (
          !childConfig ||
          typeof childConfig !== "object" ||
          !childConfig._component
        ) {
          return;
        }

        const childPath = ownerPath
          ? `${ownerPath}.${slotName}.${index}`
          : `${slotName}.${index}`;

        if (visited.has(childPath)) {
          return;
        }
        visited.add(childPath);

        const compiledChild = tryGetCompiledComponent(childPath, editorContext);
        const isChildSelectable =
          compiledChild?.__editing?.selectable !== false;
        const focusPath = isChildSelectable
          ? childPath
          : selectableAncestors[selectableAncestors.length - 1];
        const nextSelectableAncestors = isChildSelectable
          ? [...selectableAncestors, childPath]
          : selectableAncestors;

        const isCollection = schemaProp.type === "component-collection";
        const slotPrefix = getSlotPrefix(
          slotName,
          isCollection ? index : null,
          slotEntries.length
        );
        const nextPrefixes = slotPrefix ? [...prefixes, slotPrefix] : prefixes;

        if (childConfig._component === "@easyblocks/rich-text") {
          const baseLabel = resolveBaseLabel(
            childConfig,
            undefined,
            schemaProp.label,
            slotName
          );
          nestedSections.push({
            kind: "rich-text",
            key: childPath,
            title: formatSectionTitle(nextPrefixes, baseLabel),
            richTextPath: childPath,
            focusPath,
          });
          return;
        }

        const childDefinition = findComponentDefinitionById(
          childConfig._component,
          editorContext
        );

        const isTransparent = TRANSPARENT_COMPONENTS.has(
          childConfig._component
        );

        if (!isTransparent && compiledChild) {
          let rawFields: InternalField[] = [];
          try {
            rawFields = buildTinaFields(childPath, editorContext);
          } catch {
            rawFields = [];
          }

          const childContentFields = rawFields.filter(
            (field) =>
              isFieldVisibleInContent(field) &&
              classifyFieldTab(field, editorContext.types) === "content"
          );

          if (childContentFields.length > 0) {
            const baseLabel = resolveBaseLabel(
              childConfig,
              childDefinition,
              schemaProp.label,
              slotName
            );
            const indexedLabel =
              isCollection && !slotPrefix && slotEntries.length > 1
                ? `${baseLabel} ${index + 1}`
                : baseLabel;

            nestedSections.push({
              kind: "fields",
              key: childPath,
              title: formatSectionTitle(nextPrefixes, indexedLabel),
              componentPath: childPath,
              fields: childContentFields,
              focusPath,
            });
          }
        }

        walk(
          childPath,
          childConfig,
          depth + 1,
          nextPrefixes,
          nextSelectableAncestors
        );
      });
    }
  }

  walk(componentPath, selectedConfig, 0, [], []);

  return { directRichTextPath: null, nestedSections };
}
