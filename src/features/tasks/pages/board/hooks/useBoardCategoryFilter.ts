import { useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "board-selected-category-ids";

/**
 * Доскада категория фильтри: танланган категория ID лар ва localStorage синхронизацияси.
 * Категориялар юклангач сақланган ID ларни тиклаш ёки барча категорияни танлаш.
 */
export function useBoardCategoryFilter(_categories: { id: number }[]) {
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [categoryFilterInitialized, setCategoryFilterInitialized] =
    useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as number[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Kategoriya ma'lumotlari hali yuklanmagan bo'lishi mumkin,
          // shuning uchun barcha ID larni saqlab turamiz.
          setSelectedCategoryIds(parsed);
        }
      }
    } catch (error) {
      console.error("Error reading selected category IDs:", error);
    } finally {
      // Har qanday holatda ham initsializatsiya qilinganligini belgilaymiz
      setCategoryFilterInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !categoryFilterInitialized) return;
    try {
      if (selectedCategoryIds.length > 0) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(selectedCategoryIds),
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error("Error saving selected category IDs:", error);
    }
  }, [selectedCategoryIds, categoryFilterInitialized]);

  // Uchinchi useEffect kerak emas, chunki biz default holatda [] bo'lishini xohlaymiz
  // va [] bo'lsa barchasini ko'rsatadi.

  const handleCategoryFilterChange = useCallback((categoryIds: number[]) => {
    setSelectedCategoryIds(categoryIds);
  }, []);

  return {
    selectedCategoryIds,
    setSelectedCategoryIds,
    categoryFilterInitialized,
    handleCategoryFilterChange,
  };
}
