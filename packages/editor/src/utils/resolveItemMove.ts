import { NoCodeComponentEntry } from "@lololabs/easyblocks-core";
import {
  InternalComponentDefinition,
  PathInfo,
  findComponentDefinitionById,
  parsePath,
} from "@lololabs/easyblocks-core/_internals";
import { dotNotationGet, toArray } from "@lololabs/easyblocks-utils";
import { shiftPath } from "../editorActions";

export type ItemMovePlan =
  | { kind: "noop" }
  | {
      kind: "reorder";
      collectionPath: string;
      fromIndex: number;
      toIndex: number;
      nextFocusPath: string;
    }
  | {
      kind: "move";
      fromPath: string;
      targetParentTemplateId: string;
      targetFieldName: string;
      insertionPath: string;
      insertionIndex: number;
      adjustedFromPath: string;
      finalFocusPath: string;
    };

export interface ResolveItemMoveArgs {
  fromPath: string;
  toPath: string;
  placement?: "before" | "after";
  formValues: NoCodeComponentEntry | Record<string, any> | undefined;
  definitions: {
    components: InternalComponentDefinition[];
  };
}

export function resolveItemMove({
  fromPath,
  toPath,
  placement,
  formValues,
  definitions,
}: ResolveItemMoveArgs): ItemMovePlan {
  if (
    !fromPath ||
    !toPath ||
    fromPath === toPath ||
    toPath.startsWith(`${fromPath}.`) ||
    !formValues
  ) {
    return { kind: "noop" };
  }

  let fromParse: PathInfo;
  let toParse: PathInfo;
  try {
    fromParse = parsePath(fromPath, { values: formValues });
    toParse = parsePath(toPath, { values: formValues });
  } catch {
    return { kind: "noop" };
  }

  if (!fromParse.parent || fromParse.index === undefined) {
    return { kind: "noop" };
  }

  const sourceEntry = dotNotationGet(formValues, fromPath);
  if (
    !sourceEntry ||
    typeof sourceEntry !== "object" ||
    typeof sourceEntry._component !== "string"
  ) {
    return { kind: "noop" };
  }

  const isToPathPlaceholder = toParse.fieldName !== undefined;

  if (
    toParse.parent &&
    !isToPathPlaceholder &&
    fromParse.parent.path === toParse.parent.path &&
    fromParse.parent.fieldName === toParse.parent.fieldName
  ) {
    if (toParse.index === undefined || fromParse.index === toParse.index) {
      return { kind: "noop" };
    }

    const collectionPath = fromParse.parent.path
      ? `${fromParse.parent.path}.${fromParse.parent.fieldName}`
      : fromParse.parent.fieldName;

    return {
      kind: "reorder",
      collectionPath,
      fromIndex: fromParse.index,
      toIndex: toParse.index,
      nextFocusPath: toPath,
    };
  }

  let targetParentTemplateId: string;
  let targetFieldName: string;
  let insertionPath: string;
  let rawInsertionIndex: number;

  if (!toParse.parent && isToPathPlaceholder) {
    // Root empty placeholder (e.g. "data")
    targetParentTemplateId = toParse.templateId;
    targetFieldName = toParse.fieldName!;
    insertionPath = toParse.fieldName!;
    rawInsertionIndex = 0;
  } else if (toParse.parent && isToPathPlaceholder) {
    // Nested empty placeholder (e.g. "data.0.cards")
    targetParentTemplateId = toParse.templateId;
    targetFieldName = toParse.fieldName!;
    insertionPath = toPath;
    rawInsertionIndex = 0;
  } else if (toParse.parent && !isToPathPlaceholder) {
    // Dropping onto an item in another collection
    targetParentTemplateId = toParse.parent.templateId;
    targetFieldName = toParse.parent.fieldName;
    insertionPath = toParse.parent.path
      ? `${toParse.parent.path}.${toParse.parent.fieldName}`
      : toParse.parent.fieldName;

    const toIndex = toParse.index ?? 0;
    if (placement === "before") {
      rawInsertionIndex = toIndex;
    } else if (placement === "after") {
      rawInsertionIndex = toIndex + 1;
    } else {
      rawInsertionIndex = toIndex;
    }
  } else {
    return { kind: "noop" };
  }

  const targetParentDef = findComponentDefinitionById(targetParentTemplateId, {
    definitions,
  });
  const sourceDef = findComponentDefinitionById(sourceEntry._component, {
    definitions,
  });

  if (!targetParentDef || !sourceDef) {
    return { kind: "noop" };
  }

  const targetPropSchema = targetParentDef.schema.find(
    (s: any) => s.prop === targetFieldName
  );

  if (!targetPropSchema || targetPropSchema.type !== "component-collection") {
    return { kind: "noop" };
  }

  const accepts: string[] = Array.isArray((targetPropSchema as any).accepts)
    ? (targetPropSchema as any).accepts
    : [];
  const sourceTypes = toArray(sourceDef.type ?? []);
  const isAccepted =
    sourceTypes.some((t) => accepts.includes(t)) ||
    accepts.includes(sourceDef.id);

  if (!isAccepted) {
    return { kind: "noop" };
  }

  const targetArray = dotNotationGet(formValues, insertionPath);
  const targetArrayLength = Array.isArray(targetArray) ? targetArray.length : 0;
  const insertionIndex = Math.max(
    0,
    Math.min(rawInsertionIndex, targetArrayLength)
  );

  const insertedPath = `${insertionPath}.${insertionIndex}`;
  const adjustedFromPath = shiftPath(fromPath, insertedPath, "downward");
  const finalFocusPath = shiftPath(insertedPath, adjustedFromPath, "upward");

  return {
    kind: "move",
    fromPath,
    targetParentTemplateId,
    targetFieldName,
    insertionPath,
    insertionIndex,
    adjustedFromPath,
    finalFocusPath,
  };
}
