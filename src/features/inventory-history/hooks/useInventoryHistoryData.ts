import { useMemo, useCallback, useEffect, useRef } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { inventoryHistoryGet } from "../api/inventoryHistoryApi";
import type { InventoryHistoryItem } from "../types";
import {
  inventoryHistoryKeys,
  INVENTORY_HISTORY_PAGE_SIZE,
  INVENTORY_HISTORY_CACHE_STALE_TIME,
  INVENTORY_HISTORY_CACHE_GC_TIME,
} from "./constants";

export interface UseInventoryHistoryFilters {
  search: string;
  filterBuildingIds: number[];
  filterCounterPartyIds: number[];
  filterFrom: string;
  filterTo: string;
}

export const useInventoryHistoryData = (
  filters: UseInventoryHistoryFilters,
  sorts: Array<{ field: string; direction: "asc" | "desc" }>,
) => {
  const queryClient = useQueryClient();
  const observerRef = useRef<HTMLDivElement | null>(null);

  const queryKey = useMemo(
    () => inventoryHistoryKeys.list(INVENTORY_HISTORY_PAGE_SIZE, filters, sorts),
    [
      filters.search,
      filters.filterBuildingIds,
      filters.filterCounterPartyIds,
      filters.filterFrom,
      filters.filterTo,
      sorts,
    ],
  );

  const {
    data,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error: queryError,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      inventoryHistoryGet({
        page: pageParam,
        size: INVENTORY_HISTORY_PAGE_SIZE,
        search: filters.search.trim() || undefined,
        buildingIds:
          filters.filterBuildingIds.length > 0
            ? filters.filterBuildingIds
            : undefined,
        counterPartyIds:
          filters.filterCounterPartyIds.length > 0
            ? filters.filterCounterPartyIds
            : undefined,
        from: filters.filterFrom || undefined,
        to: filters.filterTo || undefined,
        sort:
          sorts.length > 0
            ? sorts.map((s) => `${s.field},${s.direction}`)
            : undefined,
      }),
    initialPageParam: 0,
    staleTime: INVENTORY_HISTORY_CACHE_STALE_TIME,
    gcTime: INVENTORY_HISTORY_CACHE_GC_TIME,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce(
        (sum, page) => sum + (page.data?.length ?? 0),
        0,
      );
      return loaded < total ? allPages.length : undefined;
    },
  });

  const items = useMemo<InventoryHistoryItem[]>(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data],
  );

  const error = queryError
    ? ((queryError as any)?.response?.data?.message ??
      (queryError as Error)?.message ??
      "Маълумот юклашда хатолик")
    : null;

  const refetch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: inventoryHistoryKeys.all });
  }, [queryClient]);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || loading || loadingMore || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          hasMore &&
          !loading &&
          !loadingMore &&
          !error
        ) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, error, fetchNextPage]);

  return {
    items,
    loading,
    loadingMore,
    hasMore: Boolean(hasMore),
    error,
    observerRef,
    refetch,
  };
};

