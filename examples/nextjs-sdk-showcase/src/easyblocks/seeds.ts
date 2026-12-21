import type {
  Document,
  NoCodeComponentEntry,
  Template,
} from "@lololabs/easyblocks-core";
import { deepClone, uniqueId } from "@lololabs/easyblocks-utils";
import StarterTemplate from "./templates/starterTemplate.json";
import BannerSection2_empty from "./templates/basic/BannerSection2_empty.json";
import Grid_empty from "./templates/basic/Grid_empty.json";
import Slider_empty from "./templates/basic/Slider_empty.json";
import TwoCards_empty from "./templates/basic/TwoCards_empty.json";
import Button_standard from "./templates/basic/Button_standard.json";
import { NoomaBannerSection1 } from "./templates/nooma/BannerSection1/NoomaBannerSection1";
import { NoomaBannerSection2 } from "./templates/nooma/BannerSection2/NoomaBannerSection2";
import { NoomaBannerSection3 } from "./templates/nooma/BannerSection3/NoomaBannerSection3";
import { NoomaBannerSection4 } from "./templates/nooma/BannerSection4/NoomaBannerSection4";
import { NoomaBannerSection5 } from "./templates/nooma/BannerSection5/NoomaBannerSection5";
import { NoomaGrid1 } from "./templates/nooma/Grid1/NoomaGrid1";
import { NoomaGrid2 } from "./templates/nooma/Grid2/NoomaGrid2";
import { NoomaGrid3 } from "./templates/nooma/Grid3/NoomaGrid3";
import { NoomaGrid4 } from "./templates/nooma/Grid4/NoomaGrid4";
import { NoomaGrid5 } from "./templates/nooma/Grid5/NoomaGrid5";
import { NoomaSlider1 } from "./templates/nooma/Slider1/NoomaSlider1";
import { NoomaSlider2 } from "./templates/nooma/Slider2/NoomaSlider2";
import { NoomaTwoCards1 } from "./templates/nooma/TwoCards1/NoomaTwoCards1";
import { NoomaTwoCards2 } from "./templates/nooma/TwoCards2/NoomaTwoCards2";
import { NoomaTwoCards3 } from "./templates/nooma/TwoCards3/NoomaTwoCards3";
import { NoomaTwoCards4 } from "./templates/nooma/TwoCards4/NoomaTwoCards4";

export interface ShowcasePageSpec {
  id: string;
  title: string;
  description: string;
  createDocument: (version?: number) => Document;
}

export type PaletteCategory =
  | "Banners"
  | "Grids & Sliders"
  | "Two Cards"
  | "Basic & Custom";

export interface PaletteCatalogItem {
  id: string;
  label: string;
  category: PaletteCategory;
  description: string;
  badge?: string;
  thumbnail: string;
  entry: NoCodeComponentEntry;
}

function makeFallbackThumb(title: string, accent: string, bg: string): string {
  const safe = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="${bg}"/><rect x="16" y="16" width="288" height="148" rx="6" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="6 4"/><rect x="34" y="54" width="120" height="10" rx="3" fill="${accent}" fill-opacity="0.85"/><rect x="34" y="74" width="190" height="7" rx="3" fill="${accent}" fill-opacity="0.35"/><rect x="34" y="88" width="150" height="7" rx="3" fill="${accent}" fill-opacity="0.25"/><rect x="34" y="112" width="76" height="22" rx="4" fill="${accent}"/><text x="160" y="156" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="${accent}" fill-opacity="0.8">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function cloneEntryWithFreshIds(value: unknown): any {
  if (Array.isArray(value)) {
    return value.map(cloneEntryWithFreshIds);
  }
  if (value && typeof value === "object") {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      if (k === "_id") {
        out[k] = uniqueId();
      } else {
        out[k] = cloneEntryWithFreshIds(v);
      }
    }
    return out;
  }
  return value;
}

export function clonePaletteEntryFresh(
  entry: NoCodeComponentEntry
): NoCodeComponentEntry {
  return cloneEntryWithFreshIds(deepClone(entry));
}

