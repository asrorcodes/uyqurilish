import { useState, useEffect, useMemo, useRef } from "react";
import type { DataTableColumn } from "@/components/common/data-table/types";

const STORAGE_KEY = "accountant-staffs-table-columns";

// localStorage'dan boshlang'ich state'ni yuklash
const getInitialState = (allColumnIds: string[], storageKey: string) => {
  try {
    const savedVisibility = localStorage.getItem(`${storageKey}-visibility`);
    const savedOrder = localStorage.getItem(`${storageKey}-order`);

    let initialVisible: string[] = allColumnIds;
    let initialOrder: string[] = allColumnIds;

    if (savedVisibility) {
      const parsed = JSON.parse(savedVisibility);
      const validVisible = parsed.filter((id: string) =>
        allColumnIds.includes(id),
      );
      initialVisible = validVisible;
    }

    if (savedOrder) {
      const parsed = JSON.parse(savedOrder);
      const validOrder = parsed.filter((id: string) =>
        allColumnIds.includes(id),
      );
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

export const useStaffColumns = (
  columns: DataTableColumn<any>[],
  tab?: string,
) => {
  const currentStorageKey = tab ? `${STORAGE_KEY}-${tab}` : STORAGE_KEY;

  // Memoize column IDs as string to compare (source of truth for order)
  const columnIdsArray = useMemo(() => columns.map((col) => col.id), [columns]);
  const columnIdsString = useMemo(
    () => [...columnIdsArray].sort().join(","),
    [columnIdsArray],
  );

  // Boshlang'ich state'ni localStorage'dan yuklash
  const { initialVisible, initialOrder } = useMemo(
    () => getInitialState(columnIdsArray, currentStorageKey),
    [columnIdsArray, currentStorageKey],
  );

  const [visibleColumns, setVisibleColumns] =
    useState<string[]>(initialVisible);
  const [columnOrder, setColumnOrder] = useState<string[]>(initialOrder);
  const prevColumnIdsRef = useRef<string>("");

  useEffect(() => {
    // Only update if column IDs actually changed
    if (prevColumnIdsRef.current === columnIdsString) {
      return;
    }

    prevColumnIdsRef.current = columnIdsString;
    const allColumnIds = columnIdsArray;

    try {
      const savedVisibility = localStorage.getItem(
        `${currentStorageKey}-visibility`,
      );
      const savedOrder = localStorage.getItem(`${currentStorageKey}-order`);

      if (savedVisibility) {
        const parsed = JSON.parse(savedVisibility);
        const validVisible = parsed.filter((id: string) =>
          allColumnIds.includes(id),
        );
        setVisibleColumns(validVisible);
      } else {
        setVisibleColumns(allColumnIds);
      }

      if (savedOrder) {
        const parsed = JSON.parse(savedOrder);
        const validOrder = parsed.filter((id: string) =>
          allColumnIds.includes(id),
        );
        setColumnOrder(validOrder);
      } else {
        setColumnOrder(allColumnIds);
      }
    } catch (error) {
      console.error("Failed to load column settings:", error);
      setVisibleColumns(allColumnIds);
      setColumnOrder(allColumnIds);
    }
  }, [columnIdsString, columnIdsArray, currentStorageKey]);

  const handleVisibleColumnsChange = (visible: string[]) => {
    setVisibleColumns(visible);
    // Visibility o'zgarganda, order ni ham yangilaymiz (faqat visible column'lar bilan)
    const currentOrder = columnOrder.filter((id) => visible.includes(id));
    const missingInOrder = visible.filter((id) => !currentOrder.includes(id));

    const allColumnIds = columnIdsArray;
    const orderedMissing = allColumnIds.filter((id) =>
      missingInOrder.includes(id),
    );

    const newOrder: string[] = [];
    const usedIds = new Set<string>();

    allColumnIds.forEach((id) => {
      if (!visible.includes(id)) return;

      if (currentOrder.includes(id)) {
        const indexInCurrent = currentOrder.indexOf(id);
        for (let i = 0; i < indexInCurrent; i++) {
          const prevId = currentOrder[i];
          if (!usedIds.has(prevId) && visible.includes(prevId)) {
            const prevIndexInOriginal = allColumnIds.indexOf(prevId);
            for (let j = 0; j < prevIndexInOriginal; j++) {
              const beforePrevId = allColumnIds[j];
              if (
                !usedIds.has(beforePrevId) &&
                visible.includes(beforePrevId) &&
                !currentOrder.includes(beforePrevId)
              ) {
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

    currentOrder.forEach((id) => {
      if (!usedIds.has(id) && visible.includes(id)) {
        newOrder.push(id);
        usedIds.add(id);
      }
    });

    setColumnOrder(newOrder);
    localStorage.setItem(
      `${currentStorageKey}-visibility`,
      JSON.stringify(visible),
    );
    localStorage.setItem(
      `${currentStorageKey}-order`,
      JSON.stringify(newOrder),
    );
  };

  const handleColumnOrderChange = (order: string[]) => {
    setColumnOrder(order);
    localStorage.setItem(`${currentStorageKey}-order`, JSON.stringify(order));
  };

  return {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange: handleVisibleColumnsChange,
    onColumnOrderChange: handleColumnOrderChange,
    storageKey: currentStorageKey,
  };
};
