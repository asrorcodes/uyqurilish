import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getWorkCategories,
  createWorkCategory as createWorkCategoryApi,
  updateWorkCategory as updateWorkCategoryApi,
  deleteWorkCategory as deleteWorkCategoryApi,
  type WorkCategoriesQueryParams,
} from "@/components/common/work-categories";
import type {
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryUpdateRequest,
} from "@/types/categories";

const WORK_CATEGORIES_KEY = "work-categories";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

// ======================================
// WORK CATEGORIES HOOK
// ======================================

export const useWorkCategories = (params: WorkCategoriesQueryParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => [
      WORK_CATEGORIES_KEY,
      params.page,
      params.size,
      params.search,
      params.sorts,
    ],
    [params.page, params.size, params.search, params.sorts],
  );

  const query = useQuery({
    queryKey,
    queryFn: () => getWorkCategories(params),
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: WorkCategoryCreateRequest) => createWorkCategoryApi(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: WorkCategoryUpdateRequest }) =>
      updateWorkCategoryApi(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteWorkCategoryApi(id),
  });

  const refetchWorkCategories = async () => {
    await queryClient.invalidateQueries({ queryKey: [WORK_CATEGORIES_KEY] });
  };

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createWorkCategory = async (data: WorkCategoryCreateRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWorkCategory = async (
    id: number,
    data: WorkCategoryUpdateRequest,
  ) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteWorkCategory = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  const workCategories =
    (query.data?.data as WorkCategoryItem[] | undefined) ?? [];

  return {
    workCategories,
    loading: query.isLoading,
    loadingMore: query.isFetching && !query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: query.data?.metadata ?? {
      page: 0,
      size: 20,
      total: 0,
    },
    // CRUD
    createWorkCategory,
    updateWorkCategory,
    deleteWorkCategory,
    refetch: refetchWorkCategories,
  };
};
