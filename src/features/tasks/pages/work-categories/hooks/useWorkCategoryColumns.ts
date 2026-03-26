import { useState, useEffect, useMemo, useRef } from "react";
import type { DataTableColumn } from "@/components/common/data-table/types";

const STORAGE_KEY = "work-categories-table-columns";

// localStorage'dan boshlang'ich state'ni yuklash
const getInitialState = (allColumnIds: string[]) => {
  try {
    const savedVisibility = localStorage.getItem(`${STORAGE_KEY}-visibility`);
    const savedOrder = localStorage.getItem(`${STORAGE_KEY}-order`);

    let initialVisible: string[] = allColumnIds;
    let initialOrder: string[] = allColumnIds;

    if (savedVisibility) {
      const parsed = JSON.parse(savedVisibility);
      // Faqat valid visible column'larni ishlatamiz, missing column'larni qo'shmaslik kerak
      // Agar column savedVisibility da yo'q bo'lsa, bu uni yashirilgan deb hisoblash kerak
      const validVisible = parsed.filter((id: string) => allColumnIds.includes(id));
      initialVisible = validVisible;
    }

    if (savedOrder) {
      const parsed = JSON.parse(savedOrder);
      // Faqat valid order column'larni ishlatamiz, missing column'larni qo'shmaslik kerak
      const validOrder = parsed.filter((id: string) => allColumnIds.includes(id));
      initialOrder = validOrder;
    }

    return { initialVisible, initialOrder };
  } catch (error) {
    console.error("Failed to load column settings:", error);
    return {
      initialVisible: allColumnIds,
      initialOrder: allColumnIds,
    };
  }
};

export const useWorkCategoryColumns = (columns: DataTableColumn<any>[]) => {
  // Memoize column IDs as string to compare
  const columnIds = useMemo(() => columns.map((col) => col.id).sort().join(","), [columns]);
  const columnIdsArray = useMemo(() => columns.map((col) => col.id), [columns]);

  // Boshlang'ich state'ni localStorage'dan yuklash
  const { initialVisible, initialOrder } = useMemo(
    () => getInitialState(columnIdsArray),
    [columnIdsArray]
  );

  const [visibleColumns, setVisibleColumns] = useState<string[]>(initialVisible);
  const [columnOrder, setColumnOrder] = useState<string[]>(initialOrder);
  const prevColumnIdsRef = useRef<string>("");

  useEffect(() => {
    // Only update if column IDs actually changed
    if (prevColumnIdsRef.current === columnIds) {
      return;
    }
    
    prevColumnIdsRef.current = columnIds;
    const allColumnIds = columnIdsArray;
    
    try {
      const savedVisibility = localStorage.getItem(`${STORAGE_KEY}-visibility`);
      const savedOrder = localStorage.getItem(`${STORAGE_KEY}-order`);

      if (savedVisibility) {
        const parsed = JSON.parse(savedVisibility);
        // Faqat valid visible column'larni ishlatamiz, missing column'larni qo'shmaslik kerak
        // Agar column savedVisibility da yo'q bo'lsa, bu uni yashirilgan deb hisoblash kerak
        const validVisible = parsed.filter((id: string) => allColumnIds.includes(id));
        setVisibleColumns(validVisible);
      } else {
        setVisibleColumns(allColumnIds);
      }

      if (savedOrder) {
        const parsed = JSON.parse(savedOrder);
        // Faqat valid order column'larni ishlatamiz, missing column'larni qo'shmaslik kerak
        const validOrder = parsed.filter((id: string) => allColumnIds.includes(id));
        setColumnOrder(validOrder);
      } else {
        setColumnOrder(allColumnIds);
      }
    } catch (error) {
      console.error("Failed to load column settings:", error);
      setVisibleColumns(allColumnIds);
      setColumnOrder(allColumnIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnIds]); // Only depend on columnIds string - columnIdsArray is derived from it

  const handleVisibleColumnsChange = (visible: string[]) => {
    setVisibleColumns(visible);
    // Visibility o'zgarganda, order ni ham yangilaymiz (faqat visible column'lar bilan)
    const currentOrder = columnOrder.filter((id) => visible.includes(id));
    const missingInOrder = visible.filter((id) => !currentOrder.includes(id));
    
    // missingInOrder dagi column'larni original tartibda qo'shamiz
    // Avval original column'lar tartibida missingInOrder ni tartiblaymiz
    const allColumnIds = columnIdsArray;
    const orderedMissing = allColumnIds.filter((id) => missingInOrder.includes(id));
    
    // Endi currentOrder va orderedMissing ni birlashtiramiz
    // Lekin orderedMissing dagi column'larni to'g'ri pozitsiyaga qo'yamiz
    const newOrder: string[] = [];
    const usedIds = new Set<string>();
    
    // Avval original tartibda column'larni ko'rib chiqamiz
    allColumnIds.forEach((id) => {
      if (!visible.includes(id)) {
        // Yashirilgan column'lar - o'tkazib yuboramiz
        return;
      }
      
      if (currentOrder.includes(id)) {
        // Agar column currentOrder da bo'lsa, uning pozitsiyasini saqlaymiz
        const indexInCurrent = currentOrder.indexOf(id);
        // Oldingi barcha column'lar qo'shilgan bo'lishi kerak
        for (let i = 0; i < indexInCurrent; i++) {
          const prevId = currentOrder[i];
          if (!usedIds.has(prevId) && visible.includes(prevId)) {
            // Oldingi column'ni original pozitsiyasiga qo'yamiz
            const prevIndexInOriginal = allColumnIds.indexOf(prevId);
            for (let j = 0; j < prevIndexInOriginal; j++) {
              const beforePrevId = allColumnIds[j];
              if (!usedIds.has(beforePrevId) && visible.includes(beforePrevId) && !currentOrder.includes(beforePrevId)) {
                newOrder.push(beforePrevId);
                usedIds.add(beforePrevId);
              }
            }
            newOrder.push(prevId);
            usedIds.add(prevId);
          }
        }
        newOrder.push(id);
        usedIds.add(id);
      } else if (orderedMissing.includes(id)) {
        // Agar yangi qo'shilgan column bo'lsa, uning original pozitsiyasiga qo'yamiz
        const indexInOriginal = allColumnIds.indexOf(id);
        for (let i = 0; i < indexInOriginal; i++) {
          const beforeId = allColumnIds[i];
          if (!usedIds.has(beforeId) && visible.includes(beforeId)) {
            newOrder.push(beforeId);
            usedIds.add(beforeId);
          }
        }
        newOrder.push(id);
        usedIds.add(id);
      }
    });
    
    // currentOrder dagi qolgan column'larni qo'shamiz
    currentOrder.forEach((id) => {
      if (!usedIds.has(id) && visible.includes(id)) {
        newOrder.push(id);
        usedIds.add(id);
      }
    });
    
    setColumnOrder(newOrder);
    localStorage.setItem(`${STORAGE_KEY}-visibility`, JSON.stringify(visible));
    localStorage.setItem(`${STORAGE_KEY}-order`, JSON.stringify(newOrder));
  };

  const handleColumnOrderChange = (order: string[]) => {
    setColumnOrder(order);
    localStorage.setItem(`${STORAGE_KEY}-order`, JSON.stringify(order));
  };

  return {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange: handleVisibleColumnsChange,
    onColumnOrderChange: handleColumnOrderChange,
  };
};

