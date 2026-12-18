import type { Config } from "@lololabs/easyblocks-core";

export const SHOWCASE_TOKENS: NonNullable<Config["tokens"]> = {
  colors: [
    {
      id: "alabaster",
      label: "Alabaster Paper",
      value: "#f8f7f4",
      isDefault: true,
    },
    { id: "paper", label: "Pure Paper", value: "#ffffff" },
    { id: "stone", label: "Warm Stone", value: "#efede7" },
    { id: "obsidian", label: "Obsidian Ink", value: "#111318" },
    { id: "slate", label: "Blueprint Slate", value: "#1e293b" },
    { id: "vermilion", label: "Vermilion Accent", value: "#e04826" },
    { id: "sage", label: "Sage Tint", value: "#e6efe8" },
  ],
  fonts: [
    {
      id: "display",
      label: "Fraunces Display",
      value: {
        fontFamily: "var(--font-display), Georgia, serif",
        fontSize: "48px",
        lineHeight: 1.08,
        fontWeight: 600,
      },
    },
    {
      id: "heading",
      label: "Fraunces Heading",
      value: {
        fontFamily: "var(--font-display), Georgia, serif",
        fontSize: "34px",
        lineHeight: 1.15,
        fontWeight: 600,
      },
    },
    {
      id: "subheading",
      label: "Plus Jakarta Lead",
      value: {
        fontFamily: "var(--font-sans), system-ui, sans-serif",
        fontSize: "20px",
        lineHeight: 1.45,
        fontWeight: 600,
      },
    },
    {
      id: "body",
      label: "Plus Jakarta Sans",
      value: {
        fontFamily: "var(--font-sans), system-ui, sans-serif",
        fontSize: "16px",
        lineHeight: 1.6,
      },
      isDefault: true,
    },
    {
      id: "mono",
      label: "JetBrains Mono",
      value: {
        fontFamily: "var(--font-mono), monospace",
        fontSize: "13px",
        lineHeight: 1.5,
      },
    },
  ],
  space: [
    { id: "0", label: "0px", value: "0px" },
    { id: "16", label: "16px", value: "16px" },
    { id: "24", label: "24px", value: "24px" },
    { id: "32", label: "32px", value: "32px" },
    { id: "48", label: "48px", value: "48px" },
    { id: "64", label: "64px", value: "64px", isDefault: true },
    { id: "80", label: "80px", value: "80px" },
    { id: "96", label: "96px", value: "96px" },
  ],
};
