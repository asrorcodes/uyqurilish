import {
  Star,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from "lucide-react";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  startTransition,
} from "react";
// import { useVirtualizer } from '@tanstack/react-virtual'; // Virtualization uchun (keyinroq qo'shiladi)
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/common/pagination";
import type { DataTableConfig } from "./types";

type DataTableProps<T extends { id: number | string; isFavorite?: boolean }> = {
  data: T[];
  config: DataTableConfig<T>;
  selectedRows?: (number | string)[];
  onSelectRow?: (id: number | string) => void;
  onSelectAll?: (selected: boolean) => void;
  selectAll?: boolean;
  onToggleFavorite?: (id: number | string) => void;
  onCellEdit?: (id: number | string, field: keyof T, value: any) => void;
  modifiedRows?: (number | string)[];
  className?: string;
  storageKey?: string;
  visibleColumns?: string[];
  columnOrder?: string[];
  onVisibleColumnsChange?: (visible: string[]) => void;
  onColumnOrderChange?: (order: string[]) => void;
  currentSorts?: Array<{ field: string; direction: "asc" | "desc" }>; // Current sort state
  rowClassName?: (row: T) => string; // Custom row className function
  fullWidth?: boolean;
};

export function DataTable<
  T extends { id: number | string; isFavorite?: boolean },
