"use client";
import React from "react";
import type { ImageObject } from "@/data/shopify/types";

type ImageComponentProps = Partial<ImageObject> & {
  src: string;
  alt?: string;
  layout?: "fill" | "responsive";
  objectFit?: "cover" | "contain";
  sizes?: string;
  priority?: boolean;
};

export const Image: React.FC<ImageComponentProps> = ({
  layout,
  alt,
  width,
  src,
  height,
  objectFit,
  priority,
}) => {
  const isFill = layout === "fill";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={isFill ? undefined : width}
      height={isFill ? undefined : height}
      alt={alt ?? ""}
      loading={priority ? "eager" : "lazy"}
      style={
        isFill
          ? {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: objectFit ?? "cover",
            }
          : {
              display: "block",
              width: "100%",
              height: "auto",
              objectFit: objectFit ?? "cover",
            }
      }
    />
  );
};
