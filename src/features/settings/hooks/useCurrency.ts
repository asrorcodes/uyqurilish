import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMoneyType,
  deleteMoneyType,
  getMoneyTypes,
  updateMoneyType,
  type MoneyTypeCreateRequest,
  type MoneyTypeItem,
  type MoneyTypesParams,
  type MoneyTypeUpdateRequest,
} from '../api/moneyTypesApi';
import {
  settingsCurrencyKeys,
  SETTINGS_CACHE_GC_TIME,
  SETTINGS_CACHE_STALE_TIME,
} from './constants';

export const useCurrency = (params: MoneyTypesParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => settingsCurrencyKeys.list(params), [params]);

  const query = useQuery({
    queryKey,
    queryFn: () => getMoneyTypes(params),
    staleTime: SETTINGS_CACHE_STALE_TIME,
    gcTime: SETTINGS_CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: MoneyTypeCreateRequest) => createMoneyType(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: MoneyTypeUpdateRequest }) =>
      updateMoneyType(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteMoneyType(id),
  });

  const refetchMoneyTypes = async () => {
    await queryClient.invalidateQueries({ queryKey: settingsCurrencyKeys.all });
  };

  const createType = async (data: MoneyTypeCreateRequest) => {
    try {
      const createdTag = await createMutation.mutateAsync(data);
      await refetchMoneyTypes();
      return { success: true, data: createdTag };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Пул тури қўшишда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const updateType = async (id: number, data: MoneyTypeUpdateRequest) => {
    try {
      const updatedTag = await updateMutation.mutateAsync({ id, data });
      await refetchMoneyTypes();
      return { success: true, data: updatedTag };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        'Пул турини янгилашда хатолик';
      return { success: false, error: errorMessage };
    }
  };

  const deleteType = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchMoneyTypes();
      return { success: true };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Пул турини ўчиришда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  return {
    currency: (query.data?.data as MoneyTypeItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: {
      page: query.data?.metadata?.page ?? 0,
      size: query.data?.metadata?.size ?? 10,
      total: query.data?.metadata?.total ?? 0,
    },
    createType,
    updateType,
    deleteType,
    refetch: refetchMoneyTypes,
  };
};