>({
  data,
  config,
  selectedRows = [],
  onSelectRow,
  onSelectAll,
  selectAll = false,
  onToggleFavorite,
  onCellEdit,
  modifiedRows = [],
  storageKey = "datatable-widths",
  visibleColumns: externalVisibleColumns,
  columnOrder: externalColumnOrder,
  onVisibleColumnsChange: _onVisibleColumnsChange,
  onColumnOrderChange: _onColumnOrderChange,
  currentSorts = [],
  rowClassName,
  fullWidth = false,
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

  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState<{
    rowId: number | string;
    field: keyof T;
  } | null>(null);
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1920,
  );

  // Column widths in pixels
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const resizingRef = useRef<{
    columnId: string;
    startX: number;
    startWidth: number;
    currentWidth?: number;
  } | null>(null);

  const {
    columns,
    actions = [],
    enableSelection = false,
    enableFavorite = false,
    enablePagination = false,
    itemsPerPage = 10,
    emptyMessage = "Маълумот топилмади",
    onRowClick,
    onSortChange,
    // enableVirtualization = false, // Virtualization uchun (keyinroq qo'shiladi)
    // virtualRowHeight = 50, // Virtualization uchun (keyinroq qo'shiladi)
  } = config;

  // Auto-enable virtualization if data is large and pagination is disabled
  // const shouldUseVirtualization = enableVirtualization || (!enablePagination && data.length > 100); // Virtualization uchun (keyinroq qo'shiladi)

  // Column visibility and order state
  const [internalVisibleColumns, setInternalVisibleColumns] = useState<
    string[]
  >([]);
  const [internalColumnOrder, setInternalColumnOrder] = useState<string[]>([]);

  // Use external state if provided, otherwise use internal state
  const visibleColumns = externalVisibleColumns ?? internalVisibleColumns;
  const columnOrder = externalColumnOrder ?? internalColumnOrder;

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
          // Add any missing columns
          const missingVisible = allColumnIds.filter(
            (id) => !validVisible.includes(id),
          );
          setInternalVisibleColumns([...validVisible, ...missingVisible]);
        } else {
          setInternalVisibleColumns(allColumnIds);
        }

        if (savedOrder) {
          const parsed = JSON.parse(savedOrder);
          // Filter to only include existing columns
          const validOrder = parsed.filter((id: string) =>
            allColumnIds.includes(id),
          );
          // Add any missing columns at the end
          const missingOrder = allColumnIds.filter(
            (id) => !validOrder.includes(id),
          );
          setInternalColumnOrder([...validOrder, ...missingOrder]);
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
  // Faqat visibleColumns da bor column'larni ko'rsatamiz
  const displayColumns = useMemo(() => {
    // Avval visible=false column'larni filter qilamiz
    const visibleConfigColumns = columns.filter((col) => col.visible !== false);

    // Agar external visibleColumns berilgan bo'lsa, faqat ularni ko'rsatamiz
    if (externalVisibleColumns && externalVisibleColumns.length > 0) {
      // Agar columnOrder ham berilgan bo'lsa, order bo'yicha ko'rsatamiz
      if (externalColumnOrder && externalColumnOrder.length > 0) {
        return externalColumnOrder
          .filter((id) => externalVisibleColumns.includes(id))
          .map((id) => visibleConfigColumns.find((col) => col.id === id))
          .filter((col): col is (typeof columns)[0] => col !== undefined);
      }
      // Agar faqat visibleColumns berilgan bo'lsa, ularni ko'rsatamiz
      return visibleConfigColumns.filter((col) =>
        externalVisibleColumns.includes(col.id),
      );
    }

    // Agar external state berilmagan bo'lsa, internal state'dan foydalanamiz
    if (!visibleColumns || visibleColumns.length === 0) {
      // Agar visibleColumns bo'sh bo'lsa, barcha visible column'larni ko'rsatamiz
      return visibleConfigColumns;
    }

    if (!columnOrder || columnOrder.length === 0) {
      // Agar columnOrder bo'sh bo'lsa, faqat visible column'larni ko'rsatamiz
      return visibleConfigColumns.filter((col) =>
        visibleColumns.includes(col.id),
      );
    }

    // Faqat visible column'larni order bo'yicha ko'rsatamiz
    return columnOrder
      .filter((id) => visibleColumns.includes(id))
      .map((id) => visibleConfigColumns.find((col) => col.id === id))
      .filter((col): col is (typeof columns)[0] => col !== undefined);
  }, [
    columns,
    visibleColumns,
    columnOrder,
    externalVisibleColumns,
    externalColumnOrder,
  ]);

  // Initialize column widths - barcha column'lar uchun (yashirilganlar ham)
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Saqlangan width'larni yuklaymiz, lekin yangi column'lar uchun default qo'shamiz
        const initialWidths: Record<string, number> = {};
        columns.forEach((col) => {
          if (parsed[col.id]) {
            // Agar localStorage'da bor bo'lsa, uni ishlatamiz
            initialWidths[col.id] = parsed[col.id];
          } else {
            // Agar localStorage'da yo'q bo'lsa, column'ning default width'ini ishlatamiz
            // Agar column'da width berilgan bo'lsa, uni px ga convert qilamiz
            // Agar width berilmagan bo'lsa, 150px default
            if (col.width) {
              initialWidths[col.id] = (col.width / 100) * 1000; // Convert % to px
            } else {
              initialWidths[col.id] = 150; // Default 150px
            }
          }
        });
        setColumnWidths(initialWidths);
        return;
      } catch (e) {
        // Failed to parse saved widths, use defaults
      }
    }

    // Agar localStorage'da yo'q bo'lsa, default widthlarni set qilamiz
    const initialWidths: Record<string, number> = {};
    columns.forEach((col) => {
      if (col.width) {
        initialWidths[col.id] = (col.width / 100) * 1000; // Convert % to px
      } else {
        initialWidths[col.id] = 150; // Default 150px
      }
    });
    setColumnWidths(initialWidths);
  }, [storageKey, columns]);

  // Save widths - barcha column'lar uchun (yashirilganlar ham)
  const saveWidths = useCallback(
    (updates: Record<string, number>) => {
      setColumnWidths((prev) => {
        const newWidths = { ...prev, ...updates };
        localStorage.setItem(storageKey, JSON.stringify(newWidths));
        return newWidths;
      });
    },
    [storageKey],
  );

  // Mouse move handler - must be defined before handleResizeStart
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!resizingRef.current) return;

    const { columnId, startX, startWidth } = resizingRef.current;
    const diff = e.clientX - startX;
    const MIN_WIDTH = 40;

    // Yangi kenglik kamida 40px bo'lishini ta'minlaymiz
    const newWidth = Math.max(MIN_WIDTH, startWidth + diff);

    // React state'ni o'zgartirmasdan, to'g'ridan-to'g'ri DOM'ni o'zgartiramiz
    // Bu jadval qayta render bo'lishini va qotishni (lag) oldini oladi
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
  }, []);

  // Mouse up handler - must be defined before handleResizeStart
  const handleMouseUp = useCallback(() => {
    if (resizingRef.current) {
      const { columnId, currentWidth } = resizingRef.current;

      if (currentWidth !== undefined) {
        // State'ni faqat drag tugaganda bir marta yangilaymiz
        saveWidths({ [columnId]: currentWidth });
      }
      resizingRef.current = null;
    }

    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseMove, saveWidths]);

  // Start resize
  const handleResizeStart = useCallback(
    (e: React.MouseEvent, columnId: string) => {
      e.preventDefault();
      e.stopPropagation();

      // Get current width or default from column config
      const column = columns.find((col) => col.id === columnId);
      const defaultWidth = column?.width ? (column.width / 100) * 1000 : 150;
      const currentWidth = columnWidths[columnId] || defaultWidth;

      resizingRef.current = {
        columnId,
        startX: e.clientX,
        startWidth: currentWidth,
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [columns, columnWidths, handleMouseMove, handleMouseUp],
  );

  // Cleanup
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Window resize handler with throttling
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        startTransition(() => {
          setWindowWidth(window.innerWidth);
        });
      }, 150); // Throttle to 150ms
    };

    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Pagination - memoized
  const totalPages = useMemo(
    () => Math.ceil(data.length / itemsPerPage),
    [data.length, itemsPerPage],
  );
  const startIndex = useMemo(
    () => (currentPage - 1) * itemsPerPage,
    [currentPage, itemsPerPage],
  );
  const endIndex = useMemo(
    () => startIndex + itemsPerPage,
    [startIndex, itemsPerPage],
  );
  const currentData = useMemo(() => {
    return enablePagination ? data.slice(startIndex, endIndex) : data;
  }, [data, enablePagination, startIndex, endIndex]);

  const handleCellClick = useCallback(
    (
      rowId: number | string,
      field: keyof T,
      editable?: boolean | ((row: T) => boolean),
      row?: T,
    ) => {
      const isEditable =
        typeof editable === "function"
          ? row
            ? editable(row)
            : false
          : editable;
      if (!isEditable || !onCellEdit) return;
      startTransition(() => {
        setEditingCell({ rowId, field });
      });
    },
    [onCellEdit],
  );

  const handleInputChange = useCallback(
    (rowId: number | string, field: keyof T, value: any) => {
      if (onCellEdit) {
        startTransition(() => {
          onCellEdit(rowId, field, value);
        });
      }
    },
    [onCellEdit],
  );

  const handleInputBlur = useCallback(() => {
    setEditingCell(null);
  }, []);

  // Handle column sort
  const handleSort = useCallback(
    (columnId: string) => {
      if (!onSortChange) return;

      const column = columns.find((col) => col.id === columnId);
      if (!column || column.sortable === false) return;

      const accessor = String(column.accessor);
      const currentSort = currentSorts.find((s) => s.field === accessor);

      let newSorts: Array<{ field: string; direction: "asc" | "desc" }>;

      if (currentSort) {
        // Toggle direction
        if (currentSort.direction === "asc") {
          newSorts = currentSorts.map((s) =>
            s.field === accessor ? { ...s, direction: "desc" as const } : s,
          );
        } else {
          // Remove sort if clicking on desc
          newSorts = currentSorts.filter((s) => s.field !== accessor);
        }
      } else {
        // Add new sort (asc by default)
        newSorts = [...currentSorts, { field: accessor, direction: "asc" }];
      }

      startTransition(() => {
        onSortChange(newSorts);
      });
    },
    [columns, currentSorts, onSortChange],
  );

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
    <>
      <div
        className="space-y-4 w-full"
        style={{ maxWidth: windowWidth >= 1600 ? calculateMaxWidth() : "100%" }}
      >
        <div className="w-full rounded-md overflow-hidden">
          <div className="w-full align-middle">
            <Table
              ref={tableRef}
              className="border-collapse w-full"
              style={{ tableLayout: "fixed", width: "100%" }}
            >
              <colgroup>
                <col style={{ width: "20px" }} />
                {(enableSelection || enableFavorite) && (
                  <col style={{ width: "40px" }} />
                )}
                {displayColumns.map((col) => {
                  const defaultWidth = col.width
                    ? (col.width / 100) * 1000
                    : 150;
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
              <TableHeader>
                <TableRow className="bg-gray-100">
                  <TableHead className="border border-gray-200 text-center font-bold text-black">
                    #
                  </TableHead>

                  {(enableSelection || enableFavorite) && (
                    <TableHead className="border border-gray-200">
                      <div className="flex items-center justify-center gap-2">
                        {enableSelection && onSelectAll && (
                          <Checkbox
                            checked={selectAll}
                            onCheckedChange={onSelectAll}
                          />
                        )}
                        {enableFavorite && (
                          <Star size={16} className="text-gray-400" />
                        )}
                      </div>
                    </TableHead>
                  )}

                  {displayColumns.map((col, _index) => {
                    const defaultWidth = col.width
                      ? (col.width / 100) * 1000
                      : 150;
                    return (
                      <TableHead
                        key={col.id}
                        className="border border-gray-200 font-bold text-left pl-3 relative select-none"
                        style={{
                          width: `${columnWidths[col.id] || defaultWidth}px`,
                        }}
                        title={col.label}
                      >
                        <div className="flex items-center justify-between pr-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className="truncate text-black">
                              {col.label}
                            </span>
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
                          {col.resizable !== false && (
                            <div
                              onMouseDown={(e) => handleResizeStart(e, col.id)}
                              className="absolute right-0 top-0 bottom-0 flex items-center justify-center cursor-col-resize hover:bg-blue-100 transition-colors z-20 group"
                              style={{
                                userSelect: "none",
                                width: "12px",
                                marginRight: "-6px",
                              }}
                              title="Resize column"
                            >
                              <GripVertical
                                size={14}
                                className="text-gray-400 group-hover:text-blue-500 transition-colors"
                              />
                            </div>
                          )}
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
                {currentData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        displayColumns.length +
                        (enableSelection || enableFavorite ? 1 : 0) +
                        (actions.length > 0 ? 1 : 0) +
                        1
                      }
                      className="text-center py-8 text-gray-500 border border-gray-200"
                    >
                      {emptyMessage}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentData.map((row, index) => {
                    // Optimize className calculation
                    const isModified = modifiedRows.includes(row.id);
                    const isSelected = selectedRows.includes(row.id);
                    const baseRowClassName =
                      `hover:bg-gray-50 border-b border-gray-200 ${
                        isModified ? "bg-yellow-50" : ""
                      } ${isSelected ? "bg-blue-50" : ""} ${
                        row.isFavorite ? "bg-amber-50" : ""
                      } ${onRowClick ? "cursor-pointer" : ""}`.trim();
                    const customRowClassName = rowClassName
                      ? rowClassName(row)
                      : "";
                    const finalRowClassName =
                      `${baseRowClassName} ${customRowClassName}`.trim();

                    return (
                      <TableRow
                        key={`${row.id}-${index}`}
                        onClick={() => {
                          if (onRowClick) {
                            startTransition(() => {
                              onRowClick(row);
                            });
                          }
                        }}
                        className={finalRowClassName}
                      >
                        <TableCell className="border border-gray-200 text-center font-medium">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </TableCell>

                        {(enableSelection || enableFavorite) && (
                          <TableCell
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onSelectRow) {
                                startTransition(() => {
                                  onSelectRow(row.id);
                                });
                              }
                            }}
                            className="border border-gray-200"
                          >
                            <div className="flex items-center justify-center gap-2">
                              {enableSelection && onSelectRow && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  onMouseDown={(e) => e.stopPropagation()}
                                >
                                  <Checkbox
                                    className="size-4"
                                    checked={selectedRows.includes(row.id)}
                                    onCheckedChange={() => {
                                      if (onSelectRow) {
                                        startTransition(() => {
                                          onSelectRow(row.id);
                                        });
                                      }
                                    }}
                                  />
                                </div>
                              )}
                              {enableFavorite && onToggleFavorite && (
                                <button
                                  onClick={() => {
                                    if (onToggleFavorite) {
                                      startTransition(() => {
                                        onToggleFavorite(row.id);
                                      });
                                    }
                                  }}
                                  className="hover:bg-amber-100 rounded transition-colors"
                                >
                                  <Star
                                    size={16}
                                    className={`transition-colors ${
                                      row.isFavorite
                                        ? "fill-amber-500 text-amber-500"
                                        : "text-gray-400 hover:text-amber-400"
                                    }`}
                                  />
                                </button>
                              )}
                            </div>
                          </TableCell>
                        )}

                        {displayColumns.map((col) => {
                          const isEditable =
                            typeof col.editable === "function"
                              ? col.editable(row)
                              : col.editable;
                          return (
                            <TableCell
                              key={col.id}
                              onClick={(e) => {
                                if (
                                  col.accessor === "favorite" ||
                                  col.accessor === "url"
                                )
                                  e.stopPropagation();
                              }}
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
                                  value={String(row[col.accessor]) || ""}
                                  onChange={(e) =>
                                    handleInputChange(
                                      row.id,
                                      col.accessor,
                                      e.target.value,
                                    )
                                  }
                                  onBlur={handleInputBlur}
                                  className="w-full px-2 py-1 border border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                                  autoFocus
                                />
                              ) : (
                                <div
                                  onClick={() =>
                                    handleCellClick(
                                      row.id,
                                      col.accessor,
                                      col.editable,
                                      row,
                                    )
                                  }
                                  title={String(row[col.accessor]) || ""}
                                  className={`px-2 py-1 min-h-[10px] flex items-center truncate ${
                                    isEditable
                                      ? "cursor-text hover:bg-blue-50"
                                      : ""
                                  }`}
                                >
                                  {String(row[col.accessor]).slice(0, 25) || (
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
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startTransition(() => {
                                        action.onClick(row);
                                      });
                                    }}
                                    title={action.label}
                                    className="bg-transparent hover:bg-transparent text-black hover:text-red-600 p-0"
                                  >
                                    {action.icon}
                                  </Button>
                                );
                              })}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              {displayColumns.some((col) => col.footer) && (
                <TableFooter className="bg-gray-100 font-bold border-t-2 border-gray-300">
                  <TableRow>
                    <TableCell className="border border-gray-200 text-center font-bold" />
                    {(enableSelection || enableFavorite) && (
                      <TableCell className="border border-gray-200" />
                    )}
                    {displayColumns.map((col) => (
                      <TableCell
                        key={`footer-${col.id}`}
                        className="border border-gray-200 px-3 py-2 text-left truncate"
                      >
                        {col.footer ? col.footer(data) : ""}
                      </TableCell>
                    ))}
                    {actions.length > 0 && (
                      <TableCell className="border border-gray-200" />
                    )}
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        </div>
        {enablePagination && totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => {
                    startTransition(() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                    });
                  }}
                  className={
                    currentPage === 1
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>

              {[...Array(totalPages)].map((_, i) => {
                const pageNum = i + 1;
                if (
                  pageNum === 1 ||
                  pageNum === totalPages ||
                  Math.abs(pageNum - currentPage) <= 1
                ) {
                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        onClick={() => {
                          startTransition(() => {
                            setCurrentPage(pageNum);
                          });
                        }}
                        isActive={currentPage === pageNum}
                        className="cursor-pointer"
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                } else if (Math.abs(pageNum - currentPage) === 2) {
                  return <PaginationEllipsis key={pageNum} />;
                }
                return null;
              })}

              <PaginationItem>
                <PaginationNext
                  onClick={() => {
                    startTransition(() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                    });
                  }}
                  className={
                    currentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </>
  );
}
