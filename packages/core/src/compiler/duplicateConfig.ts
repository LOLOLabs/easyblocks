import { deepClone, uniqueId } from "@lololabs/easyblocks-utils";
import { ArraySchemaProp, NoCodeComponentEntry } from "../types";
import { configTraverse } from "./configTraverse";
import { isSchemaPropArray } from "./schema";
import { traverseComponents } from "./traverseComponents";
import { AnyContextWithDefinitions } from "../types";

function refreshArrayLocalTextIds(
  items: unknown,
  arraySchemaProp: ArraySchemaProp
) {
  if (!Array.isArray(items)) {
    return;
  }

  items.forEach((item) => {
    if (!item || typeof item !== "object") {
      return;
    }

    const record = item as Record<string, any>;

    arraySchemaProp.arrayFields.forEach((subProp) => {
      const subVal = record[subProp.prop];
      if (
        subProp.type === "text" &&
        subVal &&
        typeof subVal === "object" &&
        typeof subVal.id === "string" &&
        subVal.id.startsWith("local.")
      ) {
        subVal.id = "local." + uniqueId();
      } else if (isSchemaPropArray(subProp)) {
        refreshArrayLocalTextIds(subVal, subProp);
      }
    });
  });
}

export function duplicateConfig<
  ConfigType extends NoCodeComponentEntry = NoCodeComponentEntry
>(inputConfig: ConfigType, compilationContext: AnyContextWithDefinitions) {
  // deep copy first
  const config = deepClone(inputConfig);

  // refresh component ids
  traverseComponents(config, compilationContext, ({ componentConfig }) => {
    componentConfig._id = uniqueId();
  });

  // every text must get new local id
  configTraverse(config, compilationContext, ({ value, schemaProp }) => {
    if (schemaProp.type === "text") {
      value.id = "local." + uniqueId();
    } else if (isSchemaPropArray(schemaProp)) {
      refreshArrayLocalTextIds(value, schemaProp);
    }
  });

  return config;
}
