/**
 * Instrumentlar ro'yxati – filtrlash, sahifalash (infinite scroll), instrumentsGet.
 * Filter/sort o'zgarganda page 0. observerRef ni jadval pastidagi sentinel div ga ref qilib bering.
 */
import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { instrumentsGet } from "../api/instrumentapi";
import type { InstrumentItem } from "../types/instrumentTypes";

const PAGE_SIZE = 20;
const INSTRUMENTS_DATA_KEY = "instruments-data";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

export interface UseInstrumentsDataOptions {
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
}

export const useInstrumentsData = (options: UseInstrumentsDataOptions = {}) => {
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
      INSTRUMENTS_DATA_KEY,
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
    queryFn: ({ pageParam }) =>
      instrumentsGet({
        page: pageParam as number,
        size: PAGE_SIZE,
        search: debouncedSearchQuery.trim() || undefined,
        type: "INSTRUMENT",
        buildingId: selectedBuilding.length > 0 ? selectedBuilding : undefined,
        workCategoryId:
          selectedCategory.length > 0 ? selectedCategory : undefined,
        unitId: selectedUnit.length > 0 ? selectedUnit : undefined,
        sorts: sorts.length > 0 ? sorts : undefined,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce((sum, page) => sum + (page.data?.length ?? 0), 0);
      return loaded < total ? allPages.length : undefined;
    },
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const allData = useMemo<InstrumentItem[]>(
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

  useEffect(() => {
    const el = observerRef.current;
    const root = scrollRootRef?.current ?? null;
    if (!el || !hasMore || loading || loadingMore) return;
    if (scrollRootRef && !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !loadingMore) {
          void query.fetchNextPage();
        }
      },
      { root, rootMargin: "100px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, allData.length, scrollRootRef, query]);

  const refetch = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: [INSTRUMENTS_DATA_KEY],
    });
  }, [queryClient]);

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
    observerRef,
    refetch,
    handleBuildingChange,
    handleCategoryChange,
    handleUnitChange,
    handleSortChange,
  };
};
