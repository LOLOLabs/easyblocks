function isDeepEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }

  if (typeof a === "number" && typeof b === "number") {
    return Number.isNaN(a) && Number.isNaN(b);
  }

  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  ) {
    return false;
  }

  const aIsArray = Array.isArray(a);
  const bIsArray = Array.isArray(b);
  if (aIsArray !== bIsArray) {
    return false;
  }

  if (aIsArray) {
    const arrA = a as unknown[];
    const arrB = b as unknown[];
    if (arrA.length !== arrB.length) {
      return false;
    }
    for (let i = 0; i < arrA.length; i++) {
      if (!isDeepEqual(arrA[i], arrB[i])) {
        return false;
      }
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  let definedCountA = 0;

  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i];
    const valA = objA[key];
    if (valA === undefined) {
      continue;
    }
    definedCountA++;
    if (!Object.prototype.hasOwnProperty.call(objB, key)) {
      return false;
    }
    const valB = objB[key];
    if (valB === undefined || !isDeepEqual(valA, valB)) {
      return false;
    }
  }

  const keysB = Object.keys(objB);
  let definedCountB = 0;
  for (let i = 0; i < keysB.length; i++) {
    if (objB[keysB[i]] !== undefined) {
      definedCountB++;
    }
  }

  return definedCountA === definedCountB;
}

function deepCompare(...objectsToCompare: Array<Record<string, any>>): boolean {
  for (let index = 0; index < objectsToCompare.length - 1; index++) {
    if (!isDeepEqual(objectsToCompare[index], objectsToCompare[index + 1])) {
      return false;
    }
  }

  return true;
}

function sortObject(value: unknown) {
  if (typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    return [...value].sort();
  }

  if (value === null) {
    return null;
  }

  const sortedObject: Record<string, any> = {};
  const objectKeys = Object.keys(value).sort();

  objectKeys.forEach((key) => {
    sortedObject[key] = sortObject((value as Record<string, any>)[key]);
  });

  return sortedObject;
}

export { deepCompare, sortObject };
