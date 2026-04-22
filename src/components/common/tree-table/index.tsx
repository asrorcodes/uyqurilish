import {
  GripVertical,
  ChevronRight,
  ChevronDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { useState, useRef, useEffect, useMemo } from "react";
import React from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";

import type { DataTableConfig } from "./types";

type DataTableProps<
  T extends { id: number | string; isFavorite?: boolean; children?: T[] },
> = {
  data: T[];
  config: DataTableConfig<T>;
  selectedRows?: (number | string)[];
  onToggleFavorite?: (id: number | string) => void;
  onCellEdit?: (id: number | string, field: keyof T, value: any) => void;
  onExpand?: (id: number | string) => Promise<void> | void; // FIXED: Allow Promise<void>
  modifiedRows?: (number | string)[];
  className?: string;
  getChildRows?: (parentRow: T) => T[];
  childRowLabel?: string;
  startIndex?: number;
  storageKey?: string;
  visibleColumns?: string[];
  columnOrder?: string[];
  onVisibleColumnsChange?: (visible: string[]) => void;
  onColumnOrderChange?: (order: string[]) => void;
  currentSorts?: Array<{ field: string; direction: "asc" | "desc" }>;
  fullWidth?: boolean;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  /** Vertikal scroll balandligi — berilsa sarlavha (thead) scroll paytida qotib turadi */
  scrollHeight?: number | string;
  /** Scroll ichidagi pastki kontent (masalan infinite scroll trigger) */
  footer?: React.ReactNode;
  /**
   * Katta ro‘yxat: brauzer off-screen qatorlarni kechiktiradi (content-visibility).
   * To‘liq virtualizatsiya emas — kengaytirilgan qatorlar bilan ham ishlaydi.
   */
  optimizeOffscreenRows?: boolean;
};
function findRowById<T extends { id: number | string; children?: T[] }>(
  data: T[],
  id: number | string,
): T | undefined {
  for (const item of data) {
    if (item.id === id) return item;
    if (item.children) {
      const found = findRowById(item.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

export function DataTree<
  T extends {
    id: number | string;
    isFavorite?: boolean;
    children?: T[];
    isResource?: boolean;
  },
>({
  data,
  config,
  selectedRows = [],
  onCellEdit,
  onExpand,
  modifiedRows = [],
  startIndex: externalStartIndex,
  storageKey = "datatree-widths",
  visibleColumns: externalVisibleColumns,
  columnOrder: externalColumnOrder,
  onVisibleColumnsChange: _onVisibleColumnsChange,
  onColumnOrderChange: _onColumnOrderChange,
  currentSorts = [],
  fullWidth = false,
  onRowClick,
  loading = false,
  scrollHeight,
  footer,
  optimizeOffscreenRows = false,
}: DataTableProps<T>) {
  // Sidebar holatini aniqlash (agar SidebarProvider ichida bo'lsa)
  let sidebarState: "expanded" | "collapsed" = "expanded";
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const sidebar = useSidebar();
    sidebarState = sidebar.state;
  } catch {
    // useSidebar hook'i mavjud bo'lmasa (SidebarProvider ichida emas), default expanded
    sidebarState = "expanded";
  }

  const [currentPage] = useState(1); // setCurrentPage is not used (pagination is disabled)
  const [editingCell, setEditingCell] = useState<{
    rowId: number | string;
    field: keyof T;
  } | null>(null);
  const [expandedRows, setExpandedRows] = useState<(number | string)[]>([]);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1920,
  );
  const tableRef = useRef<HTMLTableElement>(null);

  // Column visibility and order state
  const [internalVisibleColumns, setInternalVisibleColumns] = useState<
    string[]
  >([]);
  const [internalColumnOrder, setInternalColumnOrder] = useState<string[]>([]);

  // Use external state if provided, otherwise use internal state
  const visibleColumns = externalVisibleColumns ?? internalVisibleColumns;
  const columnOrder = externalColumnOrder ?? internalColumnOrder;
  const resizingRef = useRef<{
    columnId: string;
    startX: number;
    startWidth: number;
    currentWidth?: number;
  } | null>(null);

  const {
    columns,
    actions = [],
    enablePagination = true,
    itemsPerPage = 10,
    emptyMessage = "Маълумот топилмади",
    onSortChange,
  } = config;

  // Pagination
  const internalStartIndex = (currentPage - 1) * itemsPerPage;
  const startIndex =
    externalStartIndex !== undefined ? externalStartIndex : internalStartIndex;
  const endIndex = internalStartIndex + itemsPerPage;
  const currentData = enablePagination
    ? data.slice(internalStartIndex, endIndex)
    : data;

  // Initialize column visibility and order from localStorage or defaults
  useEffect(() => {
    const allColumnIds = columns.map((col) => col.id);

    // Load from localStorage if available
    if (!externalVisibleColumns && !externalColumnOrder) {
      try {
        const savedVisibility = localStorage.getItem(
          `${storageKey}-visibility`,
        );
        const savedOrder = localStorage.getItem(`${storageKey}-order`);

        if (savedVisibility) {
          const parsed = JSON.parse(savedVisibility);
          // Filter to only include existing columns
          const validVisible = parsed.filter((id: string) =>
            allColumnIds.includes(id),
          );
          setInternalVisibleColumns(
            validVisible.length > 0 ? validVisible : allColumnIds,
          );
        } else {
          setInternalVisibleColumns(allColumnIds);
        }

        if (savedOrder) {
          const parsed = JSON.parse(savedOrder);
          // Filter to only include existing columns
          const validOrder = parsed.filter((id: string) =>
            allColumnIds.includes(id),
          );
          setInternalColumnOrder(
            validOrder.length > 0 ? validOrder : allColumnIds,
          );
        } else {
          setInternalColumnOrder(allColumnIds);
        }
      } catch (error) {
        console.error("Failed to load column settings:", error);
        setInternalVisibleColumns(allColumnIds);
        setInternalColumnOrder(allColumnIds);
      }
    } else {
      // If external state is provided, initialize internal state with defaults
      if (!externalVisibleColumns) {
        setInternalVisibleColumns(allColumnIds);
      }
      if (!externalColumnOrder) {
        setInternalColumnOrder(allColumnIds);
      }
    }
  }, [columns, storageKey, externalVisibleColumns, externalColumnOrder]);

  // Get visible and ordered columns
  const displayColumns = useMemo(() => {
    // Agar external visibleColumns berilgan bo'lsa, faqat ularni ko'rsatamiz
    if (externalVisibleColumns && externalVisibleColumns.length > 0) {
      // Faqat visibleColumns da bor column'larni olamiz
      const visible = columns.filter((col) =>
        externalVisibleColumns.includes(col.id),
      );

      // Agar external columnOrder berilgan bo'lsa, shu tartibda ko'rsatamiz
      if (externalColumnOrder && externalColumnOrder.length > 0) {
        // columnOrder tartibida visible column'larni qaytaramiz
        const ordered: typeof columns = [];
        externalColumnOrder.forEach((id) => {
          const col = visible.find((c) => c.id === id);
          if (col) ordered.push(col);
        });
        return ordered;
      }

      return visible;
    }

    // Agar external state berilmagan bo'lsa, internal state ishlatamiz
    if (visibleColumns.length > 0) {
      const visible = columns.filter((col) => visibleColumns.includes(col.id));

      if (columnOrder.length > 0) {
        const ordered: typeof columns = [];
        columnOrder.forEach((id) => {
          const col = visible.find((c) => c.id === id);
          if (col) ordered.push(col);
        });
        return ordered;
      }

      return visible;
    }

    // Default: barcha column'larni ko'rsatamiz
    return columns;
  }, [
    columns,
    externalVisibleColumns,
    externalColumnOrder,
    visibleColumns,
    columnOrder,
  ]);

  // Initialize column widths
  useEffect(() => {
    const initialWidths: Record<string, number> = {};
    displayColumns.forEach((col) => {
      const defaultWidth = col.width ? col.width : 150;
      // Load from localStorage if available
      try {
        const saved = localStorage.getItem(`${storageKey}-${col.id}`);
        if (saved) {
          initialWidths[col.id] = Number(saved);
        } else {
          initialWidths[col.id] = defaultWidth;
        }
      } catch {
        initialWidths[col.id] = defaultWidth;
      }
    });
    setColumnWidths((prev) => ({ ...prev, ...initialWidths }));
  }, [displayColumns, storageKey]);

  const handleResizeStart = (e: React.MouseEvent, columnId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const colConfig = displayColumns.find((c) => c.id === columnId);
    const defaultWidth = colConfig?.width ? colConfig.width : 150;
    const currentWidth = columnWidths[columnId] || defaultWidth;

    resizingRef.current = {
      columnId,
      startX: e.clientX,
      startWidth: currentWidth,
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!resizingRef.current) return;

    const { columnId, startX, startWidth } = resizingRef.current;
    const diff = e.clientX - startX;
    const MIN_WIDTH = 40;

    const newWidth = Math.max(MIN_WIDTH, startWidth + diff);

    requestAnimationFrame(() => {
      if (!resizingRef.current) return;
      resizingRef.current.currentWidth = newWidth;

      const table = tableRef.current;
      if (table) {
        const col = table.querySelector(
          `col[data-col-id="${columnId}"]`,
        ) as HTMLElement;
        const th = table.querySelector(
          `th[data-col-id="${columnId}"]`,
        ) as HTMLElement;
        if (col) col.style.width = `${newWidth}px`;
        if (th) th.style.width = `${newWidth}px`;
      }
    });
  };

  const handleMouseUp = () => {
    if (resizingRef.current) {
      const { columnId, currentWidth } = resizingRef.current;

      if (currentWidth !== undefined) {
        // State'ni faqat drag tugaganda bir marta yangilaymiz
        setColumnWidths((prev) => {
          const newWidths = { ...prev, [columnId]: currentWidth };
          try {
            localStorage.setItem(
              `${storageKey}-${columnId}`,
              String(currentWidth),
            );
          } catch (error) {
            console.error("Failed to save column widths:", error);
          }
          return newWidths;
        });
      }
    }
    resizingRef.current = null;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleCellClick = (
    rowId: number | string,
    field: keyof T,
    editable?: boolean,
  ) => {
    if (!editable || !onCellEdit) return;
    setEditingCell({ rowId, field });
  };

  const handleInputChange = (
    rowId: number | string,
    field: keyof T,
    value: any,
  ) => {
    if (onCellEdit) {
      onCellEdit(rowId, field, value);
    }
  };

  const handleInputBlur = () => {
    setEditingCell(null);
  };

  const toggleRowExpand = async (rowId: number | string) => {
    const row = findRowById(data, rowId);
    if (row?.isResource) return; // YANGI: Resurslar uchun ochilishni bloklash

    setExpandedRows((prev) => {
      const isExpanded = prev.includes(rowId);
      if (!isExpanded && row && row.children === undefined) {
        // onExpand async bo'lishi mumkin, lekin biz state'ni darhol yangilaymiz
        Promise.resolve(onExpand?.(rowId)).catch((err) => {
          console.error("Error expanding row:", err);
        });
      }
      return isExpanded ? prev.filter((id) => id !== rowId) : [...prev, rowId];
    });
  };

  // Handle sorting
  const handleSort = (columnId: string) => {
    const column = columns.find((col) => col.id === columnId);
    if (!column || column.sortable === false || !onSortChange) return;

    const accessor = String(column.accessor);
    const existingSort = currentSorts.find((s) => s.field === accessor);

    let newSorts: Array<{ field: string; direction: "asc" | "desc" }>;

    if (!existingSort) {
      // Add new sort (ascending)
      newSorts = [{ field: accessor, direction: "asc" }];
    } else if (existingSort.direction === "asc") {
      // Change to descending
      newSorts = [{ field: accessor, direction: "desc" }];
    } else {
      // Remove sort
      newSorts = [];
    }

    onSortChange(newSorts);
  };

  // Get sort icon for column
  const getSortIcon = (columnId: string) => {
    const column = columns.find((col) => col.id === columnId);
    if (!column || column.sortable === false) return null;

    const accessor = String(column.accessor);
    const currentSort = currentSorts.find((s) => s.field === accessor);

    if (!currentSort) {
      return <ArrowUpDown size={14} className="text-gray-400" />;
    }

    if (currentSort.direction === "asc") {
      return <ArrowUp size={14} className="text-blue-500" />;
    }

    return <ArrowDown size={14} className="text-blue-500" />;
  };

  const renderChildRows = (
    parentRow: T,
    level = 1,
    parentIndex = 0,
  ): React.ReactElement[] | null => {
    const childRows = parentRow.children || [];
    const hasPotentialChildren = !parentRow.isResource; // YANGI: Faqat isResource bo'lmaganlarda children bo'ladi

    if (
      expandedRows.includes(parentRow.id) &&
      parentRow.children === undefined &&
      hasPotentialChildren
    ) {
      return [
        <TableRow key={`loading-${parentRow.id}`}>
          <TableCell
            colSpan={displayColumns.length + 2 + (actions.length > 0 ? 1 : 0)}
            className="text-center py-4 text-gray-500"
          >
            Юкланмоқда...
          </TableCell>
        </TableRow>,
      ];
    }

    // Agar sections yuklangan lekin bo'sh bo'lsa
    if (
      expandedRows.includes(parentRow.id) &&
      parentRow.children !== undefined &&
      childRows.length === 0
    ) {
      return [
        <TableRow key={`empty-${parentRow.id}`}>
          <TableCell
            colSpan={displayColumns.length + 2 + (actions.length > 0 ? 1 : 0)}
            className="text-center py-4 text-gray-400 italic"
          >
            Ma'lumot mavjud emas
          </TableCell>
        </TableRow>,
      ];
    }

    if (childRows.length === 0) return null;

    return childRows.map((childRow, childIndex) => {
      const isExpanded = expandedRows.includes(childRow.id);
      const hasChildren = !childRow.isResource; // YANGI: Resurslarda children yo'q
      const isModified = modifiedRows.includes(childRow.id);

      return (
        <React.Fragment key={childRow.id}>
          <TableRow
            className={`border-b ${
              isModified
                ? "bg-yellow-50 hover:bg-yellow-100"
                : "bg-white hover:bg-gray-50"
            } ${selectedRows.includes(childRow.id) ? "bg-blue-100" : ""} ${
              childRow.isFavorite ? "bg-amber-50" : ""
            }`}
            style={{
              backgroundColor: level > 0 ? undefined : undefined,
            }}
          >
            <TableCell className="border border-gray-200 text-center font-medium">
              <div className="flex items-center justify-center">
                <div
                  style={{ paddingLeft: `${level * 20}px` }}
                  className="flex items-center"
                >
                  {hasChildren && (
                    <button
                      onClick={() => toggleRowExpand(childRow.id)}
                      className="p-1 hover:bg-gray-200 rounded transition-colors mr-1"
                    >
                      {isExpanded ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </button>
                  )}
                  {childIndex + 1}
                </div>
              </div>
            </TableCell>

            {displayColumns.map((col) => {
              // Check if column should be shown for this row
              // @ts-ignore
              if (col.show && !col.show(childRow)) {
                return null;
              }

              const cellValue = String(childRow[col.accessor] || "");
              const maxLength = col.maxLength || 50;
              const displayValue =
                cellValue.length > maxLength
                  ? cellValue.slice(0, maxLength) + "..."
                  : cellValue;

              const isEditable =
                typeof col.editable === "function"
                  ? col.editable(childRow)
                  : col.editable;

              return (
                <TableCell
                  key={col.id}
                  className={`border border-gray-200 overflow-hidden relative ${
                    level > 0 ? "bg-blue-50/20" : ""
                  }`}
                  style={{ maxWidth: "0px" }}
                >
                  {col.render ? (
                    <div className="w-full overflow-hidden truncate">
                      {col.render(childRow[col.accessor], childRow)}
                    </div>
                  ) : editingCell?.rowId === childRow.id &&
                    editingCell?.field === col.accessor &&
                    isEditable ? (
                    <input
                      type="text"
                      value={cellValue}
                      onChange={(e) =>
                        handleInputChange(
                          childRow.id,
                          col.accessor,
                          e.target.value,
                        )
                      }
                      onBlur={handleInputBlur}
                      className="w-full px-2 border border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                      autoFocus
                    />
                  ) : (
                    <div
                      onClick={() =>
                        handleCellClick(childRow.id, col.accessor, isEditable)
                      }
                      className={`w-full px-2 min-h-[10px] ${
                        isEditable ? "cursor-text hover:bg-blue-50" : ""
                      } truncate`}
                      title={cellValue}
                    >
                      {displayValue || (
                        <span className="text-gray-400 italic">Bo'sh</span>
                      )}
                    </div>
                  )}
                </TableCell>
              );
            })}

            {actions.length > 0 && (
              <TableCell className="border border-gray-200">
                <div className="flex gap-1 justify-center">
                  {actions.map((action, idx) => {
                    const shouldShow = action.show
                      ? action.show(childRow)
                      : true;
                    if (!shouldShow) return null;
                    return (
                      <Button
                        key={idx}
                        size="sm"
                        variant="ghost"
                        onClick={() => action.onClick(childRow)}
                        title={action.label}
                        className="bg-transparent hover:bg-transparent text-black hover:text-blue-600 p-1"
                      >
                        {action.icon}
                      </Button>
                    );
                  })}
                </div>
              </TableCell>
            )}
          </TableRow>

          {isExpanded &&
            renderChildRows(childRow, level + 1, parentIndex + childIndex)}
        </React.Fragment>
      );
    });
  };

  // Sidebar holatiga qarab table kengligini aniqlash - joriy ekran o'lchamiga moslashtirish
  const calculateMaxWidth = () => {
    if (fullWidth) return "100%";

    // Sidebar kengligini hisoblaymiz (taxminiy)
    const sidebarWidth = sidebarState === "collapsed" ? 12 : 256;
    // Joriy ekran kengligidan sidebar va padding ni ayiramiz
    const availableWidth = windowWidth - sidebarWidth;
    // Minimum va maximum chegaralar
    const minWidth = 800;
    const maxCalculatedWidth = Math.max(
      minWidth,
      Math.min(availableWidth, 3000),
    );
    return `${maxCalculatedWidth}px`;
  };

  return (
    <div
      className="space-y-4 w-full"
      style={{
        maxWidth:
          windowWidth >= 1024 && !fullWidth ? calculateMaxWidth() : "100%",
      }}
    >
      <div className="border border-gray-200 rounded-md w-full overflow-x-auto">
        <div
          data-role="tree-table-scroll-container"
          className={
            scrollHeight != null
              ? "overflow-y-auto overflow-x-auto min-h-0"
              : "min-w-full inline-block align-middle overflow-x-auto"
          }
          style={scrollHeight != null ? { height: scrollHeight } : undefined}
        >
          <div className="min-w-full inline-block align-middle">
            <Table
              ref={tableRef}
              noWrapper={scrollHeight != null}
              className="border-collapse w-full overflow-x-auto"
              style={{ tableLayout: "fixed", minWidth: "100%" }}
            >
              <colgroup>
                <col style={{ width: "60px" }} />
                {displayColumns.map((col) => {
                  const defaultWidth = col.width ? col.width : 150;
                  return (
                    <col
                      key={col.id}
                      data-col-id={col.id}
                      style={{
                        width: `${columnWidths[col.id] || defaultWidth}px`,
                      }}
                    />
                  );
                })}
                {actions.length > 0 && <col style={{ width: "120px" }} />}
              </colgroup>
              <TableHeader className="sticky top-0 z-10 bg-white">
                <TableRow className="bg-gray-100 sticky top-0 z-10">
                  <TableHead className="border border-gray-200 text-center text-black font-bold ">
                    #
                  </TableHead>
                  {displayColumns.map((col, _index) => {
                    const defaultWidth = col.width ? col.width : 150;
                    return (
                      <TableHead
                        key={col.id}
                        data-col-id={col.id}
                        className="border border-gray-200 font-bold text-black text-left pl-3 relative select-none"
                        style={{
                          width: `${columnWidths[col.id] || defaultWidth}px`,
                        }}
                      >
                        <div className="flex items-center justify-between pr-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className="truncate" title={col.label}>
                              {col.label}
                            </span>{" "}
                            {/* title qo'shish */}
                            {col.sortable !== false && onSortChange && (
                              <button
                                onClick={() => handleSort(col.id)}
                                className="flex items-center justify-center p-1 hover:bg-gray-100 rounded transition-colors flex-shrink-0"
                                title="Sort"
                              >
                                {getSortIcon(col.id)}
                              </button>
                            )}
                          </div>
                          <div
                            onMouseDown={(e) => handleResizeStart(e, col.id)}
                            className="absolute right-0 top-0 bottom-0 flex items-center justify-center w-3 cursor-col-resize hover:bg-blue-100 transition-colors z-10"
                            style={{ userSelect: "none" }}
                          >
                            <GripVertical
                              size={14}
                              className="text-gray-400 hover:text-blue-500 transition-colors"
                            />
                          </div>
                        </div>
                      </TableHead>
                    );
                  })}
                  {actions.length > 0 && (
                    <TableHead className="border border-gray-200 font-bold text-black text-center">
                      Амаллар
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        displayColumns.length + (actions.length > 0 ? 1 : 0) + 1
                      }
                      className="text-center py-12 border border-gray-200"
                    >
                      <div className="flex items-center justify-center gap-2 text-gray-500">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                        <span>Юкланмоқда...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : currentData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        displayColumns.length + (actions.length > 0 ? 1 : 0) + 1
                      }
                      className="text-center py-8 text-gray-500 border border-gray-200"
                    >
                      {emptyMessage}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentData.map((row, index) => {
                    const isExpanded = expandedRows.includes(row.id);
                    const hasPotentialChildren = !row.isResource; // YANGI: Faqat isResource bo'lmaganlarda children bo'ladi
                    const isModified = modifiedRows.includes(row.id);

                    return (
                      <React.Fragment key={row.id}>
                        <TableRow
                          className={`hover:bg-blue-50/50 border-b border-gray-200 font-semibold text-gray-900 bg-blue-50/30 ${
                            // O'ZGARTIRILDI: bg-white dan bg-blue-50/30 ga
                            isModified ? "bg-yellow-50 hover:bg-yellow-100" : ""
                          } ${
                            selectedRows.includes(row.id) ? "bg-blue-50" : ""
                          } ${(row as any).isFavorite ? "bg-amber-50" : ""} ${onRowClick ? "cursor-pointer" : ""}`}
                          onClick={() => onRowClick?.(row)}
                          style={
                            optimizeOffscreenRows
                              ? {
                                  contentVisibility: "auto",
                                  containIntrinsicSize: "auto 48px",
                                }
                              : undefined
                          }
                        >
                          <TableCell className="border border-gray-200 text-center font-medium">
                            <div className="flex items-center justify-center">
                              {hasPotentialChildren && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleRowExpand(row.id);
                                  }}
                                  className="p-1 hover:bg-gray-200 rounded transition-colors mr-1"
                                >
                                  {isExpanded ? (
                                    <ChevronDown size={14} />
                                  ) : (
                                    <ChevronRight size={14} />
                                  )}
                                </button>
                              )}
                              {startIndex + index + 1}
                            </div>
                          </TableCell>

                          {displayColumns.map((col) => {
                            // Check if column should be shown for this row
                            // @ts-ignore
                            if (col.show && !col.show(row)) {
                              return null;
                            }

                            const cellValue = String(row[col.accessor] || "");
                            const maxLength = col.maxLength || 50;
                            const displayValue =
                              cellValue.length > maxLength
                                ? cellValue.slice(0, maxLength) + "..."
                                : cellValue;
                            const isEditable =
                              typeof col.editable === "function"
                                ? col.editable(row)
                                : col.editable;

                            return (
                              <TableCell
                                key={col.id}
                                className="border border-gray-200 overflow-hidden relative"
                                style={{ maxWidth: "0px" }}
                              >
                                {col.render ? (
                                  <div className="w-full overflow-hidden truncate">
                                    {col.render(row[col.accessor], row)}
                                  </div>
                                ) : editingCell?.rowId === row.id &&
                                  editingCell?.field === col.accessor &&
                                  isEditable ? (
                                  <input
                                    type="text"
                                    value={cellValue}
                                    onChange={(e) =>
                                      handleInputChange(
                                        row.id,
                                        col.accessor,
                                        e.target.value,
                                      )
                                    }
                                    onBlur={handleInputBlur}
                                    className="w-full px-2 border border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                                    autoFocus
                                  />
                                ) : (
                                  <div
                                    onClick={() =>
                                      handleCellClick(
                                        row.id,
                                        col.accessor,
                                        isEditable,
                                      )
                                    }
                                    className={`w-full px-2 min-h-[10px] ${
                                      isEditable
                                        ? "cursor-text hover:bg-blue-50"
                                        : ""
                                    } truncate`}
                                    title={cellValue}
                                  >
                                    {displayValue || (
                                      <span className="text-gray-400 italic">
                                        Bo'sh
                                      </span>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                            );
                          })}

                          {actions.length > 0 && (
                            <TableCell className="border border-gray-200">
                              <div className="flex gap-1 justify-center">
                                {actions.map((action, idx) => {
                                  const shouldShow = action.show
                                    ? action.show(row)
                                    : true;
                                  if (!shouldShow) return null;
                                  return (
                                    <Button
                                      key={idx}
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => action.onClick(row)}
                                      title={action.label}
                                      className="bg-transparent hover:bg-transparent text-black hover:text-blue-600 p-1"
                                    >
                                      {action.icon}
                                    </Button>
                                  );
                                })}
                              </div>
                            </TableCell>
                          )}
                        </TableRow>

                        {isExpanded &&
                          renderChildRows(row, 1, startIndex + index)}
                      </React.Fragment>
                    );
                  })
                )}
              </TableBody>
              {displayColumns.some((col) => col.footer) && (
                <TableFooter className="bg-white">
                  <TableRow className="bg-gray-100 font-bold hover:bg-gray-100">
                    <TableCell className="border border-gray-200 text-center text-gray-900 border-t-2">
                      Жами
                    </TableCell>
                    {displayColumns.map((col) => (
                      <TableCell
                        key={`footer-${col.id}`}
                        className="border border-gray-200 overflow-hidden relative font-bold text-gray-900 border-t-2"
                      >
                        <div className="w-full">
                          {col.footer ? col.footer(data) : null}
                        </div>
                      </TableCell>
                    ))}
                    {actions.length > 0 && (
                      <TableCell className="border border-gray-200 border-t-2" />
                    )}
                  </TableRow>
                </TableFooter>
              )}
            </Table>
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
