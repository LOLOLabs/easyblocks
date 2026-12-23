"use client";

import React, { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { easyblocksGetCssText } from "@lololabs/easyblocks-core";

export function EasyblocksStyleRegistry() {
  const hasInsertedRef = useRef(false);

  useServerInsertedHTML(() => {
    if (hasInsertedRef.current) {
      return null;
    }

    const cssText = easyblocksGetCssText();
    if (!cssText) {
      return null;
    }

    hasInsertedRef.current = true;

    return (
      <style id="stitches" dangerouslySetInnerHTML={{ __html: cssText }} />
    );
  });

  return null;
}
