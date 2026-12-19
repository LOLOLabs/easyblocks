"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";

const StudioWorkspace = dynamic(
  () =>
    import("@/components/StudioWorkspace").then((mod) => mod.StudioWorkspace),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "monospace",
          background: "#eef2f6",
          color: "#334155",
        }}
      >
        Booting LOLOLabs Easyblocks Studio…
      </div>
    ),
  }
);

export default function StudioPage() {
  return (
    <Suspense fallback={null}>
      <StudioWorkspace />
    </Suspense>
  );
}
