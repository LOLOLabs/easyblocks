import { MOCK_ASSETS } from "@/easyblocks/externalData/mockMedia/mockAssets";
import type {
  ImageObject,
  MediaObject,
  ShopifyPrice,
  ShopifyProduct,
} from "./types";

export type { ImageObject, MediaObject, ShopifyPrice, ShopifyProduct };

interface SeedProductSpec {
  id: string;
  title: string;
  handle: string;
  amount: string;
  currencyCode: string;
  primaryAssetIndex: number;
  secondaryAssetIndex: number;
  group: string;
}

const IMAGE_ASSETS = MOCK_ASSETS.filter((a) => !a.isVideo);

function makeImageMedia(assetIndex: number, alt: string): MediaObject {
  const asset = IMAGE_ASSETS[assetIndex % IMAGE_ASSETS.length];
  return {
    mediaType: "image",
    mediaObject: {
      id: asset.id,
      src: asset.url,
      width: asset.width ?? 1581,
      height: asset.height ?? 2370,
      alt: alt || asset.title,
      format: asset.mimeType === "image/svg+xml" ? "svg" : "jpg",
      from: "shopify",
    },
  };
}

// Local catalog replacing the defunct upstream Shopify demo store (402 Payment Required).
// Product GIDs match the exact references inside the official page-builder-demo Nooma templates.
const CATALOG_SPECS: SeedProductSpec[] = [
  {
    id: "gid://shopify/Product/7560669528276",
    title: "Toom 3-Seater Modular Sofa — Oatmilk Beige",
    handle: "toom-3-seater-oatmilk",
    amount: "2490.0",
    currencyCode: "EUR",
    primaryAssetIndex: 0,
    secondaryAssetIndex: 1,
    group: "sofa",
  },
  {
    id: "gid://shopify/Product/7560670773460",
    title: "Toom 6-Seater Modular Sofa — Pale Grey",
    handle: "toom-6-seater-pale-grey",
    amount: "4190.0",
    currencyCode: "EUR",
    primaryAssetIndex: 2,
    secondaryAssetIndex: 4,
    group: "sofa",
  },
  {
    id: "gid://shopify/Product/7566862745812",
    title: "Toom Modular Lounge Sofa — Warm Sand",
    handle: "toom-modular-warm-sand",
    amount: "2890.0",
    currencyCode: "EUR",
    primaryAssetIndex: 3,
    secondaryAssetIndex: 5,
    group: "sofa",
  },
  {
    id: "gid://shopify/Product/7568753819860",
    title: "Toom Corner Sofa — Stone Beige",
    handle: "toom-corner-stone-beige",
    amount: "3290.0",
    currencyCode: "EUR",
    primaryAssetIndex: 6,
    secondaryAssetIndex: 7,
    group: "sofa",
  },
  {
    id: "gid://shopify/Product/7620417159380",
    title: "Atik Bedside Table — Natural Oak",
    handle: "atik-bedside-table-oak",
    amount: "340.0",
    currencyCode: "EUR",
    primaryAssetIndex: 8,
    secondaryAssetIndex: 9,
    group: "table",
  },
  {
    id: "gid://shopify/Product/7620416340180",
    title: "Atik Side Table — Smoked Oak",
    handle: "atik-side-table-smoked",
    amount: "360.0",
    currencyCode: "EUR",
    primaryAssetIndex: 10,
    secondaryAssetIndex: 11,
    group: "table",
  },
  {
    id: "gid://shopify/Product/7620416504020",
    title: "Teidi Low Shelving Unit — Oak",
    handle: "teidi-low-shelving-oak",
    amount: "620.0",
    currencyCode: "EUR",
    primaryAssetIndex: 12,
    secondaryAssetIndex: 13,
    group: "shelving",
  },
  {
    id: "gid://shopify/Product/7620416930004",
    title: "Teidi Tall Shelving Unit — Oak",
    handle: "teidi-tall-shelving-oak",
    amount: "890.0",
    currencyCode: "EUR",
    primaryAssetIndex: 14,
    secondaryAssetIndex: 15,
    group: "shelving",
  },
  {
    id: "gid://shopify/Product/7620417290452",
    title: "Teidi Modular Wall Shelf — Natural",
    handle: "teidi-wall-shelf-natural",
    amount: "740.0",
    currencyCode: "EUR",
    primaryAssetIndex: 16,
    secondaryAssetIndex: 17,
    group: "shelving",
  },
  {
    id: "gid://shopify/Product/7620417126612",
    title: "Atik Compact Nightstand — Oak",
    handle: "atik-compact-nightstand-oak",
    amount: "310.0",
    currencyCode: "EUR",
    primaryAssetIndex: 18,
    secondaryAssetIndex: 19,
    group: "table",
  },
  {
    id: "gid://shopify/Product/7620431478996",
    title: "Oly Ceramic Table Lamp — Matte Ivory",
    handle: "oly-ceramic-lamp-ivory",
    amount: "220.0",
    currencyCode: "EUR",
    primaryAssetIndex: 20,
    secondaryAssetIndex: 21,
    group: "lighting",
  },
  {
    id: "gid://shopify/Product/7621183865044",
    title: "Ande Lounge Armchair — Cream Bouclé",
    handle: "ande-armchair-boucle",
    amount: "1150.0",
    currencyCode: "EUR",
    primaryAssetIndex: 22,
    secondaryAssetIndex: 23,
    group: "chair",
  },
  {
    id: "gid://shopify/Product/7621187240148",
    title: "Ande Lounge Armchair — Slate Wool",
    handle: "ande-armchair-slate",
    amount: "1190.0",
    currencyCode: "EUR",
    primaryAssetIndex: 24,
    secondaryAssetIndex: 25,
    group: "chair",
  },
  {
    id: "gid://shopify/Product/7620416471252",
    title: "Met Low Coffee Table — Brushed Ash",
    handle: "met-coffee-table-ash",
    amount: "490.0",
    currencyCode: "EUR",
    primaryAssetIndex: 26,
    secondaryAssetIndex: 27,
    group: "table",
  },
  {
    id: "gid://shopify/Product/7620416209108",
    title: "Toom Modular Ottoman — Oatmilk",
    handle: "toom-ottoman-oatmilk",
    amount: "690.0",
    currencyCode: "EUR",
    primaryAssetIndex: 0,
    secondaryAssetIndex: 3,
    group: "sofa",
  },
  {
    id: "gid://shopify/Product/7620416536788",
    title: "Teidi Media Console — Natural Oak",
    handle: "teidi-media-console-oak",
    amount: "1120.0",
    currencyCode: "EUR",
    primaryAssetIndex: 13,
    secondaryAssetIndex: 15,
    group: "shelving",
  },
  {
    id: "gid://shopify/Product/7620416995540",
    title: "Mod Bench — Warm Oak",
    handle: "mod-bench-warm-oak",
    amount: "540.0",
    currencyCode: "EUR",
    primaryAssetIndex: 19,
    secondaryAssetIndex: 21,
    group: "chair",
  },
  {
    id: "gid://shopify/Product/7621090902228",
    title: "Oly Pendant Light — Soft Linen",
    handle: "oly-pendant-soft-linen",
    amount: "280.0",
    currencyCode: "EUR",
    primaryAssetIndex: 23,
    secondaryAssetIndex: 25,
    group: "lighting",
  },
];