function makeSimpleBannerEntry(): NoCodeComponentEntry {
  return {
    _id: uniqueId(),
    _component: "SimpleBanner",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: "beige_01",
        value: "#f1f0ea",
        widgetId: "@easyblocks/color",
      },
    },
    hasBorder: { $res: true, xl: false },
    padding: {
      $res: true,
      xl: { tokenId: "48", value: "48px", widgetId: "@easyblocks/space" },
    },
    gap: {
      $res: true,
      xl: { tokenId: "24", value: "24px", widgetId: "@easyblocks/space" },
    },
    buttonsGap: {
      $res: true,
      xl: { tokenId: "12", value: "12px", widgetId: "@easyblocks/space" },
    },
    Title: [
      {
        _id: uniqueId(),
        _component: "@easyblocks/text",
        value: {
          id: `local.${uniqueId()}`,
          value: {
            "en-US": "Official Easyblocks SimpleBanner Component",
            "de-DE": "Offizielle Easyblocks SimpleBanner-Komponente",
          },
          widgetId: "@easyblocks/local-text",
        },
        font: {
          $res: true,
          xl: { tokenId: "heading2", value: {} },
        },
        color: {
          $res: true,
          xl: {
            tokenId: "grey_05",
            value: "#252525",
            widgetId: "@easyblocks/color",
          },
        },
      },
    ],
    Buttons: [clonePaletteEntryFresh(Button_standard as NoCodeComponentEntry)],
  };
}

function makeFeatureListGridEntry(): NoCodeComponentEntry {
  return {
    _id: uniqueId(),
    _component: "FeatureListSection",
    heading: "Built-In Inline Array (Grid)",
    subheading:
      "Click any card area to select this section, then open 'Items' in the right sidebar to add, edit, reorder, duplicate, or remove items. Saved directly in JSON — no CMS needed.",
    layout: "grid",
    columns: "3",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: "grey_01",
        value: "#f9f8f3",
        widgetId: "@easyblocks/color",
      },
    },
    padding: {
      $res: true,
      xl: { tokenId: "48", value: "48px", widgetId: "@easyblocks/space" },
    },
    items: [
      {
        title: "Zero External CMS",
        description:
          "Structured items live directly inside your page's No-Code Entry JSON.",
        badge: "Inline",
        metric: 100,
        category: "Feature",
        highlighted: false,
        accentColor: {
          $res: true,
          xl: {
            tokenId: "terracotta",
            value: "#823735",
            widgetId: "@easyblocks/color",
          },
        },
        linkUrl: { value: "https://github.com/LOLOLabs", widgetId: "url" },
      },
      {
        title: "Typed Sub-Fields",
        description:
          "Mix string, number, select, boolean, color tokens, custom inline widgets, external refs, and nested arrays.",
        badge: "Typed",
        metric: 8,
        category: "Feature",
        highlighted: true,
        accentColor: {
          $res: true,
          xl: {
            tokenId: "sky-blue",
            value: "#7DABDA",
            widgetId: "@easyblocks/color",
          },
        },
        linkUrl: { value: "https://github.com/LOLOLabs", widgetId: "url" },
      },
      {
        title: "Reorder & Duplicate",
        description:
          "Move items up/down, duplicate with one click, and undo/redo cleanly with editor history.",
        badge: "Studio",
        metric: 0,
        category: "Metric",
        highlighted: false,
        accentColor: {
          $res: true,
          xl: {
            tokenId: "emerald",
            value: "#8BC6AD",
            widgetId: "@easyblocks/color",
          },
        },
        linkUrl: { value: "https://github.com/LOLOLabs", widgetId: "url" },
      },
    ],
  };
}

function makeFeatureListStackedEntry(): NoCodeComponentEntry {
  return {
    _id: uniqueId(),
    _component: "FeatureListSection",
    heading: "Stacked List Mode (FAQ / Roadmap)",
    subheading:
      "Same `type: \"array\"` schema rendered as a horizontal list layout. Change Layout to 'Card Grid' or add more items in the sidebar.",
    layout: "list",
    columns: "2",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: "beige_01",
        value: "#f1f0ea",
        widgetId: "@easyblocks/color",
      },
    },
    padding: {
      $res: true,
      xl: { tokenId: "48", value: "48px", widgetId: "@easyblocks/space" },
    },
    items: [
      {
        title: "How is this data saved?",
        description:
          "Open Preview → Inspect Output to see the plain `items` array stored directly in the document JSON.",
        badge: "JSON",
        metric: 1,
        category: "FAQ",
        highlighted: false,
        accentColor: {
          $res: true,
          xl: {
            tokenId: "dark-blue",
            value: "#31426A",
            widgetId: "@easyblocks/color",
          },
        },
        linkUrl: { value: "https://github.com/LOLOLabs", widgetId: "url" },
      },
      {
        title: "Can items link to external records too?",
        description:
          "Yes! Switch to the 'External' tab in the Studio top bar to see an array of live product references.",
        badge: "Hybrid",
        metric: 2,
        category: "FAQ",
        highlighted: false,
        accentColor: {
          $res: true,
          xl: {
            tokenId: "olive",
            value: "#A9A886",
            widgetId: "@easyblocks/color",
          },
        },
        linkUrl: { value: "https://github.com/LOLOLabs", widgetId: "url" },
      },
    ],
  };
}

