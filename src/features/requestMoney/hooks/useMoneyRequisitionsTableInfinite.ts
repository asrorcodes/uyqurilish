import { useState, useCallback, useRef, useEffect } from "react";
import { getMoneyRequisitions } from "../api/moneyRequisitionsApi";
import type {
  MoneyRequisitionItem,
  MoneyRequisitionStatus,
  MoneyBoardFiltersType,
} from "../types";

const PAGE_SIZE = 20;

export interface UseMoneyRequisitionsTableInfiniteOptions {
  /** Scroll qilinadigan konteyner (jadval wrapper) */
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
}

export function useMoneyRequisitionsTableInfinite(
  filters: MoneyBoardFiltersType,
  statusFilter: MoneyRequisitionStatus | "all" | null,
  options: UseMoneyRequisitionsTableInfiniteOptions = {},
) {
  const { scrollRootRef } = options;
  const status =
    statusFilter && statusFilter !== "all" ? statusFilter : undefined;

  const [allData, setAllData] = useState<MoneyRequisitionItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPage(0);
  }, [
    filters.from,
    filters.to,
    filters.buildingId,
    filters.userId,
    filters.search,
    filters.type,
    statusFilter,
  ]);

  const fetchPage = useCallback(
    async (pageNum: number) => {
      const res = await getMoneyRequisitions({
        from: filters.from ?? undefined,
        to: filters.to ?? undefined,
        buildingId: filters.buildingId ?? undefined,
        userId: filters.userId ?? undefined,
        search: filters.search ?? undefined,
        type: filters.type ?? undefined,
        status,
        page: pageNum,
        size: PAGE_SIZE,
      });
      const items = res.data ?? [];
      const total = res.metadata?.total ?? 0;
      return { items, total };
    },
    [
      filters.from,
      filters.to,
      filters.buildingId,
      filters.userId,
      filters.search,
      filters.type,
      status,
    ],
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setError(null);
      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const { items, total } = await fetchPage(page);
        if (cancelled) return;

        setTotalCount(total);

        if (page === 0) {
          setAllData(items);
          setHasMore(items.length < total);
          setLoading(false);
        } else {
          setAllData((prev) => {
            const merged = [...prev, ...items];
            setHasMore(merged.length < total);
            return merged;
          });
          setLoadingMore(false);
        }
      } catch (e: unknown) {
        if (cancelled) return;
        const err = e as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        setError(err?.response?.data?.message ?? err?.message ?? "Хатолик");
        if (page === 0) {
          setAllData([]);
          setHasMore(false);
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, fetchPage]);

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
          setPage((p) => p + 1);
        }
      },
      { root, rootMargin: "100px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, error, allData.length, scrollRootRef]);

  const refetch = useCallback(() => {
    setError(null);
    setPage(0);
  }, []);

  return {
    data: allData,
    totalCount,
    loading,
    loadingMore,
    hasMore,
    error,
    observerRef,
    refetch,
  };
}
