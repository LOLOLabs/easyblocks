import {
  getExternalReferenceLocationKey,
  isLocalTextReference,
} from "../../resourcesUtils";
import {
  isTrulyResponsiveValue,
  responsiveValueEntries,
} from "../../responsiveness";
import {
  ArraySchemaProp,
  CompilerModule,
  ExternalReference,
  ExternalSchemaProp,
  ExternalWithSchemaProp,
  NoCodeComponentDefinition,
  NoCodeComponentEntry,
} from "../../types";
import type { CompilationCache } from "../CompilationCache";
import { createCompilationContext } from "../createCompilationContext";
import { findComponentDefinition } from "../findComponentDefinition";
import { normalize } from "../normalize";
import { normalizeInput } from "../normalizeInput";
import {
  isExternalSchemaProp,
  isSchemaPropArray,
  isSchemaPropComponent,
} from "../schema";
import type { CompilationContextType } from "../types";

function collectArrayExternals(
  items: unknown,
  arraySchemaProp: ArraySchemaProp,
  configId: string,
  fieldPathPrefix: string,
  compilationContext: CompilationContextType,
  result: ExternalWithSchemaProp[]
) {
  if (!Array.isArray(items)) {
    return;
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || typeof item !== "object") {
      continue;
    }

    const record = item as Record<string, any>;

    arraySchemaProp.arrayFields.forEach((subProp) => {
      const subVal = record[subProp.prop];
      const subFieldPath = `${fieldPathPrefix}.${i}.${subProp.prop}`;

      if (isSchemaPropArray(subProp)) {
        collectArrayExternals(
          subVal,
          subProp,
          configId,
          subFieldPath,
          compilationContext,
          result
        );
        return;
      }

      if (
        subVal === undefined ||
        subVal === null ||
        (subProp.type === "text" &&
          (typeof subVal === "string" ||
            isLocalTextReference(subVal, "text"))) ||
        (subProp.type !== "text" &&
          !isExternalSchemaProp(subProp, compilationContext.types))
      ) {
        return;
      }

      if (isTrulyResponsiveValue(subVal)) {
        responsiveValueEntries(subVal).forEach(([breakpoint, currentValue]) => {
          if (currentValue === undefined) {
            return;
          }

          result.push({
            id: getExternalReferenceLocationKey(
              configId,
              subFieldPath,
              breakpoint
            ),
            schemaProp: subProp as ExternalSchemaProp,
            externalReference: currentValue as ExternalReference,
          });
        });
      } else {
        result.push({
          id: getExternalReferenceLocationKey(configId, subFieldPath),
          schemaProp: subProp as ExternalSchemaProp,
          externalReference: subVal as ExternalReference,
        });
      }
    });
  }
}

export function findExternalsInternal(
  normalizedConfig: NoCodeComponentEntry,
  compilationContext: CompilationContextType,
  cache?: CompilationCache
): ExternalWithSchemaProp[] {
  const hasInputComponentRootParams =
    compilationContext.definitions.components.some(
      (c: NoCodeComponentDefinition) =>
        c.id === normalizedConfig._component && c.rootParams !== undefined
    );
  const locale = compilationContext.contextParams.locale;

  function collectSubtree(
    node: NoCodeComponentEntry,
    isRoot: boolean
  ): ExternalWithSchemaProp[] {
    if (cache && !isRoot) {
      const cached = cache.getExternals(locale, node);
      if (cached) {
        return cached;
      }
    }

    const result: ExternalWithSchemaProp[] = [];
    const componentDefinition = findComponentDefinition(
      node,
      compilationContext
    );

    if (!componentDefinition) {
      return result;
    }

    const configId = isRoot && hasInputComponentRootParams ? "$" : node._id;

    componentDefinition.schema.forEach((schemaProp) => {
      const value = node[schemaProp.prop];
      if (
        isSchemaPropComponent(schemaProp) ||
        schemaProp.type === "component-collection"
      ) {
        if (Array.isArray(value)) {
          for (let i = 0; i < value.length; i++) {
            const childResult = collectSubtree(value[i], false);
            for (let j = 0; j < childResult.length; j++) {
              result.push(childResult[j]);
            }
          }
        }
        return;
      }

      if (schemaProp.type === "component-collection-localised") {
        if (value && typeof value === "object") {
          for (const loc in value) {
            const arr = value[loc];
            if (Array.isArray(arr)) {
              for (let i = 0; i < arr.length; i++) {
                const childResult = collectSubtree(arr[i], false);
                for (let j = 0; j < childResult.length; j++) {
                  result.push(childResult[j]);
                }
              }
            }
          }
        }
        return;
      }

      if (isSchemaPropArray(schemaProp)) {
        collectArrayExternals(
          value,
          schemaProp,
          configId,
          schemaProp.prop,
          compilationContext,
          result
        );
        return;
      }

      // This kinda tricky, because "text" is a special case. It can be either local or external.
      // To prevent false positives, we need to check if it's local text reference and make sure that we won't
      // treat "text" that's actually external as non external.
      if (
        (schemaProp.type === "text" && isLocalTextReference(value, "text")) ||
        (schemaProp.type !== "text" &&
          !isExternalSchemaProp(schemaProp, compilationContext.types))
      ) {
        return;
      }

      if (isTrulyResponsiveValue(value)) {
        responsiveValueEntries(value).forEach(([breakpoint, currentValue]) => {
          if (currentValue === undefined) {
            return;
          }

          result.push({
            id: getExternalReferenceLocationKey(
              configId,
              schemaProp.prop,
              breakpoint
            ),
            schemaProp: schemaProp as ExternalSchemaProp,
            externalReference: currentValue as ExternalReference,
          });
        });
      } else {
        result.push({
          id: getExternalReferenceLocationKey(configId, schemaProp.prop),
          schemaProp: schemaProp as ExternalSchemaProp,
          externalReference: value as ExternalReference,
        });
      }
    });

    if (cache && !isRoot) {
      cache.setExternals(locale, node, result);
    }

    return result;
  }

  return collectSubtree(normalizedConfig, true);
}

export const findExternals: CompilerModule["findExternals"] = (
  input,
  config,
  contextParams
) => {
  const inputConfigComponent = normalizeInput(input);
  const compilationContext = createCompilationContext(
    config,
    contextParams,
    input._component
  );
  const normalizedConfig = normalize(inputConfigComponent, compilationContext);

  return findExternalsInternal(normalizedConfig, compilationContext);
};
