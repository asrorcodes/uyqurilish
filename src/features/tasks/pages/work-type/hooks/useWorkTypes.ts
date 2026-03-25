import { useCallback, useMemo, useState, useEffect } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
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
import { getWorkCategories } from "@/shared/common/categoriesApi";

const workTypesQueryKey = (params: Omit<WorkTypesParams, "page">) =>
  [
    "workTypes-infinite",
    params.size ?? 10,
    params.type ?? "WORK",
    params.categoryId ?? "",
    JSON.stringify(params.unitIds ?? []),
    params.search ?? "",
    JSON.stringify(params.sorts ?? []),
  ] as const;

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
    staleTime: 60 * 1000,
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
    queryClient.invalidateQueries({ queryKey: ["workTypes-infinite"] });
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

export const useUnits = () => {
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnits = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getUnits(1000);
        setUnits(res.data || []);
      } catch (err: any) {
        console.error("Units API Error:", err);
        setError(err.message || "Ўлчов бирликларини юклашда хатолик");
        setUnits([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, []);

  return { units, loading, error };
};

// ======================================
// CATEGORIES HOOK
// ======================================

export const useCategories = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getWorkCategories({
          page: 0,
          size: 10,
        });
        setCategories(res.data || []);
      } catch (err: any) {
        console.error("Categories API Error:", err);
        setError(err.message || "Категорияларни юклашда хатолик");
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return { categories, loading, error };
};
