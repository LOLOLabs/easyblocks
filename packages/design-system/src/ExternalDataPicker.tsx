import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import styled from "styled-components";
import lodash from "lodash";
import { ButtonGhost } from "./buttons";
import { Colors } from "./colors";
import { Fonts } from "./fonts";
import { Icons } from "./icons";
import { InputRaw } from "./Input";
import { Loader } from "./Loader";
import { Modal } from "./modals/Modal";
import { ThumbnailButton } from "./ThumbnailButton";

const { debounce } = lodash;

export interface ExternalDataPickerColumn<
  T extends Record<string, any> = Record<string, any>
> {
  key: string;
  label: string;
  width?: string;
  render?: (item: T) => React.ReactNode;
}

export type ExternalDataPickerFilterOption =
  | string
  | { value: string; label: string };

export interface ExternalDataPickerFilterField {
  label?: string;
  placeholder?: string;
  options: ExternalDataPickerFilterOption[];
}

export interface ExternalDataPickerProps<
  T extends Record<string, any> = Record<string, any>
> {
  value: string | null;
  onChange: (id: string | null) => void;
  fetchList: (params: {
    query: string;
    filters: Record<string, string>;
  }) => Promise<T[]>;
  getItemById: (id: string) => Promise<T | null>;
  getItemId?: (item: T) => string;
  getItemSummary?: (item: T) => string;
  getItemThumbnail?: (item: T) => string | undefined;
  columns?: ExternalDataPickerColumn<T>[];
  filterFields?: Record<string, ExternalDataPickerFilterField>;
  initialFilters?: Record<string, string>;
  initialQuery?: string;
  showSearch?: boolean;
  placeholder?: string;
  modalTitle?: string;
  emptyMessage?: string;
}

type FetchState<T> =
  | { status: "idle"; items: T[]; error: null }
  | { status: "loading"; items: T[]; error: null }
  | { status: "success"; items: T[]; error: null }
  | { status: "error"; items: T[]; error: string };

function defaultGetItemId<T extends Record<string, any>>(item: T): string {
  return String(item.id ?? "");
}

function defaultGetItemSummary<T extends Record<string, any>>(
  item: T,
  getItemId: (item: T) => string
): string {
  const candidate = item.title ?? item.name ?? item.label;
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate;
  }
  return getItemId(item);
}

function inferColumns<T extends Record<string, any>>(
  items: T[]
): ExternalDataPickerColumn<T>[] {
  const first = items[0];
  if (!first) {
    return [];
  }

  const keys = Object.keys(first).filter((key) => {
    const val = first[key];
    return typeof val === "string" || typeof val === "number";
  });

  const nonIdKeys = keys.filter((key) => key !== "id");
  const chosen = nonIdKeys.length > 0 ? nonIdKeys : keys;

  return chosen.slice(0, 6).map((key) => ({
    key,
    label: key
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]+/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase())
      .trim(),
  }));
}

export function ExternalDataPicker<
  T extends Record<string, any> = Record<string, any>
