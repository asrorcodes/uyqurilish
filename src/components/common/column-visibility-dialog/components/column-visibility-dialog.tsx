import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { GripVertical, Eye, EyeOff } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { DataTableColumn } from "@/components/common/data-table/types";

interface ColumnVisibilityDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columns: DataTableColumn<T>[];
  visibleColumns: string[];
  columnOrder: string[];
  onVisibleColumnsChange: (visible: string[]) => void;
  onColumnOrderChange: (order: string[]) => void;
  storageKey?: string;
}

export const ColumnVisibilityDialog = memo(<T,>({
  open,
  onOpenChange,
  columns,
  visibleColumns,
  columnOrder,
  onVisibleColumnsChange,
  onColumnOrderChange,
  storageKey: _storageKey = "datatable-columns", // eslint-disable-line @typescript-eslint/no-unused-vars
}: ColumnVisibilityDialogProps<T>) => {
  const [localVisible, setLocalVisible] = useState<string[]>(visibleColumns);
  const [localOrder, setLocalOrder] = useState<string[]>(columnOrder);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setLocalVisible(visibleColumns);
      setLocalOrder(columnOrder);
    }
  }, [visibleColumns, columnOrder, open]);

  const handleToggleVisibility = useCallback((columnId: string) => {
    setLocalVisible((prev) =>
      prev.includes(columnId)
        ? prev.filter((id) => id !== columnId)
        : [...prev, columnId]
    );
  }, []);

  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;

    setLocalOrder((prev) => {
      const newOrder = [...prev];
      const [draggedItem] = newOrder.splice(draggedIndex, 1);
      newOrder.splice(dropIndex, 0, draggedItem);
      return newOrder;
    });
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex]);

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, []);

  const handleSave = useCallback(() => {
    // Avval visibility ni saqlaymiz - bu funksiya order ni ham yangilaydi
    onVisibleColumnsChange(localVisible);
    
    // Keyin order ni saqlaymiz
    // Strategy: visibleOrderFromLocal dagi column'lar tartibini saqlaymiz
    // Yangi qo'shilgan column'larni esa original pozitsiyasiga qo'yamiz
    const visibleOrderFromLocal = localOrder.filter((id) => localVisible.includes(id));
    const newVisibleColumns = localVisible.filter((id) => !localOrder.includes(id));
    
    // Original column'lar tartibida barcha column'larni olamiz
    const allColumnsInOriginalOrder = columns.map((col) => col.id);
    
    // Final order ni yaratamiz
    // Avval original tartibda barcha visible column'larni olamiz
    const allVisibleInOriginalOrder = allColumnsInOriginalOrder.filter((id) => localVisible.includes(id));
    
    // visibleOrderFromLocal dagi column'lar tartibini saqlab, yangi column'larni original pozitsiyasiga qo'yamiz
    const finalOrder: string[] = [];
    const usedIds = new Set<string>();
    
    // Avval original tartibda column'larni ko'rib chiqamiz
    allVisibleInOriginalOrder.forEach((id) => {
      if (newVisibleColumns.includes(id)) {
        // Agar yangi qo'shilgan column bo'lsa, uning original pozitsiyasiga qo'yamiz
        // Lekin avval oldingi barcha column'lar qo'shilgan bo'lishi kerak
        const indexInOriginal = allVisibleInOriginalOrder.indexOf(id);
        for (let i = 0; i < indexInOriginal; i++) {
          const beforeId = allVisibleInOriginalOrder[i];
          if (!usedIds.has(beforeId)) {
            finalOrder.push(beforeId);
            usedIds.add(beforeId);
          }
        }
        finalOrder.push(id);
        usedIds.add(id);
      } else if (visibleOrderFromLocal.includes(id)) {
        // Agar column visibleOrderFromLocal da bo'lsa, uning pozitsiyasini saqlaymiz
        // Lekin avval oldingi barcha column'lar qo'shilgan bo'lishi kerak
        const indexInLocal = visibleOrderFromLocal.indexOf(id);
        // Oldingi barcha column'lar qo'shilgan bo'lishi kerak
        for (let i = 0; i < indexInLocal; i++) {
          const prevId = visibleOrderFromLocal[i];
          if (!usedIds.has(prevId)) {
            finalOrder.push(prevId);
            usedIds.add(prevId);
          }
        }
        // Joriy column'ni qo'shamiz
        if (!usedIds.has(id)) {
          finalOrder.push(id);
          usedIds.add(id);
        }
      }
    });
    
    // visibleOrderFromLocal dagi qolgan column'larni qo'shamiz (agar ular hali qo'shilmagan bo'lsa)
    visibleOrderFromLocal.forEach((id) => {
      if (!usedIds.has(id)) {
        finalOrder.push(id);
        usedIds.add(id);
      }
    });
    
    onColumnOrderChange(finalOrder);
    
    onOpenChange(false);
  }, [localVisible, localOrder, columns, onVisibleColumnsChange, onColumnOrderChange, onOpenChange]);

  const handleReset = useCallback(() => {
    const allColumnIds = columns.map((col) => col.id);
    setLocalVisible(allColumnIds);
    setLocalOrder(allColumnIds);
  }, [columns]);

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  // Get ordered columns based on localOrder, lekin barcha column'larni ko'rsatish kerak
  // Avval original tartibda barcha column'larni ko'rsatamiz, lekin localOrder dagi column'lar tartibini saqlaymiz
  const orderedColumns = useMemo(() => {
    // Original column'lar tartibida barcha column'larni olamiz
    const allColumnsInOriginalOrder = columns.map((col) => col.id);
    
    // Final order ni yaratamiz
    const finalOrder: DataTableColumn<T>[] = [];
    const usedIds = new Set<string>();
    
    // Avval original tartibda column'larni ko'rib chiqamiz
    allColumnsInOriginalOrder.forEach((id) => {
      const column = columns.find((col) => col.id === id);
      if (!column) return;
      
      if (localOrder.includes(id)) {
        // Agar column localOrder da bo'lsa, uning pozitsiyasini saqlaymiz
        const indexInLocal = localOrder.indexOf(id);
        // Oldingi barcha column'lar qo'shilgan bo'lishi kerak
        for (let i = 0; i < indexInLocal; i++) {
          const prevId = localOrder[i];
          if (!usedIds.has(prevId)) {
            const prevColumn = columns.find((col) => col.id === prevId);
            if (prevColumn) {
              finalOrder.push(prevColumn);
              usedIds.add(prevId);
            }
          }
        }
        // Joriy column'ni qo'shamiz
        if (!usedIds.has(id)) {
          finalOrder.push(column);
          usedIds.add(id);
        }
      } else {
        // Agar column localOrder da bo'lmagan bo'lsa (yashirilgan), uning original pozitsiyasiga qo'yamiz
        // Lekin avval oldingi barcha column'lar qo'shilgan bo'lishi kerak
        const indexInOriginal = allColumnsInOriginalOrder.indexOf(id);
        for (let i = 0; i < indexInOriginal; i++) {
          const beforeId = allColumnsInOriginalOrder[i];
          if (!usedIds.has(beforeId)) {
            const beforeColumn = columns.find((col) => col.id === beforeId);
            if (beforeColumn) {
              finalOrder.push(beforeColumn);
              usedIds.add(beforeId);
            }
          }
        }
        // Joriy column'ni qo'shamiz
        if (!usedIds.has(id)) {
          finalOrder.push(column);
          usedIds.add(id);
        }
      }
    });
    
    // localOrder dagi qolgan column'larni qo'shamiz (agar ular hali qo'shilmagan bo'lsa)
    localOrder.forEach((id) => {
      if (!usedIds.has(id)) {
        const column = columns.find((col) => col.id === id);
        if (column) {
          finalOrder.push(column);
          usedIds.add(id);
        }
      }
    });
    
    return finalOrder;
  }, [columns, localOrder]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[400px] sm:w-[450px] p-0 flex flex-col">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="text-lg font-semibold">Устунларни бошқариш</SheetTitle>
          <SheetDescription className="text-sm text-gray-600 mt-1">
            Устунларни кўрсатиш/яшириш ва тартибни ўзгартириш
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-2">
            {orderedColumns.map((column, index) => {
              const isVisible = localVisible.includes(column.id);
              const isDragging = draggedIndex === index;
              const isDragOver = dragOverIndex === index;

              return (
                <div
                  key={column.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`
                    flex items-center gap-3 p-3 border rounded-lg cursor-move
                    transition-all
                    ${isDragging ? "opacity-50 bg-gray-100" : ""}
                    ${isDragOver ? "border-[#635bff] bg-[#635bff]/5" : "border-gray-200"}
                    hover:bg-gray-50 hover:border-gray-300
                  `}
                >
                  <GripVertical
                    size={16}
                    className="text-gray-400 cursor-grab active:cursor-grabbing flex-shrink-0"
                  />

                  <Checkbox
                    checked={isVisible}
                    onCheckedChange={() => handleToggleVisibility(column.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-gray-900">{column.label}</span>
                  </div>

                  {isVisible ? (
                    <Eye size={16} className="text-green-600 flex-shrink-0" />
                  ) : (
                    <EyeOff size={16} className="text-gray-400 flex-shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t bg-gray-50 flex gap-2 justify-end">
          <Button variant="outline" onClick={handleReset} className="h-9">
            Тихлаш
          </Button>
          <Button variant="outline" onClick={handleClose} className="h-9">
            Бекор қилиш
          </Button>
          <Button 
            onClick={handleSave} 
            className="bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
          >
            Сақлаш
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}) as <T>(props: ColumnVisibilityDialogProps<T>) => React.ReactElement;

(ColumnVisibilityDialog as any).displayName = "ColumnVisibilityDialog";

