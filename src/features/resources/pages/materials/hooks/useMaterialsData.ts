import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { materialsGet } from "../api/materialApi";
import type { MaterialItem } from "../types/material";

const PAGE_SIZE = 20;
const MATERIALS_DATA_KEY = "materials-data";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

export interface UseMaterialsDataOptions {
  /** Scroll qilinadigan konteyner (jadval wrapper). Berilmasa viewport ishlatiladi. */
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
}

export const useMaterialsData = (options: UseMaterialsDataOptions = {}) => {
  const { scrollRootRef } = options;
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<string[]>([]);
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);
  const observerRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const queryKey = useMemo(
    () => [
      MATERIALS_DATA_KEY,
      debouncedSearchQuery.trim(),
      selectedBuilding,
      selectedCategory,
      selectedUnit,
      sorts,
    ],
    [
      debouncedSearchQuery,
      selectedBuilding,
      selectedCategory,
      selectedUnit,
      sorts,
    ],
  );

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) =>
      materialsGet(
        {
          page: pageParam as number,
          size: PAGE_SIZE,
          search: debouncedSearchQuery.trim() || undefined,
          type: "MATERIAL",
          sourceId: selectedBuilding.length > 0 ? selectedBuilding : undefined,
          workCategoryId:
            selectedCategory.length > 0 ? selectedCategory : undefined,
          unitId: selectedUnit.length > 0 ? selectedUnit : undefined,
          sorts: sorts.length > 0 ? sorts : undefined,
        },
        signal,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce((sum, page) => sum + (page.data?.length ?? 0), 0);
      return loaded < total ? allPages.length : undefined;
    },
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const allData = useMemo<MaterialItem[]>(
    () =>
      query.data?.pages.flatMap((page) =>
        (page.data || []).map((item) => ({ ...item, id: item.resourceTypeId })),
      ) ?? [],
    [query.data],
  );
  const totalCount = query.data?.pages[0]?.metadata?.total ?? 0;
  const hasMore = Boolean(query.hasNextPage);
  const loading = query.isLoading;
  const loadingMore = query.isFetchingNextPage;
  const error =
    (query.error as any)?.response?.data?.message ||
    (query.error as Error | null)?.message ||
    null;

  useEffect(() => {
    const el = observerRef.current;
    const root = scrollRootRef?.current ?? null;
    if (!el || !hasMore || loading || loadingMore || error) return;
    if (scrollRootRef && !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          hasMore &&
          !loading &&
          !loadingMore &&
          !error
        ) {
          void query.fetchNextPage();
        }
      },
      {
        root: root,
        rootMargin: "100px",
        threshold: 0,
      },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, error, allData.length, scrollRootRef, query]);

  const refetch = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: [MATERIALS_DATA_KEY],
    });
  }, [queryClient]);

  const retryLoadMore = useCallback(() => {
    if (!loadingMore && query.hasNextPage) {
      void query.fetchNextPage();
    }
  }, [loadingMore, query]);

  const handleBuildingChange = useCallback((value: string[]) => {
    setSelectedBuilding(value);
  }, []);

  const handleCategoryChange = useCallback((value: string[]) => {
    setSelectedCategory(value);
  }, []);

  const handleUnitChange = useCallback((value: string[]) => {
    setSelectedUnit(value);
  }, []);

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
    },
    [],
  );

  return {
    searchQuery,
    setSearchQuery,
    selectedBuilding,
    selectedCategory,
    selectedUnit,
    sorts,
    setSorts,
    allData,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    error,
    observerRef,
    refetch,
    retryLoadMore,
    handleBuildingChange,
    handleCategoryChange,
    handleUnitChange,
    handleSortChange,
  };
};
