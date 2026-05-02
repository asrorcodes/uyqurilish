import { useMemo, useCallback, useRef } from 'react';
import { useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import {
  unitsGet,
  unitCreate,
  unitUpdate,
  unitDelete,
} from '../api/unitsApi';
import type {
  UnitItem,
  UnitCreateRequest,
  UnitUpdateRequest,
  UnitsParams,
} from '../types/index';
import {
  settingsUnitsKeys,
  SETTINGS_CACHE_GC_TIME,
} from './constants';

// ======================================
// UNITS HOOK (Infinite Scroll)
// ======================================

export const useUnits = (params: UnitsParams) => {
  const queryClient = useQueryClient();
  const pageSize = params.size || 20;

  const queryKey = useMemo(
    () => [...settingsUnitsKeys.all, params.search, params.unitType, params.sorts],
    [params.search, params.unitType, params.sorts],
  );

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam = 0 }) =>
      unitsGet({ ...params, page: pageParam as number, size: pageSize }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce((sum, p) => sum + (p.data?.length ?? 0), 0);
      return loaded < total ? allPages.length : undefined;
    },
    staleTime: 0,
    gcTime: SETTINGS_CACHE_GC_TIME,
  });

  const units: UnitItem[] = useMemo(() => {
    if (!query.data?.pages) return [];
    return query.data.pages.flatMap((p) => (p.data as UnitItem[] | undefined) ?? []);
  }, [query.data]);

  const metadata = useMemo(() => {
    const firstPage = query.data?.pages?.[0];
    return {
      page: firstPage?.metadata?.page ?? 0,
      size: firstPage?.metadata?.size ?? pageSize,
      total: firstPage?.metadata?.total ?? 0,
    };
  }, [query.data, pageSize]);

  const createMutation = useMutation({
    mutationFn: (data: UnitCreateRequest) => unitCreate(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UnitUpdateRequest }) =>
      unitUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => unitDelete(id),
  });

  const refetchUnits = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: settingsUnitsKeys.all });
  }, [queryClient]);

  const loadMore = useCallback(async () => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      await query.fetchNextPage();
    }
  }, [query]);

  // Ref for stable loadMore in IntersectionObserver
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createUnit = async (data: UnitCreateRequest) => {
    try {
      const res = await createMutation.mutateAsync(data);
      await refetchUnits();
      return { success: true, data: res.data };
    } catch (err: any) {
      console.error('Create Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ўлчов бирлиги қўшишда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const updateUnit = async (id: number, data: UnitUpdateRequest) => {
    try {
      const res = await updateMutation.mutateAsync({ id, data });
      await refetchUnits();
      return { success: true, data: res.data };
    } catch (err: any) {
      console.error('Update Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ўлчов бирлигини янгилашда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const deleteUnit = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchUnits();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ўлчов бирлигини ўчиришда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  return {
    units,
    loading: query.isLoading,
    loadingMore: query.isFetchingNextPage,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata,
    hasMore: Boolean(query.hasNextPage),
    loadMore,
    createUnit,
    updateUnit,
    deleteUnit,
    refetch: refetchUnits,
  };
};
