import type { Config } from "@lololabs/easyblocks-core";
import { showcaseBackend } from "./backend";
import { SHOWCASE_COMPONENT_DEFINITIONS } from "./definitions";
import { SHOWCASE_TEMPLATES } from "./seeds";
import { SHOWCASE_TOKENS } from "./tokens";

export const easyblocksConfig: Config = {
  backend: showcaseBackend,
  locales: [
    { code: "en-US", isDefault: true },
    { code: "es-ES", fallback: "en-US" },
  ],
  components: SHOWCASE_COMPONENT_DEFINITIONS,
  tokens: SHOWCASE_TOKENS,
  templates: SHOWCASE_TEMPLATES,
  hideCloseButton: true,
};
