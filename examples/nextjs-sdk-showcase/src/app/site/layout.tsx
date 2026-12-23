import type { ReactNode } from "react";
import { EasyblocksStyleRegistry } from "@/components/EasyblocksStyleRegistry";

export default function SiteRootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <EasyblocksStyleRegistry />
      {children}
    </>
  );
}
