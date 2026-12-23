import React, { type ReactNode } from "react";
import {
  renderBox,
  type NoCodeComponentProps,
} from "@lololabs/easyblocks-core";

export interface SiteLayoutProps extends NoCodeComponentProps {
  sections?: ReactNode[];
}

export function SiteLayout({ sections = [] }: SiteLayoutProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#f8f7f4",
        color: "#111318",
      }}
    >
      {sections.map((section, index) => (
        <React.Fragment key={index}>{renderBox(section)}</React.Fragment>
      ))}
    </div>
  );
}
