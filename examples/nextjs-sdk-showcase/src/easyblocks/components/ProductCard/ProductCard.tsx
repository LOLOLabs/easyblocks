"use client";
import Link from "next/link";
import { Media } from "./Media/Media";
import type { ShopifyProduct } from "@/data/shopify";
import { formatPrice } from "@/data/shopify/formatPrice";

const ProductCard = (props: {
  withBackdrop: boolean;
  relatedProductsMode: string;
  product: ShopifyProduct;
}) => {
  const { withBackdrop, relatedProductsMode, product } = props;

  return (
    <div style={{ paddingBottom: 24 }} key={product.id}>
      <Link
        href={"/products/" + product.handle}
        prefetch={false}
        onClick={(e) => e.preventDefault()}
        style={{ color: "inherit", textDecoration: "none", display: "block" }}
      >
        {product.primaryImage && (
          <div
            style={{
              position: "relative",
              paddingBottom: "70%",
              background: withBackdrop ? "#f1f0ea" : undefined,
              overflow: "hidden",
            }}
          >
            <Media
              media={product.primaryImage}
              layout="fill"
              sizes="(min-width: 1300px) 33.3333vw, (min-width: 740px) 50vw, 100vw"
            />
          </div>
        )}

        <div
          style={{
            textAlign: "center",
            padding: "20px 20px 0",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontFamily: '"test-soehne-mono", ui-monospace, monospace',
              fontSize: 13,
              fontWeight: 400,
              lineHeight: 1.4,
            }}
          >
            {product.title}
          </h2>
          {product.price && (
            <p
              style={{
                margin: "4px 0 0",
                fontFamily: '"test-national-2", Inter, sans-serif',
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              {formatPrice(product.price)}
            </p>
          )}

          {relatedProductsMode !== "disabled" &&
            product.relatedProducts &&
            product.relatedProducts.length > 1 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 4,
                  marginTop: 8,
                  justifyContent: "center",
                  position: "relative",
                }}
              >
                {product.relatedProducts.map((relatedProduct, i) => {
                  if (!relatedProduct.primaryImage) {
                    return null;
                  }

                  const isActive = product.handle === relatedProduct.handle;

                  return (
                    <div
                      key={i}
                      style={{
                        width: 40,
                        height: 40,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 4,
                        border: isActive
                          ? "1px solid #252525"
                          : "1px solid transparent",
                        borderRadius: 6,
                        overflow: "hidden",
                      }}
                    >
                      <Media media={relatedProduct.primaryImage} sizes="80px" />
                    </div>
                  );
                })}
              </div>
            )}
        </div>
      </Link>
    </div>
  );
};

export { ProductCard };
