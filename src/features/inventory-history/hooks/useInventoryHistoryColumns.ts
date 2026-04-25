import { useState, useEffect, useMemo, useRef } from "react";

export function useInventoryHistoryColumns(columns: Array<{ id: string }>) {
  const storageKey = "inventory-history-table-columns";

  const columnIds = useMemo(
    () =>
      columns
        .map((col) => col.id)
        .sort()
        .join(","),
    [columns],
  );
  const columnIdsRef = useRef<string>(columnIds);

  const getInitialState = () => {
    try {
      const savedVisibility = localStorage.getItem(`${storageKey}-visibility`);
      const savedOrder = localStorage.getItem(`${storageKey}-order`);

      if (savedVisibility && savedOrder) {
        const visibleColumns = JSON.parse(savedVisibility) as string[];
        const columnOrder = JSON.parse(savedOrder) as string[];

        const validVisibleColumns = visibleColumns.filter((id) =>
          columns.some((col) => col.id === id),
        );
        const validColumnOrder = columnOrder.filter((id) =>
          columns.some((col) => col.id === id),
        );

        return {
          visibleColumns:
            validVisibleColumns.length > 0
              ? validVisibleColumns
              : columns.map((col) => col.id),
          columnOrder:
            validColumnOrder.length > 0
              ? validColumnOrder
              : columns.map((col) => col.id),
        };
      }
    } catch (error) {
      console.error("Error loading column settings:", error);
    }

    return {
      visibleColumns: columns.map((col) => col.id),
      columnOrder: columns.map((col) => col.id),
    };
  };

  const initialState = getInitialState();
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    initialState.visibleColumns,
  );
  const [columnOrder, setColumnOrder] = useState<string[]>(
    initialState.columnOrder,
  );

  useEffect(() => {
    const currentColumnIds = columns.map((col) => col.id);
    const missingInOrder = currentColumnIds.filter(
      (id) => !columnOrder.includes(id),
    );
    const removedFromProp = columnOrder.filter(
      (id) => !currentColumnIds.includes(id),
    );

    if (missingInOrder.length > 0 || removedFromProp.length > 0) {
      if (columnIds !== columnIdsRef.current) {
        columnIdsRef.current = columnIds;
      }

      let updatedColumnOrder = columnOrder.filter((id) =>
        currentColumnIds.includes(id),
      );

      if (missingInOrder.length > 0) {
        updatedColumnOrder = [...updatedColumnOrder, ...missingInOrder];
      }

      const updatedVisibleColumns = [
        ...visibleColumns.filter((id) => currentColumnIds.includes(id)),
        ...missingInOrder,
      ];

      setVisibleColumns(updatedVisibleColumns);
      setColumnOrder(updatedColumnOrder);

      try {
        localStorage.setItem(
          `${storageKey}-visibility`,
          JSON.stringify(updatedVisibleColumns),
        );
        localStorage.setItem(
          `${storageKey}-order`,
          JSON.stringify(updatedColumnOrder),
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

    const currentColumnIds = columns.map((c) => c.id);
    const missingInOrder = newVisibleColumns.filter(
      (id) => !columnOrder.includes(id) && currentColumnIds.includes(id),
    );

    if (missingInOrder.length > 0) {
      const updatedOrder = [...columnOrder, ...missingInOrder];
      setColumnOrder(updatedOrder);

      try {
        localStorage.setItem(
          `${storageKey}-order`,
          JSON.stringify(updatedOrder),
        );
      } catch (e) {
        console.error("Error saving order:", e);
      }
    }

    try {
      localStorage.setItem(
        `${storageKey}-visibility`,
        JSON.stringify(newVisibleColumns),
      );
    } catch (error) {
      console.error("Error saving column settings:", error);
    }
  };

  const handleColumnOrderChange = (newOrder: string[]) => {
    const currentColumnIds = columns.map((c) => c.id);
    const missingInNewOrder = currentColumnIds.filter(
      (id) => !newOrder.includes(id),
    );

    const fullOrder = [...newOrder, ...missingInNewOrder];
    setColumnOrder(fullOrder);

    try {
      localStorage.setItem(`${storageKey}-order`, JSON.stringify(fullOrder));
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
