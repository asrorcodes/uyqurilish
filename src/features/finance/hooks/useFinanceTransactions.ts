/**
 * Tranzaksiyalar ro'yxati – useInfiniteQuery orqali sahifalangan yuklash.
 * Infinite scroll: observerRef ni jadval pastidagi sentinel div ga ref qilib berish kerak.
 */
import { useMemo, useCallback, useEffect, useRef } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { transactionsGet } from "../api/financeApi";

const FINANCE_TRANSACTIONS_KEY = "finance-transactions";
const PAGE_SIZE = 20;

export interface UseFinanceTransactionsFilters {
  search: string;
  filterType: string | null;
  filterMoneyTypeIds: number[];
  filterBuildingIds: number[];
  filterStatus: string | null;
  filterFrom: string;
  filterTo: string;
  filterTagIds: number[];
}

export const useFinanceTransactions = (
  filters: UseFinanceTransactionsFilters,
  sorts: Array<{ field: string; direction: "asc" | "desc" }>,
) => {
  const queryClient = useQueryClient();
  const observerRef = useRef<HTMLDivElement | null>(null);

  const queryKey = useMemo(
    () => [
      FINANCE_TRANSACTIONS_KEY,
      PAGE_SIZE,
      filters.search,
      filters.filterType,
      filters.filterMoneyTypeIds,
      filters.filterBuildingIds,
      filters.filterStatus,
      filters.filterFrom,
      filters.filterTo,
      filters.filterTagIds,
      sorts,
    ],
    [
      filters.search,
      filters.filterType,
      filters.filterMoneyTypeIds,
      filters.filterBuildingIds,
      filters.filterStatus,
      filters.filterFrom,
      filters.filterTo,
      filters.filterTagIds,
      sorts,
    ],
  );

  const {
    data: transactionsData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error: queryError,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      transactionsGet({
        page: pageParam,
        size: PAGE_SIZE,
        search: filters.search.trim() || undefined,
        type: filters.filterType as "INCOME" | "EXPENSE" | null,
        moneyTypeIds: filters.filterMoneyTypeIds,
        buildingIds: filters.filterBuildingIds,
        status: filters.filterStatus as
          | "ACCEPTED"
          | "PENDING"
          | "REJECTED"
          | null,
        from: filters.filterFrom || undefined,
        to: filters.filterTo || undefined,
        tagIds: filters.filterTagIds,
        sorts: sorts.length > 0 ? sorts : undefined,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce(
        (sum, p) => sum + (p.data?.length ?? 0),
        0,
      );
      return loaded < total ? allPages.length : undefined;
    },
  });

  const transactions = useMemo(
    () => transactionsData?.pages.flatMap((p) => p.data ?? []) ?? [],
    [transactionsData],
  );

  const lastPage = transactionsData?.pages?.[transactionsData.pages.length - 1];
  const metadata = lastPage?.metadata ?? null;
  const totalCount = metadata?.total ?? 0;

  const error = queryError
    ? ((queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi")
    : null;

  const refetch = useCallback(() => {
    queryClient.removeQueries({ queryKey: [FINANCE_TRANSACTIONS_KEY] });
  }, [queryClient]);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !loadingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, fetchNextPage]);

  return {
    transactions,
    loading,
    loadingMore,
    hasMore,
    error,
    metadata,
    totalCount,
    refetch,
    observerRef,
    queryKey: [FINANCE_TRANSACTIONS_KEY],
  };
};
