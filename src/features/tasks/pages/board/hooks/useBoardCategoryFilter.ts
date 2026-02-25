import { useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "board-selected-category-ids";

/**
 * Доскада категория фильтри: танланган категория ID лар ва localStorage синхронизацияси.
 * Категориялар юклангач сақланган ID ларни тиклаш ёки барча категорияни танлаш.
 */
export function useBoardCategoryFilter(categories: { id: number }[]) {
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
          setSelectedCategoryIds(parsed);
          setCategoryFilterInitialized(true);
        }
      }
    } catch (error) {
      console.error(
        "Error reading selected category IDs from localStorage:",
        error,
      );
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
      console.error(
        "Error saving selected category IDs to localStorage:",
        error,
      );
    }
  }, [selectedCategoryIds, categoryFilterInitialized]);

  useEffect(() => {
    if (!categoryFilterInitialized || !categories?.length) return;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as number[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validIds = parsed.filter((id) =>
            categories.some((c) => c.id === id),
          );
          if (validIds.length > 0) {
            setSelectedCategoryIds(validIds);
            setCategoryFilterInitialized(true);
            return;
          }
        }
      } catch (error) {
        console.error("Error parsing stored category IDs:", error);
      }
    }
    setSelectedCategoryIds(categories.map((c) => c.id));
    setCategoryFilterInitialized(true);
  }, [categories, categoryFilterInitialized]);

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
