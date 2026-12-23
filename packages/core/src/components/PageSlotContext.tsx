"use client";

import React, { createContext, useContext } from "react";

const PageSlotContext = createContext<React.ReactNode | undefined>(undefined);

export interface PageSlotProviderProps {
  value: React.ReactNode;
  children: React.ReactNode;
}

export function PageSlotProvider({ value, children }: PageSlotProviderProps) {
  return (
    <PageSlotContext.Provider value={value}>
      {children}
    </PageSlotContext.Provider>
  );
}

export function usePageSlotContent(): React.ReactNode | undefined {
  return useContext(PageSlotContext);
}
