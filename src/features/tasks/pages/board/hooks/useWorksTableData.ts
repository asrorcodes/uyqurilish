import {
  useRef,
  useState,
  useMemo,
  useCallback,
  useEffect,
  type RefObject,
  type UIEventHandler,
  type WheelEventHandler,
  type UIEvent,
} from "react";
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

export interface UseWorksTableDataResult {
  allData: WorksTableItem[];
  total: number;
  loading: boolean;
  error: Error | null;
  isError: boolean;
  isFetching: boolean;
  fetchNextPage: (() => void) | ((options?: unknown) => Promise<unknown>);
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => Promise<unknown>;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  handleScroll: UIEventHandler<HTMLDivElement>;
  handleWheel: WheelEventHandler<HTMLDivElement>;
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
}: UseWorksTableDataParams): UseWorksTableDataResult {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const userScrollIntentRef = useRef(false);
  const lastLoadMoreAtRef = useRef(0);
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

  const tryLoadMore = useCallback(() => {
    if (!hasNextPage || loading || isFetchingNextPage) return;
    const now = Date.now();
    if (now - lastLoadMoreAtRef.current < 240) return;
    lastLoadMoreAtRef.current = now;
    fetchNextPage();
  }, [hasNextPage, loading, isFetchingNextPage, fetchNextPage]);

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      if (el.scrollTop > 0) userScrollIntentRef.current = true;
      if (!userScrollIntentRef.current) return;
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distance > 220) return;
      tryLoadMore();
    },
    [tryLoadMore],
  );

  const handleWheel = useCallback(() => {
    userScrollIntentRef.current = true;
    const el = scrollContainerRef.current;
    if (!el) return;
    // If content does not overflow yet, wheel should still be able to load next page.
    if (el.scrollHeight <= el.clientHeight + 12) {
      tryLoadMore();
    }
  }, [tryLoadMore]);

  useEffect(() => {
    userScrollIntentRef.current = false;
  }, [debouncedSearch, useBoardCache]);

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
    scrollContainerRef,
    handleScroll,
    handleWheel,
  };
}
