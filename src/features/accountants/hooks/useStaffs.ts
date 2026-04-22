import { useInfiniteQuery } from "@tanstack/react-query";
import { getAccountantStaffs } from "../api/accountantsApi";
import type { StaffsResponse } from "../types";
import { useMemo, useEffect, useRef } from "react";

interface UseStaffsParams {
  size: number;
  search?: string;
  buildingId?: string | number;
  year?: number | string;
}

export const useStaffs = ({
  size,
  search,
  buildingId,
  year,
}: UseStaffsParams) => {
  const observerRef = useRef<HTMLDivElement | null>(null);

  const queryKey = useMemo(
    () => ["accountant-staffs", { size, search, buildingId, year }],
    [size, search, buildingId, year],
  );

  const {
    data: staffsData,
    isLoading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error,
    refetch,
  } = useInfiniteQuery<StaffsResponse, Error>({
    queryKey,
    queryFn: ({ pageParam }) =>
      getAccountantStaffs({
        page: pageParam as number,
        size,
        search,
        buildingIds: buildingId,
        year,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const { total = 0 } = lastPage.metadata || {};
      const loadedCount = allPages.reduce(
        (sum, page) => sum + (page.data?.length ?? 0),
        0,
      );
      return loadedCount < total ? allPages.length : undefined;
    },
  });

  const staffs = useMemo(
    () => staffsData?.pages.flatMap((p) => p.data ?? []) ?? [],
    [staffsData],
  );

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || isLoading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoading, loadingMore, fetchNextPage]);

  return {
    staffs,
    isLoading,
    loadingMore,
    hasMore,
    error,
    refetch,
    observerRef,
  };
};
