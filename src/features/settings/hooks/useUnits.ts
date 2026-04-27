import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  SETTINGS_CACHE_STALE_TIME,
} from './constants';

// ======================================
// UNITS HOOK
// ======================================

export const useUnits = (params: UnitsParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => settingsUnitsKeys.list(params), [params]);

  const query = useQuery({
    queryKey,
    queryFn: () => unitsGet(params),
    staleTime: SETTINGS_CACHE_STALE_TIME,
    gcTime: SETTINGS_CACHE_GC_TIME,
  });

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

  const refetchUnits = async () => {
    await queryClient.invalidateQueries({ queryKey: settingsUnitsKeys.all });
  };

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
    units: (query.data?.data as UnitItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: {
      page: query.data?.metadata?.page ?? 0,
      size: query.data?.metadata?.size ?? 20,
      total: query.data?.metadata?.total ?? 0,
    },
    createUnit,
    updateUnit,
    deleteUnit,
    refetch: refetchUnits,
  };
};

