import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getTariffs,
  tariffCreate,
  tariffUpdate,
  tariffDelete,
} from '../api/tariffsApi';
import type {
  CreateTariffRequest,
  TariffItem,
  UpdateTariffRequest,
} from '../types';
import {
  TARIFFS_CACHE_GC_TIME,
  TARIFFS_CACHE_STALE_TIME,
  tariffsKeys,
} from './constants';

export const useTariffs = () => {
  const queryClient = useQueryClient();
  const tariffsQuery = useQuery({
    queryKey: tariffsKeys.list(),
    queryFn: getTariffs,
    staleTime: TARIFFS_CACHE_STALE_TIME,
    gcTime: TARIFFS_CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTariffRequest) => tariffCreate(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTariffRequest }) =>
      tariffUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => tariffDelete(id),
  });

  const refetchTariffs = async () => {
    await queryClient.invalidateQueries({ queryKey: tariffsKeys.all });
  };

  const createTariff = async (data: CreateTariffRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refetchTariffs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const updateTariff = async (id: number, data: UpdateTariffRequest) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchTariffs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const deleteTariff = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchTariffs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  return {
    loading: tariffsQuery.isLoading,
    error:
      (tariffsQuery.error as any)?.response?.data?.message ||
      (tariffsQuery.error as Error | null)?.message ||
      null,
    metadata: tariffsQuery.data?.metadata ?? {
      page: 0,
      size: 10,
      total: 0,
    },
    createTariff,
    updateTariff,
    deleteTariff,
    tariffs: (tariffsQuery.data?.data as TariffItem[] | undefined) ?? [],
    refetch: refetchTariffs,
  };
};
