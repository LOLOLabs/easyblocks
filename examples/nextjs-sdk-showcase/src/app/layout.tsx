import type { Metadata } from "next";
import "./fonts.css";

export const metadata: Metadata = {
  title: "LOLOLabs Easyblocks SDK · Next.js 15 & React 19 Showcase",
  description:
    "Interactive Next.js App Router showcase demonstrating @lololabs/easyblocks-core, @lololabs/easyblocks-canvas, and @lololabs/easyblocks-editor versus upstream Swell Easyblocks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body style={{ margin: 0, padding: 0 }} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
