"use client";

import { createStitches } from "@stitches/core";
import React, { createContext, ReactNode, useContext, useRef } from "react";
import { easyblocksStitchesInstances } from "./ssr";
import { CompilationMetadata } from "../types";

const EasyblocksMetadataContext = createContext<
  (CompilationMetadata & { stitches: any }) | undefined
>(undefined);

type EasyblocksMetadataProviderProps = {
  children: ReactNode;
  meta: CompilationMetadata;
};

function getMetaFingerprint(meta: CompilationMetadata): string {
  const vars = meta?.vars;
  if (!vars) return "";

  const locale = vars.locale ?? "";
  const devices = Array.isArray(vars.devices)
    ? vars.devices
        .map(
          (d: any) =>
            `${d.id ?? ""}:${d.w ?? ""}:${d.minW ?? ""}:${d.maxW ?? ""}`
        )
        .join(",")
    : "";

  const defs = vars.definitions;
  const defsKey = defs
    ? [
        (defs.components || [])
          .map(
            (d: any) =>
              `${d.id}:${Array.isArray(d.schema) ? d.schema.length : 0}`
          )
          .join(","),
        (defs.actions || []).map((d: any) => d.id ?? "").join(","),
        (defs.links || []).map((d: any) => d.id ?? "").join(","),
        (defs.textModifiers || []).map((d: any) => d.id ?? "").join(","),
      ].join("|")
    : "";

  let extraKey = "";
  const varKeys = Object.keys(vars);
  for (let i = 0; i < varKeys.length; i++) {
    const k = varKeys[i];
    if (k === "devices" || k === "locale" || k === "definitions") continue;
    const v = vars[k];
    const summary =
      v === null || typeof v !== "object"
        ? String(v)
        : (() => {
            try {
              return JSON.stringify(v);
            } catch {
              return Object.prototype.toString.call(v);
            }
          })();
    extraKey += `;${k}=${summary}`;
  }

  return `${locale}|${devices}|${defsKey}${extraKey}`;
}

const EasyblocksMetadataProvider: React.FC<EasyblocksMetadataProviderProps> = ({
  meta,
  children,
}) => {
  // Let's load stitches instance
  if (easyblocksStitchesInstances.length === 0) {
    easyblocksStitchesInstances.push(createStitches({}));
  }

  const valueRef = useRef<(CompilationMetadata & { stitches: any }) | null>(
    null
  );
  const prevMetaRef = useRef<CompilationMetadata | null>(null);
  const prevKeyRef = useRef<string | null>(null);

  if (!valueRef.current || prevMetaRef.current !== meta) {
    const nextKey = getMetaFingerprint(meta);
    prevMetaRef.current = meta;
    if (!valueRef.current || prevKeyRef.current !== nextKey) {
      prevKeyRef.current = nextKey;
      valueRef.current = {
        ...meta,
        stitches: easyblocksStitchesInstances[0],
      };
    }
  }

  return (
    <EasyblocksMetadataContext.Provider value={valueRef.current}>
      {children}
    </EasyblocksMetadataContext.Provider>
  );
};

function useEasyblocksMetadata() {
  const context = useContext(EasyblocksMetadataContext);

  if (!context) {
    throw new Error(
      "useEasyblocksMetadata must be used within a EasyblocksMetadataProvider"
    );
  }

  return context;
}

export { EasyblocksMetadataProvider, useEasyblocksMetadata };
