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

const BarRoot = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 36px;
  padding: 5px 12px;
  background: #fafafa;
  border-bottom: 1px solid #e4e4e7;
  color: #18181b;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  font-size: 12px;
  line-height: 1.3;
  box-sizing: border-box;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

const Badge = styled.span`
  padding: 2px 6px;
  border-radius: 4px;
  background: #f4f4f5;
  border: 1px solid #e4e4e7;
  color: #52525b;
  font-size: 10.5px;
  font-weight: 500;
  white-space: nowrap;
`;

const LabelText = styled.span`
  font-size: 11.5px;
  font-weight: 500;
  color: #52525b;
  white-space: nowrap;
`;

const ControlsGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 180px;
`;

const FilterInput = styled.input`
  width: 120px;
  height: 24px;
  padding: 0 7px;
  border: 1px solid #e4e4e7;
  border-radius: 5px;
  background: #ffffff;
  color: #18181b;
  font-size: 11.5px;
  outline: none;

  &::placeholder {
    color: #a1a1aa;
  }

  &:focus {
    border-color: #a1a1aa;
  }
`;

const SelectInput = styled.select`
  min-width: 160px;
  max-width: 240px;
  height: 24px;
  padding: 0 6px;
  border: 1px solid #d4d4d8;
  border-radius: 5px;
  background: #ffffff;
  color: #18181b;
  font-size: 11.5px;
  outline: none;

  &:focus {
    border-color: #18181b;
  }
`;

const PathPill = styled.span`
  padding: 2px 7px;
  border-radius: 4px;
  background: #f4f4f5;
  color: #3f3f46;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const DraftTag = styled.span`
  padding: 1px 5px;
  border-radius: 4px;
  background: #f4f4f5;
  border: 1px solid #e4e4e7;
  color: #71717a;
  font-size: 10px;
  font-weight: 500;
`;

function resolvePreviewPath(
  pattern: string,
  paramName: string | undefined,
  slug: string | undefined,
  basePath?: string
): string {
  const normalizedBase =
    basePath && basePath.trim() && basePath.trim() !== "/"
      ? normalizeRoutePath(basePath)
      : "";
  const normalizedPattern = normalizeRoutePath(pattern);
  if (!slug) {
    return `${normalizedBase}${normalizedPattern}`;
  }
  let resolved = normalizedPattern;
  if (paramName) {
    resolved = resolved
      .replace(`[...${paramName}]`, slug)
      .replace(`[${paramName}]`, slug);
  } else {
    resolved = resolved.replace(/\[\.\.\.[^\]]+\]|\[[^\]]+\]/, slug);
  }
  return `${normalizedBase}${normalizeRoutePath(resolved)}`;
}

export function DynamicPreviewBar({
  page,
  collection,
  selectedItemId,
  onSelectItem,
  basePath,
}: DynamicPreviewBarProps) {
  const [items, setItems] = useState<DynamicCollectionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!collection) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    collection
      .listItems()
      .then((result) => {
        if (!cancelled) {
          setItems(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load items."
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [collection]);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return items;
    }
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.slug.toLowerCase().includes(trimmed)
    );
  }, [items, query]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const collectionLabel =
    collection?.label ?? page.dynamicConfig?.collectionId ?? "Items";
  const resolvedPath = resolvePreviewPath(
    page.path,
    page.dynamicConfig?.paramName ?? collection?.paramName,
    selectedItem?.slug,
    basePath
  );

  return (
    <BarRoot
      role="region"
      aria-label="Dynamic page preview bar"
      data-testid="dynamic-preview-bar"
    >
      <Badge>Dynamic</Badge>
      <LabelText>{collectionLabel}</LabelText>

      {collection ? (
        <ControlsGroup>
          <FilterInput
            type="search"
            aria-label="Filter preview items"
            placeholder="Filter…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <SelectInput
            aria-label="Preview item"
            value={selectedItemId ?? ""}
            disabled={loading}
            onChange={(e) => {
              const nextId = e.target.value;
              if (!nextId) {
                onSelectItem(null);
                return;
              }
              const found = items.find((item) => item.id === nextId) ?? null;
              onSelectItem(found);
            }}
          >
            <option value="">
              {loading
                ? "Loading…"
                : filteredItems.length === 0
                ? "No items"
                : "Select item…"}
            </option>
            {filteredItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </SelectInput>
          {selectedItem && selectedItem.published === false ? (
            <DraftTag>Draft</DraftTag>
          ) : null}
        </ControlsGroup>
      ) : (
        <LabelText style={{ color: "#a1a1aa" }}>No collection bound</LabelText>
      )}

      {error ? (
        <span role="alert" style={{ color: "#b91c1c", fontSize: 11 }}>
          {error}
        </span>
      ) : (
        <PathPill data-testid="dynamic-preview-path" title={resolvedPath}>
          {resolvedPath}
        </PathPill>
      )}
    </BarRoot>
  );
}
