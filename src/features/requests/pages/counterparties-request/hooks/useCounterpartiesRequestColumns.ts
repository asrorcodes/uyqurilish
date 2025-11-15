import { useState, useEffect, useCallback } from "react";
import type { DataTableColumn } from "@/components/common/DataTable/types";

export const useCounterpartiesRequestColumns = (initialColumns: DataTableColumn<any>[]) => {
  const storageKey = "counterparties-request-table-columns";
  const storageOrderKey = "counterparties-request-table-columns-order";

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    try {
      const savedVisibility = localStorage.getItem(storageKey);
      return savedVisibility ? JSON.parse(savedVisibility) : initialColumns.map((col) => col.id);
    } catch (error) {
      console.error("Error loading column visibility from localStorage:", error);
      return initialColumns.map((col) => col.id);
    }
  });

  const [columnOrder, setColumnOrder] = useState<string[]>(() => {
    try {
      const savedOrder = localStorage.getItem(storageOrderKey);
      return savedOrder ? JSON.parse(savedOrder) : initialColumns.map((col) => col.id);
    } catch (error) {
      console.error("Error loading column order from localStorage:", error);
      return initialColumns.map((col) => col.id);
    }
  });

  // Ensure initial columns are always present in order and visibility
  useEffect(() => {
    const initialColumnIds = initialColumns.map(col => col.id);

    // Update order: add new columns, remove old ones, maintain existing order
    setColumnOrder(prevOrder => {
      const newOrder = prevOrder.filter(id => initialColumnIds.includes(id));
      initialColumnIds.forEach(id => {
        if (!newOrder.includes(id)) {
          newOrder.push(id);
        }
      });
      return newOrder;
    });

    // Update visibility: add new columns, remove old ones, maintain existing visibility status
    setVisibleColumns(prevVisibility => {
      const newVisibility = prevVisibility.filter(id => initialColumnIds.includes(id));
      initialColumnIds.forEach(id => {
        if (!newVisibility.includes(id)) {
          newVisibility.push(id); // Default to visible for new columns
        }
      });
      return newVisibility;
    });
  }, [initialColumns]);


  const onVisibleColumnsChange = useCallback((newVisibleColumns: string[]) => {
    setVisibleColumns(newVisibleColumns);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newVisibleColumns));
    } catch (error) {
      console.error("Error saving column visibility to localStorage:", error);
    }
  }, []);

  const onColumnOrderChange = useCallback((newColumnOrder: string[]) => {
    setColumnOrder(newColumnOrder);
    try {
      localStorage.setItem(storageOrderKey, JSON.stringify(newColumnOrder));
    } catch (error) {
      console.error("Error saving column order to localStorage:", error);
    }
  }, []);

  return {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  };
};

