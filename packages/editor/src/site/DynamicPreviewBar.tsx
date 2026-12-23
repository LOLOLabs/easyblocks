import React, { useEffect, useMemo, useState } from "react";
import {
  DynamicCollectionDefinition,
  DynamicCollectionItem,
  PageRecord,
  normalizeRoutePath,
} from "@lololabs/easyblocks-core";
import styled from "styled-components";

export interface DynamicPreviewBarProps {
  page: PageRecord;
  collection?: DynamicCollectionDefinition | null;
  selectedItemId?: string | null;
  onSelectItem: (item: DynamicCollectionItem | null) => void;
  basePath?: string;
}

function joinPreviewPath(
  basePath: string | undefined,
  pattern: string,
  selectedItem: DynamicCollectionItem | null,
  paramName: string
): string {
  const cleanBase = basePath ? normalizeRoutePath(basePath) : "";
  const basePrefix = cleanBase === "/" ? "" : cleanBase;
  const normalizedPattern = normalizeRoutePath(pattern);

  let resolved = normalizedPattern;
  if (selectedItem) {
    const catchAllRegex = new RegExp(`\\[\\.\\.\\.${paramName}\\]`);
    const singleRegex = new RegExp(`\\[${paramName}\\]`);
    if (catchAllRegex.test(resolved)) {
      resolved = resolved.replace(catchAllRegex, selectedItem.slug);
    } else if (singleRegex.test(resolved)) {
      resolved = resolved.replace(singleRegex, selectedItem.slug);
    } else {
      resolved = resolved.replace(/\[(?:\.\.\.)?[^\]]+\]/, selectedItem.slug);
    }
  }

  return `${basePrefix}${resolved}`;
}

const IconTemplate = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="2.25"
      y="2.5"
      width="11.5"
      height="11"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path
      d="M2.25 6.25H13.75M6.25 6.25V13.5"
      stroke="currentColor"
      strokeWidth="1.4"
    />
  </svg>
);

const IconSearch = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M10.5 10.5L13.5 13.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const IconLink = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M6.75 9.25L9.25 6.75M5.5 7L4.25 8.25C3.145 9.355 3.145 11.145 4.25 12.25C5.355 13.355 7.145 13.355 8.25 12.25L9.5 11M10.5 9L11.75 7.75C12.855 6.645 12.855 4.855 11.75 3.75C10.645 2.645 8.855 2.645 7.75 3.75L6.5 5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const BarRoot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 46px;
  padding: 7px 16px;
  background: linear-gradient(180deg, #fffbeb 0%, #fefce8 100%);
  border-bottom: 1px solid #fde68a;
  color: #78350f;
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    sans-serif;
  font-size: 12.5px;
  box-sizing: border-box;
  flex-wrap: wrap;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

const LeftCluster = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 240px;
`;

const TemplateBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: #fef3c7;
  border: 1px solid #fcd34d;
  color: #92400e;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
  white-space: nowrap;
`;

const PromptLabel = styled.span`
  font-size: 12.5px;
  font-weight: 600;
  color: #1e293b;
  white-space: nowrap;
`;

const SelectorGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: 0;
`;

const FilterWrap = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
`;

const FilterIconSlot = styled.span`
  position: absolute;
  left: 8px;
  display: inline-flex;
  color: #94a3b8;
  pointer-events: none;
`;

const FilterInput = styled.input`
  width: 124px;
  height: 30px;
  padding: 0 8px 0 26px;
  border-radius: 7px;
  border: 1px solid #fcd34d;
  background: #ffffff;
  color: #1e293b;
  font-size: 12px;
  outline: none;
  transition: border-color 120ms ease, box-shadow 120ms ease;

  &::placeholder {
    color: #94a3b8;
  }

  &:focus {
    border-color: #d97706;
    box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.14);
  }
`;

const ItemSelect = styled.select`
  min-width: 168px;
  max-width: 260px;
  height: 30px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid #fcd34d;
  background: #ffffff;
  color: #1e293b;
  font-size: 12px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  transition: border-color 120ms ease, box-shadow 120ms ease;

  &:focus {
    border-color: #d97706;
    box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.14);
  }

  &:disabled {
    background: #fef9c3;
    color: #78350f;
    cursor: not-allowed;
  }
`;

const DraftBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  background: #ffedd5;
  border: 1px solid #fdba74;
  color: #9a3412;
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
`;

const RightCluster = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

const ResolvedPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid #fde68a;
  color: #1e293b;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 280px;
  box-shadow: 0 1px 2px rgba(120, 53, 15, 0.05);
`;

const HelperCaption = styled.span`
  font-size: 11.5px;
  color: #78350f;
  white-space: nowrap;
`;

const StatusText = styled.span<{ $error?: boolean }>`
  font-size: 12px;
  color: ${(p) => (p.$error ? "#b91c1c" : "#78350f")};
`;

export function DynamicPreviewBar({
  page,
  collection,
  selectedItemId,
  onSelectItem,
  basePath,
}: DynamicPreviewBarProps) {
  const [items, setItems] = useState<DynamicCollectionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!collection) {
      setItems([]);
      setLoadError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    collection
      .listItems()
      .then((result) => {
        if (!cancelled) {
          setItems(result);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Couldn't load items to preview."
          );
          setItems([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [collection]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
    );
  }, [items, query]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const paramName =
    page.dynamicConfig?.paramName ?? collection?.paramName ?? "slug";
  const resolvedPath = useMemo(
    () => joinPreviewPath(basePath, page.path, selectedItem, paramName),
    [basePath, page.path, selectedItem, paramName]
  );

  const options = useMemo(() => {
    if (
      selectedItem &&
      !filteredItems.some((item) => item.id === selectedItem.id)
    ) {
      return [selectedItem, ...filteredItems];
    }
    return filteredItems;
  }, [filteredItems, selectedItem]);

  const collectionLabel = collection?.label || "items";

  return (
    <BarRoot role="region" aria-label="Template Preview Bar">
      <LeftCluster>
        <TemplateBadge>
          <IconTemplate />
          Template
        </TemplateBadge>

        <PromptLabel>Previewing {collectionLabel} with:</PromptLabel>

        {!collection ? (
          <StatusText>No content group connected yet</StatusText>
        ) : (
          <SelectorGroup>
            <FilterWrap>
              <FilterIconSlot>
                <IconSearch />
              </FilterIconSlot>
              <FilterInput
                type="search"
                aria-label="Filter preview items"
                placeholder="Search..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </FilterWrap>
            <ItemSelect
              aria-label="Preview item"
              disabled={loading || Boolean(loadError)}
              value={selectedItemId ?? ""}
              onChange={(e) => {
                const id = e.target.value;
                if (!id) {
                  onSelectItem(null);
                  return;
                }
                const found = items.find((item) => item.id === id) ?? null;
                onSelectItem(found);
              }}
            >
              <option value="">
                {loading
                  ? "Loading items..."
                  : options.length === 0
                  ? "No matching items"
                  : "Choose an item..."}
              </option>
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </ItemSelect>
            {selectedItem?.published === false && (
              <DraftBadge>Draft</DraftBadge>
            )}
            {loadError && <StatusText $error>{loadError}</StatusText>}
          </SelectorGroup>
        )}
      </LeftCluster>

      <RightCluster>
        <ResolvedPill title={resolvedPath} data-testid="dynamic-preview-path">
          <IconLink />
          {resolvedPath}
        </ResolvedPill>
        <HelperCaption>
          Changes here update every page in this group
        </HelperCaption>
      </RightCluster>
    </BarRoot>
  );
}