const BASE_PRODUCTS: ShopifyProduct[] = CATALOG_SPECS.map((spec) => {
  const primaryImage = makeImageMedia(spec.primaryAssetIndex, spec.title);
  const secondaryImage = makeImageMedia(spec.secondaryAssetIndex, spec.title);
  return {
    id: spec.id,
    title: spec.title,
    handle: spec.handle,
    descriptionHtml: `<p>${spec.title} crafted from FSC-certified timber and high-resilience upholstery.</p>`,
    price: { amount: spec.amount, currencyCode: spec.currencyCode },
    compareAtPrice: { amount: spec.amount, currencyCode: spec.currencyCode },
    media: [primaryImage, secondaryImage],
    primaryImage,
    secondaryImage,
    tags: [spec.group, "nooma"],
    color: [{ name: spec.title.split("—")[1]?.trim() ?? "Natural" }],
  };
});

const PRODUCT_BY_ID = new Map<string, ShopifyProduct>(
  BASE_PRODUCTS.map((p) => [p.id, p])
);

function decodeObjectId(id: string): string {
  if (!id || id.startsWith("gid://shopify/")) {
    return id;
  }
  try {
    return typeof window === "undefined"
      ? Buffer.from(id, "base64").toString("utf-8")
      : window.atob(id);
  } catch {
    return id;
  }
}

function attachRelated(product: ShopifyProduct): ShopifyProduct {
  const spec = CATALOG_SPECS.find((s) => s.id === product.id);
  if (!spec) {
    return product;
  }
  const peers = CATALOG_SPECS.filter((s) => s.group === spec.group)
    .slice(0, 3)
    .map((s) => PRODUCT_BY_ID.get(s.id)!)
    .filter(Boolean);
  return {
    ...product,
    relatedProducts: peers,
  };
}

export async function fetchProducts(query?: string): Promise<ShopifyProduct[]> {
  const q = (query ?? "").trim().toLowerCase();
  const list = q
    ? BASE_PRODUCTS.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q))
      )
    : BASE_PRODUCTS;
  return list.map(attachRelated);
}

export async function fetchProductById(
  id: string
): Promise<ShopifyProduct | null> {
  const decoded = decodeObjectId(id);
  const found =
    PRODUCT_BY_ID.get(decoded) ?? PRODUCT_BY_ID.get(id) ?? BASE_PRODUCTS[0];
  return found ? attachRelated(found) : null;
}

export async function fetchProductsByIds(
  ids: string[],
  options?: { includeRelated?: boolean }
): Promise<ShopifyProduct[]> {
  const seen = new Set<string>();
  const results: ShopifyProduct[] = [];
  for (const rawId of ids) {
    const decoded = decodeObjectId(rawId);
    const found =
      PRODUCT_BY_ID.get(decoded) ??
      PRODUCT_BY_ID.get(rawId) ??
      BASE_PRODUCTS[0];
    if (found && !seen.has(found.id)) {
      seen.add(found.id);
      results.push(options?.includeRelated ? attachRelated(found) : found);
    }
  }
  return results;
}