function makeExternalDataTableEntry(): NoCodeComponentEntry {
  return {
    _id: uniqueId(),
    _component: "ExternalDataSection",
    heading: "Puck-Style Table Picker (ExternalDataPicker)",
    subheading:
      "Open Featured Product or any item under Curated Products in the right sidebar to browse a searchable, filterable multi-column table modal. Only { id, widgetId } refs are saved in JSON.",
    pickerNote: "ExternalDataPicker · Search + Filters + Columns",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: "grey_01",
        value: "#f9f8f3",
        widgetId: "@easyblocks/color",
      },
    },
    featuredProduct: {
      id: "gid://shopify/Product/7560669528276",
      widgetId: "product-table",
      key: "self",
    },
    curatedItems: [
      {
        product: {
          id: "gid://shopify/Product/7620417159380",
          widgetId: "product-table",
          key: "self",
        },
        customBadge: "Table Pick",
        showPrice: true,
      },
      {
        product: {
          id: "gid://shopify/Product/7620431478996",
          widgetId: "product-table",
          key: "self",
        },
        customBadge: "Staff Favorite",
        showPrice: true,
      },
      {
        product: {
          id: "gid://shopify/Product/7621183865044",
          widgetId: "product-table",
          key: "self",
        },
        customBadge: "Best Seller",
        showPrice: true,
      },
    ],
  };
}

function makeExternalDataSimpleEntry(): NoCodeComponentEntry {
  return {
    _id: uniqueId(),
    _component: "ExternalDataSection",
    heading: "Compact List Picker (SimplePicker)",
    subheading:
      "Same component wired to the original SimplePicker widget so you can compare the compact 320px list against the multi-column ExternalDataPicker above — or toggle between them in the sidebar dropdown.",
    pickerNote: "SimplePicker · Compact Search List",
    backgroundColor: {
      $res: true,
      xl: {
        tokenId: "beige_01",
        value: "#f1f0ea",
        widgetId: "@easyblocks/color",
      },
    },
    featuredProduct: {
      id: "gid://shopify/Product/7568753819860",
      widgetId: "product",
      key: "self",
    },
    curatedItems: [
      {
        product: {
          id: "gid://shopify/Product/7620416504020",
          widgetId: "product",
          key: "self",
        },
        customBadge: "Simple Pick",
        showPrice: true,
      },
      {
        product: {
          id: "gid://shopify/Product/7620416471252",
          widgetId: "product",
          key: "self",
        },
        customBadge: "Classic",
        showPrice: false,
      },
    ],
  };
}

function fromTemplate(
  template: Template,
  label: string,
  category: PaletteCategory,
  description: string,
  fallbackBg = "#f1f0ea",
  badge?: string
): PaletteCatalogItem {
  return {
    id: template.id,
    label,
    category,
    description,
    badge,
    thumbnail:
      typeof template.thumbnail === "string" && template.thumbnail.length > 0
        ? template.thumbnail
        : makeFallbackThumb(label, "#252525", fallbackBg),
    entry: template.entry as NoCodeComponentEntry,
  };
}

