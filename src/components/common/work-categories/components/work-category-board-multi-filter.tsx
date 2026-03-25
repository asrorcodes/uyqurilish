import { useMemo, useState, useEffect, useCallback } from "react";
import { useWorkCategoriesInfiniteQuery } from "../hooks/useWorkCategoriesInfiniteQuery";
import { WorkCategoryMultiSelectField } from "./work-category-multi-select-field";

const ALL_VALUE = "__ALL__";

export interface WorkCategoryBoardMultiFilterProps {
  /** Filtr holati: tanlangan kategoriya IDlari (string), bo‘sh = барчаси */
  workCategoryIds?: string[];
  onWorkCategoryIdsChange: (ids: string[]) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Kanban board: kategoriya filtri + server qidiruv + infinite scroll + «Барчаси».
 */
export function WorkCategoryBoardMultiFilter({
  workCategoryIds,
  onWorkCategoryIdsChange,
  placeholder = "Категория",
  className,
}: WorkCategoryBoardMultiFilterProps) {
  const [categorySearch, setCategorySearch] = useState("");
  const [categorySearchDebounced, setCategorySearchDebounced] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setCategorySearchDebounced(categorySearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [categorySearch]);

  const {
    data: categoriesPages,
    isLoading: categoriesLoading,
    hasNextPage: categoriesHasNextPage,
    fetchNextPage: fetchCategoriesNextPage,
    isFetchingNextPage: categoriesFetchingNextPage,
  } = useWorkCategoriesInfiniteQuery({
    search: categorySearchDebounced,
    scope: "board",
  });

  const categories = useMemo(
    () => categoriesPages?.pages.flatMap((page) => page.data ?? []) ?? [],
    [categoriesPages],
  );

  const comboValues = useMemo(() => {
    if (!workCategoryIds || workCategoryIds.length === 0) {
      return [ALL_VALUE];
    }
    return workCategoryIds;
  }, [workCategoryIds]);

  const handleChange = useCallback(
    (vals: string[]) => {
      if (!vals || vals.length === 0) {
        onWorkCategoryIdsChange([]);
        return;
      }

      if (vals.includes(ALL_VALUE)) {
        const hadPrev = !!workCategoryIds && workCategoryIds.length > 0;

        if (!hadPrev) {
          const clean = vals.filter((v) => v !== ALL_VALUE);
          onWorkCategoryIdsChange(clean);
          return;
        }

        onWorkCategoryIdsChange([]);
        return;
      }

      onWorkCategoryIdsChange(vals);
    },
    [workCategoryIds, onWorkCategoryIdsChange],
  );

  const handleLoadMore = useCallback(() => {
    if (categoriesHasNextPage && !categoriesFetchingNextPage) {
      void fetchCategoriesNextPage();
    }
  }, [categoriesHasNextPage, categoriesFetchingNextPage, fetchCategoriesNextPage]);

  return (
    <WorkCategoryMultiSelectField
      values={comboValues}
      onChange={handleChange}
      categories={categories}
      hasMore={Boolean(categoriesHasNextPage)}
      isLoadingMore={categoriesFetchingNextPage}
      onLoadMore={handleLoadMore}
      onSearchChange={setCategorySearch}
      placeholder={categoriesLoading ? "Юкланмоқда..." : placeholder}
      className={className}
      includeAllOption
    />
  );
}
