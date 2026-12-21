import { dotNotationGet } from "@lololabs/easyblocks-utils";

export interface ResolvedOwnerComponent {
  ownerPath: string;
  ownerComponent: any;
  configId: string | undefined;
  relativeFieldPath: string;
}

/**
 * Walks up dot-notation path segments to find the nearest ancestor component entry
 * (an object with a string `_component` field). Works for both direct component props
 * (`data.0.product`) and nested array item sub-fields (`data.0.curatedItems.2.product`).
 */
export function resolveOwnerComponentPath(
  formValues: any,
  fieldPath: string
): ResolvedOwnerComponent {
  const segments = fieldPath === "" ? [] : fieldPath.split(".");

  for (let i = segments.length - 1; i >= 0; i--) {
    const candidatePath = segments.slice(0, i).join(".");
    const candidate = dotNotationGet(formValues, candidatePath);

    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate._component === "string"
    ) {
      return {
        ownerPath: candidatePath,
        ownerComponent: candidate,
        configId: candidate._id,
        relativeFieldPath: segments.slice(i).join("."),
      };
    }
  }

  return {
    ownerPath: "",
    ownerComponent: undefined,
    configId: undefined,
    relativeFieldPath: fieldPath,
  };
}
