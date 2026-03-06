import { useState, useEffect, useMemo, useRef } from "react";

export function useMaterialColumns(columns: Array<{ id: string }>) {
  const storageKey = "materials-table-columns";
  
  // Column IDs ni string sifatida saqlash (optimizatsiya uchun)
  const columnIds = useMemo(() => columns.map((col) => col.id).sort().join(","), [columns]);
  const columnIdsRef = useRef<string>(columnIds);

  // Initial state ni to'g'ridan-to'g'ri localStorage dan yuklash
  const getInitialState = () => {
    try {
      const savedVisibility = localStorage.getItem(`${storageKey}-visibility`);
      const savedOrder = localStorage.getItem(`${storageKey}-order`);

      if (savedVisibility && savedOrder) {
        const visibleColumns = JSON.parse(savedVisibility) as string[];
        const columnOrder = JSON.parse(savedOrder) as string[];

        // Faqat mavjud column ID'larni qabul qilamiz
        const validVisibleColumns = visibleColumns.filter((id) =>
          columns.some((col) => col.id === id)
        );
        const validColumnOrder = columnOrder.filter((id) =>
          columns.some((col) => col.id === id)
        );

        return {
          visibleColumns: validVisibleColumns.length > 0 ? validVisibleColumns : columns.map((col) => col.id),
          columnOrder: validColumnOrder.length > 0 ? validColumnOrder : columns.map((col) => col.id),
        };
      }
    } catch (error) {
      console.error("Error loading column settings:", error);
    }

    // Default: barcha column'larni ko'rsatamiz
    return {
      visibleColumns: columns.map((col) => col.id),
      columnOrder: columns.map((col) => col.id),
    };
  };

  const initialState = getInitialState();
  const [visibleColumns, setVisibleColumns] = useState<string[]>(initialState.visibleColumns);
  const [columnOrder, setColumnOrder] = useState<string[]>(initialState.columnOrder);

  // Column IDs o'zgarganda yoki saqlangan tartibda yetishmayotgan ustunlar bo'lsa state'ni yangilash
  useEffect(() => {
    const currentColumnIds = columns.map((col) => col.id);
    const newVisibleColumns = visibleColumns.filter((id) =>
      currentColumnIds.includes(id)
    );
    const newColumnOrder = columnOrder.filter((id) =>
      currentColumnIds.includes(id)
    );
    const missingInVisible = currentColumnIds.filter(
      (id) => !newVisibleColumns.includes(id)
    );
    const missingInOrder = currentColumnIds.filter(
      (id) => !newColumnOrder.includes(id)
    );

    // unitPrice Смета (planAmount) dan keyin bo‘lishi kerak; agar boshqa joyda bo‘lsa, config tartibiga keltiramiz
    const planAmountIdx = newColumnOrder.indexOf("planAmount");
    const unitPriceIdx = newColumnOrder.indexOf("unitPrice");
    const unitPriceOrderWrong =
      planAmountIdx !== -1 &&
      unitPriceIdx !== -1 &&
      unitPriceIdx !== planAmountIdx + 1;

    if (
      missingInVisible.length > 0 ||
      missingInOrder.length > 0 ||
      unitPriceOrderWrong
    ) {
      if (columnIds !== columnIdsRef.current) {
        columnIdsRef.current = columnIds;
      }
      const updatedVisibleColumns = [...newVisibleColumns, ...missingInVisible];
      const updatedColumnOrder =
        missingInOrder.length > 0 || unitPriceOrderWrong
          ? currentColumnIds
          : newColumnOrder;

      setVisibleColumns(updatedVisibleColumns);
      setColumnOrder(updatedColumnOrder);

      try {
        localStorage.setItem(
          `${storageKey}-visibility`,
          JSON.stringify(updatedVisibleColumns)
        );
        localStorage.setItem(
          `${storageKey}-order`,
          JSON.stringify(updatedColumnOrder)
        );
      } catch (error) {
        console.error("Error saving column settings:", error);
      }
    } else if (columnIds !== columnIdsRef.current) {
      columnIdsRef.current = columnIds;
    }
  }, [columnIds, columns, visibleColumns, columnOrder]);

  const handleVisibleColumnsChange = (newVisibleColumns: string[]) => {
    setVisibleColumns(newVisibleColumns);
    
    // Column order'ni ham yangilash - faqat visible column'larni saqlaymiz
    // va ularning original pozitsiyalarini saqlaymiz
    const originalOrder = columns.map((col) => col.id);
    
    // Har bir yangi visible column uchun uning original pozitsiyasini topamiz
    const finalOrder: string[] = [];
    const usedIds = new Set<string>();
    
    // Avval original order bo'yicha visible column'larni qo'shamiz
    originalOrder.forEach((id) => {
      if (newVisibleColumns.includes(id) && !usedIds.has(id)) {
        finalOrder.push(id);
        usedIds.add(id);
      }
    });
    
    setColumnOrder(finalOrder);
    
    // localStorage ga saqlash
    try {
      localStorage.setItem(
        `${storageKey}-visibility`,
        JSON.stringify(newVisibleColumns)
      );
      localStorage.setItem(
        `${storageKey}-order`,
        JSON.stringify(finalOrder)
      );
    } catch (error) {
      console.error("Error saving column settings:", error);
    }
  };

  const handleColumnOrderChange = (newOrder: string[]) => {
    setColumnOrder(newOrder);
    
    // localStorage ga saqlash
    try {
      localStorage.setItem(
        `${storageKey}-order`,
        JSON.stringify(newOrder)
      );
    } catch (error) {
      console.error("Error saving column order:", error);
    }
  };

  return {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange: handleVisibleColumnsChange,
    onColumnOrderChange: handleColumnOrderChange,
  };
}

