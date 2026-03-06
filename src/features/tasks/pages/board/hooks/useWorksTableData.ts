import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { useDebounce } from "@/features/resources/pages/resourceBoardPage/hooks/useDebounce";
import { useWorksTableInfiniteQuery } from "./useWorksTableQuery";
import type { WorksTableItem } from "../api/boardApi";

export interface UseWorksTableDataParams {
  size?: number;
  searchQuery?: string;
  /** Board cache'dan kelgan ma'lumotlar – berilsa API so'rov yuborilmaydi */
  dataFromBoard?: WorksTableItem[] | null;
  /** Trigger refresh when this changes (API rejimida) */
  refreshTrigger?: number;
}

/**
 * Жадвал маълумоти: board cache (filter + client pagination) ёки API infinite query.
 * Intersection Observer орқали infinite scroll.
 */
export function useWorksTableData({
  size = 20,
  searchQuery,
  dataFromBoard,
  refreshTrigger,
}: UseWorksTableDataParams) {
  const observerTarget = useRef<HTMLTableRowElement>(null);
  const debouncedSearch = useDebounce(searchQuery ?? "", 500);

  const useBoardCache = Array.isArray(dataFromBoard);
  const [visibleCount, setVisibleCount] = useState(size);

  const boardCacheFiltered = useMemo(() => {
    if (!useBoardCache || !dataFromBoard) return [];
    const q = (debouncedSearch ?? "").trim().toLowerCase();
    if (!q) return dataFromBoard;
    return dataFromBoard.filter(
      (item) =>
        item.workType?.toLowerCase().includes(q) ||
        item.workCode?.toLowerCase().includes(q) ||
        item.workCategory?.toLowerCase().includes(q) ||
        item.buildingName?.toLowerCase().includes(q) ||
        item.username?.toLowerCase().includes(q),
    );
  }, [useBoardCache, dataFromBoard, debouncedSearch]);

  const boardCachePaginated = useMemo(
    () => boardCacheFiltered.slice(0, visibleCount),
    [boardCacheFiltered, visibleCount],
  );

  const hasMoreFromBoardCache = visibleCount < boardCacheFiltered.length;
  const loadMoreFromBoardCache = useCallback(() => {
    setVisibleCount((prev) => prev + size);
  }, [size]);

  const queryResult = useWorksTableInfiniteQuery(
    { size, search: debouncedSearch },
    { enabled: !useBoardCache },
  );

  const allData = useBoardCache ? boardCachePaginated : queryResult.data;
  const total = useBoardCache ? boardCacheFiltered.length : queryResult.total;
  const loading = useBoardCache ? false : queryResult.loading;
  const error = useBoardCache ? null : queryResult.error;
  const isError = useBoardCache ? false : queryResult.isError;
  const isFetching = useBoardCache ? false : queryResult.isFetching;
  const fetchNextPage = useBoardCache
    ? loadMoreFromBoardCache
    : queryResult.fetchNextPage;
  const hasNextPage = useBoardCache
    ? hasMoreFromBoardCache
    : queryResult.hasNextPage;
  const isFetchingNextPage = useBoardCache ? false : queryResult.isFetchingNextPage;
  const refetch = queryResult.refetch;

  useEffect(() => {
    if (useBoardCache) setVisibleCount(size);
  }, [useBoardCache, size, dataFromBoard]);

  useEffect(() => {
    if (!useBoardCache && refreshTrigger !== undefined && refreshTrigger > 0) {
      refetch();
    }
  }, [refreshTrigger, useBoardCache]);

  useEffect(() => {
    if (!observerTarget.current || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          hasNextPage &&
          !loading &&
          !isFetchingNextPage
        ) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    const currentTarget = observerTarget.current;
    observer.observe(currentTarget);
    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [hasNextPage, loading, isFetchingNextPage, fetchNextPage]);

  return {
    allData,
    total,
    loading,
    error,
    isError,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    observerTarget,
  };
}