export const PALETTE_CATALOG: PaletteCatalogItem[] = [
  // Banners
  fromTemplate(
    NoomaBannerSection1,
    "Hero Banner 1",
    "Banners",
    "Official Nooma split banner section with cover card and stack.",
    "#f1f0ea",
    "Official"
  ),
  fromTemplate(
    NoomaBannerSection2,
    "Hero Banner 2",
    "Banners",
    "Full-bleed editorial banner with overlay typography.",
    "#e5e4df"
  ),
  fromTemplate(
    NoomaBannerSection3,
    "Hero Banner 3",
    "Banners",
    "Editorial feature banner with balanced spacing.",
    "#eef0eb"
  ),
  fromTemplate(
    NoomaBannerSection4,
    "Hero Banner 4",
    "Banners",
    "High-contrast hero banner with call-to-action stack.",
    "#f4ece4"
  ),
  fromTemplate(
    NoomaBannerSection5,
    "Hero Banner 5",
    "Banners",
    "Asymmetric Nooma banner with responsive cover width.",
    "#ecece8"
  ),
  {
    id: "BannerSection2_empty",
    label: "Empty Hero Banner",
    category: "Banners",
    description:
      "Blank BannerSection ready for custom image, copy, and buttons.",
    badge: "Empty",
    thumbnail: makeFallbackThumb("Empty Hero Banner", "#252525", "#f8f7f4"),
    entry: BannerSection2_empty as NoCodeComponentEntry,
  },
  {
    id: "SimpleBanner_default",
    label: "SimpleBanner",
    category: "Banners",
    description: "Canonical Easyblocks docs banner with Title & Buttons slots.",
    badge: "Docs",
    thumbnail: makeFallbackThumb("SimpleBanner", "#e04826", "#fdf2ef"),
    entry: makeSimpleBannerEntry(),
  },

  // Grids & Sliders
  fromTemplate(
    NoomaGrid1,
    "Product Grid 1",
    "Grids & Sliders",
    "Multi-column Nooma grid featuring ProductCards and color swatches.",
    "#f6f5f0",
    "Products"
  ),
  fromTemplate(
    NoomaGrid2,
    "Cards Grid 2",
    "Grids & Sliders",
    "Editorial grid of BannerCards with configurable columns.",
    "#eef0f4"
  ),
  fromTemplate(
    NoomaGrid3,
    "Cards Grid 3",
    "Grids & Sliders",
    "Responsive showcase grid with tight gutters.",
    "#f1f0ea"
  ),
  fromTemplate(
    NoomaGrid4,
    "Cards Grid 4",
    "Grids & Sliders",
    "Balanced lookbook grid with section header stack.",
    "#eff3ef"
  ),
  fromTemplate(
    NoomaGrid5,
    "Cards Grid 5",
    "Grids & Sliders",
    "Wide grid layout adapted across breakpoints.",
    "#f5efe9"
  ),
  fromTemplate(
    NoomaSlider1,
    "Slider 1",
    "Grids & Sliders",
    "Horizontal scrollable carousel with arrow navigation.",
    "#eef2f6",
    "Slider"
  ),
  fromTemplate(
    NoomaSlider2,
    "Slider 2",
    "Grids & Sliders",
    "Editorial product/story carousel strip.",
    "#f2eef6",
    "Slider"
  ),
  {
    id: "Grid_empty",
    label: "Empty Grid",
    category: "Grids & Sliders",
    description: "Blank Grid section ready to drop cards or products into.",
    badge: "Empty",
    thumbnail: makeFallbackThumb("Empty Grid", "#334155", "#f1f5f9"),
    entry: Grid_empty as NoCodeComponentEntry,
  },
  {
    id: "Slider_empty",
    label: "Empty Slider",
    category: "Grids & Sliders",
    description: "Blank horizontal slider container for scrollable cards.",
    badge: "Empty",
    thumbnail: makeFallbackThumb("Empty Slider", "#334155", "#f1f5f9"),
    entry: Slider_empty as NoCodeComponentEntry,
  },

  // Two Cards
  fromTemplate(
    NoomaTwoCards1,
    "Two Cards 1",
    "Two Cards",
    "Official TwoCards split layout with independent ratios.",
    "#f1f0ea",
    "Official"
  ),
  fromTemplate(
    NoomaTwoCards2,
    "Two Cards 2",
    "Two Cards",
    "Dual editorial cards with aligned footer actions.",
    "#e8eeec"
  ),
  fromTemplate(
    NoomaTwoCards3,
    "Two Cards 3",
    "Two Cards",
    "Asymmetric 2-column showcase with responsive collapse.",
    "#f4ede6"
  ),
  fromTemplate(
    NoomaTwoCards4,
    "Two Cards 4",
    "Two Cards",
    "TwoCards pair configured for high-impact imagery.",
    "#eaeef4"
  ),
  {
    id: "TwoCards_empty",
    label: "Empty Two Cards",
    category: "Two Cards",
    description:
      "Blank TwoCards section ready for any BannerCard or ProductCard.",
    badge: "Empty",
    thumbnail: makeFallbackThumb("Empty Two Cards", "#252525", "#f8f7f4"),
    entry: TwoCards_empty as NoCodeComponentEntry,
  },

  // Basic & Custom
  {
    id: "FeatureListSection_default",
    label: "Feature List (Array)",
    category: "Basic & Custom",
    description:
      'Inline `type: "array"` items saved directly in JSON (no CMS needed).',
    badge: "Array",
    thumbnail: makeFallbackThumb("Inline Array", "#e04826", "#fdf2ef"),
    entry: makeFeatureListGridEntry(),
  },
  {
    id: "ExternalDataSection_default",
    label: "External Data Showcase",
    category: "Basic & Custom",
    description:
      "Puck-style table picker + array of live external product references.",
    badge: "External",
    thumbnail: makeFallbackThumb("External Data", "#0574e4", "#eff6ff"),
    entry: makeExternalDataTableEntry(),
  },
  {
    id: "BannerSection_CodeNote",
    label: "Banner + Media",
    category: "Basic & Custom",
    description:
      "Clean banner section starter for testing custom tokens & links.",
    thumbnail: makeFallbackThumb("Banner + Media", "#13734d", "#e7f5ee"),
    entry: BannerSection2_empty as NoCodeComponentEntry,
  },
];

