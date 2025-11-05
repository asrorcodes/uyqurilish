import { GripVertical, Star } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/common/Pagination";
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
};

export function DataTable<
  T extends { id: number | string; isFavorite?: boolean }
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
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState<{
    rowId: number | string;
    field: keyof T;
  } | null>(null);

  // Column widths in pixels
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const resizingRef = useRef<{
    columnId: string;
    nextColumnId: string | null;
    startX: number;
    startWidth: number;
    nextStartWidth: number;
  } | null>(null);

  const {
    columns,
    actions = [],
    enableSelection = false,
    enableFavorite = false,
    enablePagination = true,
    itemsPerPage = 10,
    emptyMessage = "Маълумот топилмади",
    onRowClick,
  } = config;

  // Initialize column widths
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setColumnWidths(parsed);
        return; // Agar localStorage'da bor bo'lsa, uni ishlatamiz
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

  // Save widths
  const saveWidths = (widths: Record<string, number>) => {
    localStorage.setItem(storageKey, JSON.stringify(widths));
  };

  // Start resize
  const handleResizeStart = (
    e: React.MouseEvent,
    columnId: string,
    columnIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const currentWidth = columnWidths[columnId] || 150;
    const nextColumnId =
      columnIndex < columns.length - 1 ? columns[columnIndex + 1].id : null;
    const nextWidth = nextColumnId ? columnWidths[nextColumnId] || 150 : 0;

    resizingRef.current = {
      columnId,
      nextColumnId,
      startX: e.clientX,
      startWidth: currentWidth,
      nextStartWidth: nextWidth,
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!resizingRef.current) return;

    const { columnId, nextColumnId, startX, startWidth, nextStartWidth } =
      resizingRef.current;
    const diff = e.clientX - startX;

    // Calculate new widths
    const newWidth = Math.max(80, startWidth + diff);
    const newNextWidth = nextColumnId ? Math.max(80, nextStartWidth - diff) : 0;

    // Update widths
    const updates: Record<string, number> = {
      [columnId]: newWidth,
    };

    if (nextColumnId) {
      updates[nextColumnId] = newNextWidth;
    }

    setColumnWidths((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const handleMouseUp = () => {
    if (resizingRef.current) {
      saveWidths(columnWidths);
      resizingRef.current = null;
    }

    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Pagination
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = enablePagination
    ? data.slice(startIndex, endIndex)
    : data;

  const handleCellClick = (
    rowId: number | string,
    field: keyof T,
    editable?: boolean | ((row: T) => boolean),
    row?: T
  ) => {
    const isEditable = typeof editable === "function" ? (row ? editable(row) : false) : editable;
    if (!isEditable || !onCellEdit) return;
    setEditingCell({ rowId, field });
  };

  const handleInputChange = (
    rowId: number | string,
    field: keyof T,
    value: any
  ) => {
    if (onCellEdit) {
      onCellEdit(rowId, field, value);
    }
  };

  const handleInputBlur = () => {
    setEditingCell(null);
  };

  return (
   <>
    <div className="space-y-4 w-full ">
      <div className="border border-gray-200 rounded-md w-full overflow-x-auto px-4 py-3 ">
        <div className="min-w-full inline-block align-middle overflow-x-auto">
        <Table
          ref={tableRef}
          // className="border-collapse"
          // style={{ tableLayout: "fixed", width: "max-content" }}
          className="border-collapse w-full  overflow-x-auto"
          style={{ tableLayout: "auto", minWidth: "100%" }}
        >
          <colgroup>
            <col style={{ width: "60px" }} />
            {(enableSelection || enableFavorite) && (
              <col style={{ width: "80px" }} />
            )}
            {columns.map((col) => (
              <col
                key={col.id}
                style={{
                  width: `${columnWidths[col.id] || 150}px`,
                }}
              />
            ))}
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

              {columns.map((col, index) => (
                <TableHead
                  key={col.id}
                  className="border border-gray-200 font-bold text-left pl-3 relative select-none"
                >
                  <div className="flex items-center justify-between pr-2">
                    <span className="truncate text-black">{col.label}</span>
                    <div
                      onMouseDown={(e) => handleResizeStart(e, col.id, index)}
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
              ))}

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
                    columns.length +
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
              currentData.map((row, index) => (
                <TableRow
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  className={`hover:bg-gray-50 border-b border-gray-200 ${
                    modifiedRows.includes(row.id) ? "bg-yellow-50" : ""
                  } ${selectedRows.includes(row.id) ? "bg-blue-50" : ""} ${
                    row.isFavorite ? "bg-amber-50" : ""
                  } ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  <TableCell className="border border-gray-200 text-center font-medium">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </TableCell>

                  {(enableSelection || enableFavorite) && (
                    <TableCell className="border border-gray-200">
                      <div className="flex items-center justify-center gap-2">
                        {enableSelection && onSelectRow && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={selectedRows.includes(row.id)}
                              onCheckedChange={() => onSelectRow(row.id)}
                            />
                          </div>
                        )}
                        {enableFavorite && onToggleFavorite && (
                          <button
                            onClick={() => onToggleFavorite(row.id)}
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

                  {columns.map((col) => {
                    const isEditable = typeof col.editable === "function" ? col.editable(row) : col.editable;
                    return (
                      <TableCell
                        key={col.id}
                        className="border border-gray-200 p-1"
                      >
                        {col.render ? (
                          col.render(row[col.accessor], row)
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
                                e.target.value
                              )
                            }
                            onBlur={handleInputBlur}
                            className="w-full px-2 py-1 border border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                            autoFocus
                          />
                        ) : (
                          <div
                            onClick={() =>
                              handleCellClick(row.id, col.accessor, col.editable, row)
                            }
                            title={String(row[col.accessor]) || ""}
                            className={`px-2 py-1 min-h-[10px] flex items-center truncate ${
                              isEditable ? "cursor-text hover:bg-blue-50" : ""
                            }`}
                          >
                            {String(row[col.accessor]).slice(0, 25) || (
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
                                action.onClick(row);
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
              ))
            )}
          </TableBody>
        </Table>
        </div>
      </div>
      {enablePagination && totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
                      onClick={() => setCurrentPage(pageNum)}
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
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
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
