"use client";

import type { Widget, WidgetComponentProps } from "@lololabs/easyblocks-core";
import { ExternalDataPicker } from "@lololabs/easyblocks-design-system";
import {
  fetchProductById,
  fetchProducts,
  type ShopifyProduct,
} from "@/data/shopify";
import { formatPrice } from "@/data/shopify/formatPrice";

export const PRODUCT_TABLE_WIDGET_ID = "product-table";

export const productTableWidget: Widget = {
  id: PRODUCT_TABLE_WIDGET_ID,
  label: "Catalog Table (Search & Filter)",
};

function matchesPriceBand(product: ShopifyProduct, priceBand: string): boolean {
  if (!priceBand) {
    return true;
  }
  const amount = Number.parseFloat(product.price?.amount ?? "0");
  if (priceBand === "under-500") {
    return amount < 500;
  }
  if (priceBand === "500-1500") {
    return amount >= 500 && amount <= 1500;
  }
  if (priceBand === "over-1500") {
    return amount > 1500;
  }
  return true;
}

export function ProductTablePicker({
  id,
  onChange,
}: WidgetComponentProps<string>) {
  return (
    <ExternalDataPicker<ShopifyProduct>
      value={id}
      onChange={onChange}
      modalTitle="Product Catalog — Search & Filter"
      placeholder="Pick from catalog table..."
      getItemId={(product) => product.id}
      getItemSummary={(product) =>
        `${product.title} (${formatPrice(product.price)})`
      }
      getItemThumbnail={(product) => product.primaryImage?.mediaObject?.src}
      filterFields={{
        category: {
          label: "Category",
          placeholder: "All categories",
          options: [
            { value: "sofa", label: "Sofas" },
            { value: "table", label: "Tables" },
            { value: "shelving", label: "Shelving" },
            { value: "lighting", label: "Lighting" },
            { value: "chair", label: "Chairs & Benches" },
          ],
        },
        priceBand: {
          label: "Price",
          placeholder: "All prices",
          options: [
            { value: "under-500", label: "Under €500" },
            { value: "500-1500", label: "€500 – €1,500" },
            { value: "over-1500", label: "Over €1,500" },
          ],
        },
      }}
      columns={[
        {
          key: "title",
          label: "Product",
          width: "40%",
          render: (product) => (
            <strong style={{ fontWeight: 600 }}>{product.title}</strong>
          ),
        },
        {
          key: "category",
          label: "Category",
          width: "16%",
          render: (product) => (
            <span
              style={{
                display: "inline-block",
                padding: "2px 8px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                background: "#f1f0ea",
                color: "#252525",
              }}
            >
              {product.tags?.[0] ?? "item"}
            </span>
          ),
        },
        {
          key: "price",
          label: "Price",
          width: "16%",
          render: (product) => formatPrice(product.price),
        },
        {
          key: "handle",
          label: "Handle",
          width: "28%",
          render: (product) => (
            <code style={{ fontSize: 11, color: "#525866" }}>
              {product.handle}
            </code>
          ),
        },
      ]}
      fetchList={async ({ query, filters }) => {
        const products = await fetchProducts(query);
        const category = filters.category ?? "";
        const priceBand = filters.priceBand ?? "";

        return products.filter((product) => {
          const matchesCategory =
            !category || Boolean(product.tags?.includes(category));
          return matchesCategory && matchesPriceBand(product, priceBand);
        });
      }}
      getItemById={async (productId) => {
        return await fetchProductById(productId);
      }}
    />
  );
}