>({
  value,
  onChange,
  fetchList,
  getItemById,
  getItemId = defaultGetItemId,
  getItemSummary,
  getItemThumbnail,
  columns,
  filterFields,
  initialFilters,
  initialQuery = "",
  showSearch = true,
  placeholder = "Select external data...",
  modalTitle = "Select data",
  emptyMessage = "No matching records found",
}: ExternalDataPickerProps<T>) {
  const itemCacheRef = useRef<Map<string, T>>(new Map());
  const [selectedItem, setSelectedItem] = useState<T | null>(() =>
    value ? itemCacheRef.current.get(value) ?? null : null
  );
  const [selectedState, setSelectedState] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [isOpen, setIsOpen] = useState(false);

  const getItemIdRef = useRef(getItemId);
  getItemIdRef.current = getItemId;
  const getItemByIdRef = useRef(getItemById);
  getItemByIdRef.current = getItemById;

  const resolveSummary = useCallback(
    (item: T) =>
      getItemSummary
        ? getItemSummary(item)
        : defaultGetItemSummary(item, getItemIdRef.current),
    [getItemSummary]
  );

  useEffect(() => {
    if (!value) {
      setSelectedItem(null);
      setSelectedState("idle");
      return;
    }

    const cached = itemCacheRef.current.get(value);
    if (cached) {
      setSelectedItem(cached);
      setSelectedState("idle");
      return;
    }

    let cancelled = false;
    setSelectedState("loading");

    getItemByIdRef
      .current(value)
      .then((item) => {
        if (cancelled) {
          return;
        }
        if (item) {
          itemCacheRef.current.set(value, item);
          setSelectedItem(item);
          setSelectedState("idle");
        } else {
          setSelectedItem(null);
          setSelectedState("error");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSelectedItem(null);
          setSelectedState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [value]);

  const handleSelectItem = useCallback(
    (item: T) => {
      const id = getItemIdRef.current(item);
      itemCacheRef.current.set(id, item);
      setSelectedItem(item);
      setSelectedState("idle");
      onChange(id);
      setIsOpen(false);
    },
    [onChange]
  );

  const selectedThumbnail =
    selectedItem && getItemThumbnail
      ? getItemThumbnail(selectedItem)
      : undefined;

  return (
    <PickerRoot>
      {selectedState === "error" && value && (
        <ErrorNote>Couldn&apos;t load record: {value}</ErrorNote>
      )}

      <TriggerRow>
        <ThumbnailButton
          thumbnail={
            selectedThumbnail
              ? { type: "image", src: selectedThumbnail }
              : undefined
          }
          label={
            selectedState === "loading"
              ? "Loading..."
              : selectedItem
              ? resolveSummary(selectedItem)
              : placeholder
          }
          onClick={() => setIsOpen(true)}
        />

        {value && (
          <ButtonGhost
            icon={Icons.Remove}
            hideLabel
            aria-label="Clear selection"
            onClick={() => {
              setSelectedItem(null);
              setSelectedState("idle");
              onChange(null);
            }}
          >
            Clear
          </ButtonGhost>
        )}
      </TriggerRow>

      {isOpen && (
        <ExternalDataPickerModal
          title={modalTitle}
          value={value}
          fetchList={fetchList}
          getItemId={getItemId}
          getItemThumbnail={getItemThumbnail}
          columns={columns}
          filterFields={filterFields}
          initialFilters={initialFilters}
          initialQuery={initialQuery}
          showSearch={showSearch}
          emptyMessage={emptyMessage}
          onClose={() => setIsOpen(false)}
          onSelect={(item) => handleSelectItem(item)}
          onCacheItems={(items) => {
            items.forEach((item) => {
              const id = getItemIdRef.current(item);
              if (id) {
                itemCacheRef.current.set(id, item);
              }
            });
          }}
        />
      )}
    </PickerRoot>
  );
}

interface ExternalDataPickerModalProps<T extends Record<string, any>> {
  title: string;
  value: string | null;
  fetchList: ExternalDataPickerProps<T>["fetchList"];
  getItemId: (item: T) => string;
  getItemThumbnail?: (item: T) => string | undefined;
  columns?: ExternalDataPickerColumn<T>[];
  filterFields?: Record<string, ExternalDataPickerFilterField>;
  initialFilters?: Record<string, string>;
  initialQuery: string;
  showSearch: boolean;
  emptyMessage: string;
  onClose: () => void;
  onSelect: (item: T) => void;
  onCacheItems: (items: T[]) => void;
}

function ExternalDataPickerModal<T extends Record<string, any>>({
  title,
  value,
  fetchList,
  getItemId,
  getItemThumbnail,
  columns,
  filterFields,
  initialFilters,
  initialQuery,
  showSearch,
  emptyMessage,
  onClose,
  onSelect,
  onCacheItems,
}: ExternalDataPickerModalProps<T>) {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<Record<string, string>>(() => ({
    ...(initialFilters ?? {}),
  }));
  const [fetchState, setFetchState] = useState<FetchState<T>>({
    status: "idle",
    items: [],
    error: null,
  });

  const fetchListRef = useRef(fetchList);
  fetchListRef.current = fetchList;
  const onCacheItemsRef = useRef(onCacheItems);
  onCacheItemsRef.current = onCacheItems;
  const requestIdRef = useRef(0);

  const runFetch = useMemo(
    () =>
      debounce((nextQuery: string, nextFilters: Record<string, string>) => {
        const reqId = ++requestIdRef.current;
        setFetchState((prev) => ({
          status: "loading",
          items: prev.items,
          error: null,
        }));

        fetchListRef
          .current({ query: nextQuery, filters: nextFilters })
          .then((items) => {
            if (reqId !== requestIdRef.current) {
              return;
            }
            const safeItems = Array.isArray(items) ? items : [];
            onCacheItemsRef.current(safeItems);
            setFetchState({
              status: "success",
              items: safeItems,
              error: null,
            });
          })
          .catch((err) => {
            if (reqId !== requestIdRef.current) {
              return;
            }
            setFetchState({
              status: "error",
              items: [],
              error:
                err instanceof Error ? err.message : "Failed to fetch records",
            });
          });
      }, 220),
    []
  );

  useEffect(() => {
    runFetch(query, filters);
    return () => {
      runFetch.cancel();
    };
  }, [query, filters, runFetch]);

  const resolvedColumns = useMemo(
    () =>
      columns && columns.length > 0 ? columns : inferColumns(fetchState.items),
    [columns, fetchState.items]
  );

  const filterEntries = filterFields ? Object.entries(filterFields) : [];
  const hasActiveFilters =
    query.trim().length > 0 ||
    Object.values(filters).some((val) => val !== undefined && val !== "");

  return (
    <Modal
      mode="center-huge"
      isOpen
      title={title}
      headerLine
      noPadding
      onRequestClose={onClose}
    >
      <ModalInner>
        <Toolbar>
          {showSearch && (
            <SearchBox>
              <InputRaw
                value={query}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setQuery(e.target.value)
                }
                placeholder="Search records..."
                aria-label="Search records"
              />
            </SearchBox>
          )}

          {filterEntries.map(([fieldKey, fieldDef]) => (
            <FilterGroup key={fieldKey}>
              {fieldDef.label && <FilterLabel>{fieldDef.label}</FilterLabel>}
              <FilterSelect
                value={filters[fieldKey] ?? ""}
                aria-label={fieldDef.label ?? fieldKey}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setFilters((prev) => ({
                    ...prev,
                    [fieldKey]: nextVal,
                  }));
                }}
              >
                <option value="">{fieldDef.placeholder ?? "All"}</option>
                {fieldDef.options.map((opt) => {
                  const optValue = typeof opt === "string" ? opt : opt.value;
                  const optLabel = typeof opt === "string" ? opt : opt.label;
                  return (
                    <option key={optValue} value={optValue}>
                      {optLabel}
                    </option>
                  );
                })}
              </FilterSelect>
            </FilterGroup>
          ))}

          <ToolbarMeta>
            {hasActiveFilters && (
              <ResetButton
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilters({});
                }}
              >
                Reset
              </ResetButton>
            )}
            <ResultCount>
              {fetchState.status === "loading" ? (
                <InlineLoading>
                  <Loader />
                  <span>Loading…</span>
                </InlineLoading>
              ) : (
                `${fetchState.items.length} ${
                  fetchState.items.length === 1 ? "result" : "results"
                }`
              )}
            </ResultCount>
          </ToolbarMeta>
        </Toolbar>

        <TableScroll>
          {fetchState.status === "error" ? (
            <EmptyState>{fetchState.error}</EmptyState>
          ) : fetchState.items.length === 0 ? (
            <EmptyState>
              {fetchState.status === "loading"
                ? "Loading external data..."
                : emptyMessage}
            </EmptyState>
          ) : (
            <DataTable>
              <thead>
                <tr>
                  {getItemThumbnail && <Th $width="56px">Preview</Th>}
                  {resolvedColumns.map((col) => (
                    <Th key={col.key} $width={col.width}>
                      {col.label}
                    </Th>
                  ))}
                  <Th $width="90px" />
                </tr>
              </thead>
              <tbody>
                {fetchState.items.map((item, idx) => {
                  const itemId = getItemId(item) || String(idx);
                  const isSelected = value !== null && value === itemId;
                  const thumb = getItemThumbnail?.(item);

                  return (
                    <Tr
                      key={itemId}
                      $isSelected={isSelected}
                      onClick={() => onSelect(item)}
                    >
                      {getItemThumbnail && (
                        <Td>
                          {thumb ? (
                            <ThumbImg src={thumb} alt="" />
                          ) : (
                            <ThumbPlaceholder />
                          )}
                        </Td>
                      )}
                      {resolvedColumns.map((col) => (
                        <Td key={col.key}>
                          {col.render
                            ? col.render(item)
                            : formatCellValue(item[col.key])}
                        </Td>
                      ))}
                      <Td>
                        <PickBadge $isSelected={isSelected}>
                          {isSelected ? "Selected" : "Select"}
                        </PickBadge>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </DataTable>
          )}
        </TableScroll>
      </ModalInner>
    </Modal>
  );
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) {
    return "—";
  }
  if (typeof val === "string" || typeof val === "number") {
    return String(val);
  }
  if (typeof val === "boolean") {
    return val ? "Yes" : "No";
  }
  return String(val);
}

const PickerRoot = styled.div`
  width: 100%;
`;

const TriggerRow = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 4px;
  width: 100%;
`;

const ErrorNote = styled.div`
  ${Fonts.body};
  color: ${Colors.red};
  font-size: 11px;
  white-space: normal;
  margin-bottom: 4px;
`;

const ModalInner = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: #ffffff;
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid ${Colors.black10};
  background: #fafafa;
`;

const SearchBox = styled.div`
  flex: 1 1 220px;
  min-width: 180px;
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  background: #ffffff;
  border: 1px solid ${Colors.black10};
  border-radius: 4px;

  &:focus-within {
    border-color: ${Colors.blue50};
    box-shadow: 0 0 0 2px rgba(34, 150, 254, 0.14);
  }
`;

const FilterGroup = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const FilterLabel = styled.span`
  ${Fonts.label};
  font-size: 11px;
  color: ${Colors.black40};
  white-space: nowrap;
`;

const FilterSelect = styled.select`
  ${Fonts.body};
  height: 32px;
  padding: 0 8px;
  border: 1px solid ${Colors.black10};
  border-radius: 4px;
  background: #ffffff;
  color: #111318;
  cursor: pointer;

  &:focus {
    outline: none;
    border-color: ${Colors.blue50};
  }
`;

const ToolbarMeta = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
`;

const ResetButton = styled.button`
  ${Fonts.body};
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid ${Colors.black10};
  background: #ffffff;
  color: #111318;
  cursor: pointer;

  &:hover {
    background: ${Colors.black5};
  }
`;

const ResultCount = styled.span`
  ${Fonts.body};
  font-size: 11px;
  color: ${Colors.black40};
  white-space: nowrap;
`;

const InlineLoading = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const TableScroll = styled.div`
  flex: 1 1 auto;
  overflow: auto;
  min-height: 220px;
`;

const DataTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
`;

const Th = styled.th<{ $width?: string }>`
  position: sticky;
  top: 0;
  z-index: 1;
  width: ${(p) => p.$width ?? "auto"};
  padding: 10px 14px;
  background: #f5f5f5;
  border-bottom: 1px solid ${Colors.black10};
  ${Fonts.label};
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: ${Colors.black40};
  white-space: nowrap;
`;

const Tr = styled.tr<{ $isSelected: boolean }>`
  background: ${(p) => (p.$isSelected ? "rgba(34, 150, 254, 0.08)" : "#fff")};
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background 120ms ease;

  &:hover {
    background: ${(p) =>
      p.$isSelected ? "rgba(34, 150, 254, 0.14)" : "#f8fafc"};
  }
`;

const Td = styled.td`
  padding: 10px 14px;
  ${Fonts.body};
  color: #111318;
  vertical-align: middle;
  white-space: normal;
`;

const ThumbImg = styled.img`
  width: 38px;
  height: 38px;
  border-radius: 4px;
  object-fit: cover;
  display: block;
  border: 1px solid ${Colors.black10};
  background: #f5f5f5;
`;

const ThumbPlaceholder = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 4px;
  background: ${Colors.black5};
  border: 1px solid ${Colors.black10};
`;

const PickBadge = styled.span<{ $isSelected: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: 4px;
  ${Fonts.label};
  font-size: 11px;
  background: ${(p) => (p.$isSelected ? Colors.blue50 : Colors.black5)};
  color: ${(p) => (p.$isSelected ? "#ffffff" : "#111318")};
`;

const EmptyState = styled.div`
  display: grid;
  place-items: center;
  min-height: 220px;
  padding: 24px;
  ${Fonts.body};
  color: ${Colors.black40};
  white-space: normal;
  text-align: center;
`;
