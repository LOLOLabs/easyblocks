"use client";

import { Suspense } from "react";
import { PreviewClient } from "@/components/PreviewClient";

export default function PreviewPage() {
  return (
    <Suspense fallback={null}>
      <PreviewClient />
    </Suspense>
  );
}