export const SHOWCASE_PAGES: ShowcasePageSpec[] = [
  {
    id: "home",
    title: "Nooma Starter",
    description:
      "Official starterTemplate.json from easyblockshq/page-builder-demo.",
    createDocument: (version = 1) => ({
      id: "home",
      version,
      entry: clonePaletteEntryFresh(StarterTemplate as NoCodeComponentEntry),
    }),
  },
  {
    id: "sections",
    title: "Sections Showcase",
    description: "BannerSection, TwoCards, Grid, Slider, and SimpleBanner.",
    createDocument: (version = 1) => ({
      id: "sections",
      version,
      entry: {
        _id: "page_sections_root",
        _component: "StandardPage",
        data: [
          clonePaletteEntryFresh(
            NoomaBannerSection1.entry as NoCodeComponentEntry
          ),
          clonePaletteEntryFresh(NoomaTwoCards1.entry as NoCodeComponentEntry),
          clonePaletteEntryFresh(NoomaGrid1.entry as NoCodeComponentEntry),
          clonePaletteEntryFresh(NoomaSlider1.entry as NoCodeComponentEntry),
          makeSimpleBannerEntry(),
        ],
      },
    }),
  },
  {
    id: "blank",
    title: "Simple Starter",
    description:
      "Minimal SimpleBanner and empty BannerSection for building from scratch.",
    createDocument: (version = 1) => ({
      id: "blank",
      version,
      entry: {
        _id: "page_blank_root",
        _component: "StandardPage",
        data: [
          makeSimpleBannerEntry(),
          clonePaletteEntryFresh(BannerSection2_empty as NoCodeComponentEntry),
        ],
      },
    }),
  },
  {
    id: "product",
    title: "Product Page",
    description:
      "ProductPage root component demonstrating rootParams and DocumentDataWidget bindings.",
    createDocument: (version = 1) => ({
      id: "product",
      version,
      entry: {
        _id: "page_product_root",
        _component: "ProductPage",
        product: {
          id: "gid://shopify/Product/7560669528276",
          widgetId: "product",
        },
        fallbackProduct: {
          id: "gid://shopify/Product/7560670773460",
          widgetId: "product",
        },
        data: [
          clonePaletteEntryFresh(
            NoomaBannerSection1.entry as NoCodeComponentEntry
          ),
          clonePaletteEntryFresh(NoomaGrid1.entry as NoCodeComponentEntry),
        ],
      },
    }),
  },
  {
    id: "arrays",
    title: "Inline Arrays",
    description:
      'Dedicated workspace demonstrating built-in `type: "array"` items stored directly in document JSON.',
    createDocument: (version = 1) => ({
      id: "arrays",
      version,
      entry: {
        _id: "page_arrays_root",
        _component: "StandardPage",
        data: [makeFeatureListGridEntry(), makeFeatureListStackedEntry()],
      },
    }),
  },
  {
    id: "external-data",
    title: "External Data",
    description:
      "Side-by-side workspace comparing Puck-style ExternalDataPicker (table + search + filters) vs SimplePicker + arrays of external refs.",
    createDocument: (version = 1) => ({
      id: "external-data",
      version,
      entry: {
        _id: "page_external_data_root",
        _component: "StandardPage",
        data: [makeExternalDataTableEntry(), makeExternalDataSimpleEntry()],
      },
    }),
  },
];
