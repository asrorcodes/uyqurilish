import { useMemo, useCallback } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
  getWorks,
  updateWork,
  deleteWork,
  type WorksParams,
} from "../api/worksApi";
import type { WorkUpdateRequest } from "../types/works";

export const useWorks = (params: Omit<WorksParams, "page">) => {
  const queryClient = useQueryClient();
  const PAGE_SIZE = params.size || 20;

  const queryKey = useMemo(
    () => [
      "works",
      params.search,
      params.bossId,
      params.buildingId,
      params.workCategoryId,
      params.status,
      params.sorts,
      PAGE_SIZE,
    ],
    [
      params.search,
      params.bossId,
      params.buildingId,
      params.workCategoryId,
      params.status,
      params.sorts,
      PAGE_SIZE,
    ],
  );

  const {
    data: worksData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error: queryError,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      getWorks({
        ...params,
        page: pageParam,
        size: PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const { page = 0, size = 20, total = 0 } = lastPage.metadata || {};
      const loaded = (page + 1) * size;
      return loaded < total ? page + 1 : undefined;
    },
  });

  const works = useMemo(
    () => worksData?.pages.flatMap((p) => p.data ?? []) ?? [],
    [worksData],
  );

  const metadata = useMemo(() => {
    const lastPage = worksData?.pages?.[worksData.pages.length - 1];
    return lastPage?.metadata || { page: 0, size: PAGE_SIZE, total: 0 };
  }, [worksData, PAGE_SIZE]);

  const error = queryError ? (queryError as Error).message : null;

  const refetch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["works"] });
  }, [queryClient]);

  // ======================================
  // UPDATE OPERATION
  // ======================================

  const updateWorkItem = async (id: number, data: WorkUpdateRequest) => {
    try {
      await updateWork(id, data);
      refetch();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  // ======================================
  // DELETE OPERATION
  // ======================================

  const deleteWorkItem = async (id: number) => {
    try {
      await deleteWork(id);
      refetch();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    works,
    loading,
    loadingMore,
    hasMore,
    fetchNextPage,
    error,
    metadata,
    updateWorkItem,
    deleteWorkItem,
    refetch,
  };
};
