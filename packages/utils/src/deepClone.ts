function fastClone<T>(source: T): T {
  if (source === null || typeof source !== "object") {
    return source;
  }

  if (Array.isArray(source)) {
    const len = source.length;
    const copy = new Array(len);
    for (let i = 0; i < len; i++) {
      const item = source[i];
      copy[i] =
        item === undefined || typeof item === "function"
          ? null
          : fastClone(item);
    }
    return copy as unknown as T;
  }

  const out: Record<string, unknown> = {};
  const keys = Object.keys(source as Record<string, unknown>);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = (source as Record<string, unknown>)[key];
    if (value !== undefined && typeof value !== "function") {
      out[key] = fastClone(value);
    }
  }
  return out as T;
}

function deepClone<T>(source: T): T {
  return fastClone(source);
}

export { deepClone };
