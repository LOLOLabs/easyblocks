import { SetOptional } from "type-fest";
import { NoCodeComponentEntry } from "../types";
import type { CompilationCache } from "./CompilationCache";
import { normalizeComponent } from "./definitions";
import { CompilationContextType } from "./types";

export function normalize(
  configComponent: SetOptional<NoCodeComponentEntry, "_id">,
  compilationContext: CompilationContextType,
  cache?: CompilationCache
): NoCodeComponentEntry {
  return normalizeComponent(configComponent, compilationContext, cache);
}
