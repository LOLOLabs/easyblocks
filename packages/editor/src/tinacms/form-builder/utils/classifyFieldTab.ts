import { FieldTab } from "@lololabs/easyblocks-core";
import { InternalField } from "@lololabs/easyblocks-core/_internals";
import type { EditorContextType } from "../../../EditorContext";

const DESIGN_SCHEMA_TYPES = new Set([
  "color",
  "space",
  "font",
  "aspectRatio",
  "boxShadow",
  "containerWidth",
  "position",
  "slider",
]);

const DESIGN_GROUP_PATTERN =
  /style|margin|padding|spacing|layout|background|border|shadow|fill|overlay|appearance|size|dimension|theme|color|typography|font|cover|stack|grid|slider|section header|section background|section margins|placement|playback control|sound control|accessibility/i;

const DESIGN_PROP_PATTERN =
  /^(headerMode|layout|vertical|horizontal|escapeMargin|card1|card2|collapse|invertCollapsed|itemSize|numberOfItems|fractionalItemWidth|columnGap|rowGap|showSliderControls|shouldSliderItemsBeVisibleOnMargin|leftArrow|rightArrow|snapCoverToEdges|enableFill|enableBorder|enablePlaybackControls|enableSoundControls|autoplay|controlsPosition|relatedProductsMode|accessibilityRole|variant|background|Background|padding|margin|gap|.*Gap|width|height|min|max|align|justify|direction|position|border|hasBorder|corner|radius|shadow|boxShadow|bg|color|fill|opacity|aspectRatio|size|theme|backdrop|withBackdrop|underline|iconSize|hide|hidden|isHorizontal|isVertical|reverse|wrap|spacing|gutter|overlay|columns|cols)/i;

/**
 * Classifies an editor field into either the "content" or "design" tab.
 * Explicit `tab` metadata on the field or its `schemaProp` always wins.
 */
export function classifyFieldTab(
  field: InternalField,
  types: EditorContextType["types"]
): FieldTab {
  if (field.tab === "content" || field.tab === "design") {
    return field.tab;
  }

  const schemaProp = field.schemaProp;
  if (
    schemaProp &&
    "tab" in schemaProp &&
    (schemaProp.tab === "content" || schemaProp.tab === "design")
  ) {
    return schemaProp.tab;
  }

  const propType = schemaProp?.type ?? "";

  if (DESIGN_SCHEMA_TYPES.has(propType)) {
    return "design";
  }

  const customType = types[propType];
  if (customType?.type === "token" && propType !== "icon") {
    return "design";
  }

  if (
    propType === "array" ||
    propType === "text" ||
    propType.startsWith("param__") ||
    customType?.type === "external" ||
    propType === "url"
  ) {
    return "content";
  }

  const groupName = field.group ?? "";
  if (groupName && DESIGN_GROUP_PATTERN.test(groupName)) {
    return "design";
  }

  const propName = schemaProp?.prop ?? "";
  if (propName === "type" && groupName === "Text") {
    return "design";
  }

  if (propName && DESIGN_PROP_PATTERN.test(propName)) {
    return "design";
  }

  return "content";
}
