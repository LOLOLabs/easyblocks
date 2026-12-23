"use client";

import type { ComponentType } from "react";
import { createMyCustomFetch } from "./myCustomFetch";
import { mockImageWidget } from "./externalData/mockMedia/mockImageWidget";
import { MockImagePicker } from "./externalData/mockMedia/MockImagePicker";
import { mockVideoWidget } from "./externalData/mockMedia/mockVideoWidget";
import { MockVideoPicker } from "./externalData/mockMedia/MockVideoPicker";
import {
  PexelsImagePicker,
  pexelsImageWidget,
} from "./externalData/pexels/pexelsImageWidget";
import {
  PexelsVideoPicker,
  pexelsVideoWidget,
} from "./externalData/pexels/pexelsVideoWidget";
import {
  ProductPicker,
  productWidget,
} from "./externalData/product/productWidget";
import {
  ProductTablePicker,
  productTableWidget,
} from "./externalData/product/productTableWidget";
import { PostPicker, postWidget } from "./externalData/post/postWidget";
import { UrlWidget } from "./types/UrlWidget";

export const easyblocksWidgets: Record<string, ComponentType<any>> = {
  [mockImageWidget.id]: MockImagePicker,
  [mockVideoWidget.id]: MockVideoPicker,
  [productWidget.id]: ProductPicker,
  [productTableWidget.id]: ProductTablePicker,
  [postWidget.id]: PostPicker,
  [pexelsImageWidget.id]: PexelsImagePicker,
  [pexelsVideoWidget.id]: PexelsVideoPicker,
  url: UrlWidget,
};

export const myCustomFetch = createMyCustomFetch();
