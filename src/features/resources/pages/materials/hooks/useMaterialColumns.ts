import { useState, useEffect, useMemo, useRef } from "react";

export function useMaterialColumns(columns: Array<{ id: string }>) {
  const storageKey = "materials-table-columns";

  // Column IDs ni string sifatida saqlash (optimizatsiya uchun)
  const columnIds = useMemo(
    () =>
      columns
        .map((col) => col.id)
        .sort()
        .join(","),
    [columns],
  );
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

    // Default: barcha column'larni ko'rsatamiz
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

  // Column IDs o'zgarganda yoki saqlangan tartibda yetishmayotgan ustunlar bo'lsa state'ni yangilash
  useEffect(() => {
    const currentColumnIds = columns.map((col) => col.id);

    // 1. Yangi ustunlarni aniqlash (State'da yo'q lekin prop'da bor)
    const missingInOrder = currentColumnIds.filter(
      (id) => !columnOrder.includes(id),
    );

    // 2. O'chirilgan ustunlarni aniqlash (State'da bor lekin prop'da yo'q)
    const removedFromProp = columnOrder.filter(
      (id) => !currentColumnIds.includes(id),
    );

    // unitPrice Смета (planAmount) dan keyin bo‘lishi kerak; agar boshqa joyda bo‘lsa, config tartibiga keltiramiz
    const planAmountIdx = columnOrder.indexOf("planAmount");
    const unitPriceIdx = columnOrder.indexOf("unitPrice");
    const unitPriceOrderWrong =
      planAmountIdx !== -1 &&
      unitPriceIdx !== -1 &&
      unitPriceIdx !== planAmountIdx + 1;

    if (
      missingInOrder.length > 0 ||
      removedFromProp.length > 0 ||
      unitPriceOrderWrong
    ) {
      if (columnIds !== columnIdsRef.current) {
        columnIdsRef.current = columnIds;
      }

      // Yangi tartibni shakllantirish: o'chirilganlarni olib tashlaymiz va yangilarni oxiriga qo'shamiz
      let updatedColumnOrder = columnOrder.filter((id) =>
        currentColumnIds.includes(id),
      );

      if (missingInOrder.length > 0) {
        updatedColumnOrder = [...updatedColumnOrder, ...missingInOrder];
      }

      // Agar unitPrice tartibi buzilgan bo'lsa, uni to'g'rilaymiz
      if (unitPriceOrderWrong) {
        const tempOrder = updatedColumnOrder.filter((id) => id !== "unitPrice");
        const pIdx = tempOrder.indexOf("planAmount");
        if (pIdx !== -1) {
          tempOrder.splice(pIdx + 1, 0, "unitPrice");
          updatedColumnOrder = tempOrder;
        }
      }

      // Visibility ni ham yangilaymiz: faqat mavjudlarini qoldiramiz va yangilarni qo'shamiz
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

    // Visibility o'zgarganda column order'ni o'zgartirmaymiz,
    // chunki order barcha (yashirin va ko'rinadigan) ustunlarni o'z ichiga olishi kerak.
    // Faqat agar yangi visible column'lar orasida kutilmagan ID bo'lsa, uni orderga qo'shishimiz mumkin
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

    // localStorage ga saqlash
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
    // Column Visibility dialogidan kelayotgan newOrder barcha ustunlarni o'z ichiga olmaydi (faqat visible bo'lganlarni yuborishi mumkin)
    // Shuning uchun biz mavjud butun orderni saqlab qolgan holda, faqat ko'rinadiganlar tartibini yangilaymiz
    const currentColumnIds = columns.map((c) => c.id);
    const missingInNewOrder = currentColumnIds.filter(
      (id) => !newOrder.includes(id),
    );

    const fullOrder = [...newOrder, ...missingInNewOrder];
    setColumnOrder(fullOrder);

    // localStorage ga saqlash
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
