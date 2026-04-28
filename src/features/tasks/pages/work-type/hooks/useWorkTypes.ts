import { useCallback, useMemo } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  workTypesGet,
  workTypeCreate,
  workTypeUpdate,
  workTypeDelete,
  getUnits,
  type WorkTypesParams,
  type WorkTypeCreateRequest,
  type WorkTypeUpdateRequest,
} from "../api/workTypeApi";
import type {
  WorkTypeResponse,
  UnitItem,
  CategoryItem,
} from "../types/workType";
import { getAllWorkCategories } from "@/components/common/work-categories";
import {
  WORK_TYPES_CACHE_GC_TIME,
  WORK_TYPES_CACHE_STALE_TIME,
  workTypesKeys,
} from "./constants";

const workTypesQueryKey = (params: Omit<WorkTypesParams, "page">) =>
  workTypesKeys.list(params);

// ======================================
// WORK TYPES HOOK
// ======================================

export const useWorkTypes = (params: WorkTypesParams) => {
  const queryClient = useQueryClient();
  const queryKey = workTypesQueryKey(params);

  const {
    data,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error: queryError,
    refetch: queryRefetch,
  } = useInfiniteQuery<WorkTypeResponse>({
    queryKey,
    queryFn: ({ pageParam }) =>
      workTypesGet({ ...params, page: pageParam as number }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage?.metadata?.total ?? 0;
      const loadedCount = allPages.reduce(
        (sum, page) => sum + (page.data?.length ?? 0),
        0,
      );
      return loadedCount < total ? allPages.length : undefined;
    },
    staleTime: WORK_TYPES_CACHE_STALE_TIME,
    gcTime: WORK_TYPES_CACHE_GC_TIME,
  });

  const workTypes = useMemo(
    () => data?.pages.flatMap((p) => p.data ?? []) ?? [],
    [data],
  );

  const metadata = data?.pages[0]?.metadata ?? { page: 0, size: 10, total: 0 };

  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: workTypesKeys.all });
  }, [queryClient]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createWorkType = useCallback(
    async (data: WorkTypeCreateRequest) => {
      try {
        await workTypeCreate(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch],
  );

  const updateWorkType = useCallback(
    async (id: number, data: WorkTypeUpdateRequest) => {
      try {
        await workTypeUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        console.error("Update Error:", err);
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch],
  );

  const deleteWorkType = useCallback(
    async (id: number) => {
      try {
        await workTypeDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        console.error("Delete Error:", err);
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    workTypes,
    loading,
    loadingMore,
    hasMore: !!hasMore,
    fetchNextPage,
    error,
    metadata,
    // CRUD
    createWorkType,
    updateWorkType,
    deleteWorkType,
    refetch,
  };
};

// ======================================
// UNITS HOOK
// ======================================

export const useUnits = (type?: string) => {
  const query = useQuery({
    queryKey: workTypesKeys.units(type),
    queryFn: () => getUnits(1000, type),
    staleTime: WORK_TYPES_CACHE_STALE_TIME,
    gcTime: WORK_TYPES_CACHE_GC_TIME,
  });

  return {
    units: (query.data?.data as UnitItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
  };
};

// ======================================
// CATEGORIES HOOK
// ======================================

export const useCategories = () => {
  const query = useQuery({
    queryKey: workTypesKeys.categories(),
    queryFn: () => getAllWorkCategories(),
    staleTime: WORK_TYPES_CACHE_STALE_TIME,
    gcTime: WORK_TYPES_CACHE_GC_TIME,
  });

  return {
    categories: (query.data as CategoryItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
  };
};
