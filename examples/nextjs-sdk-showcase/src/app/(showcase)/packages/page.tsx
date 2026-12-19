"use client";

import dynamic from "next/dynamic";

const PackagesLabClient = dynamic(
  () =>
    import("@/components/PackagesLabClient").then(
      (mod) => mod.PackagesLabClient
    ),
  { ssr: false }
);

export default function PackagesPage() {
  return <PackagesLabClient />;
}
